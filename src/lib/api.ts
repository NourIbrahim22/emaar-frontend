import type { FeatureCollection } from 'geojson';
import type { UserRole } from '../types/user.types';

export const baseURL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
const accounts = '/api/accounts/';
const assessments = '/api/assessments/';
const geo = '/api/geo/';
type Tokens = { access: string; refresh: string };
type Payload = Record<string, unknown>;
type Task = {
  id: string; asset: string; location: string; coordinates: [number, number];
  status: 'pending' | 'in_progress' | 'completed'; assigned_user_name?: string;
  priority: 'high' | 'medium' | 'low'; due_date?: string; created_at?: string;
  recheck_reason: string; security_warning: string; asset_damage: string | null;
};
type Audit = { id: string; user_name: string; role_name?: string; action_type: string; timestamp: string };
export type Notice = { related_region: string | null; related_region_name: string | null; id: string; notification_type: string; message_content: string; created_at: string; is_read: boolean };
export type Boundary = {
  id: string; p_code: string; governorate_district: string;
  level: 1 | 2 | 3 | null; parent: string | null; parent_pcode: string | null;
};

export function clearSession() {
  localStorage.removeItem('access');
  localStorage.removeItem('refresh');
  localStorage.removeItem('emaar:user-role');
  window.dispatchEvent(new Event('emaar:logout'));
}

function save(tokens: Tokens) {
  localStorage.setItem('refresh', tokens.refresh);
  localStorage.setItem('access', tokens.access);
  return tokens;
}

const json = (body: Payload, method = 'POST') => ({ method, body: JSON.stringify(body) });
let refreshing: Promise<Tokens> | undefined;
export function refresh() {
  const token = localStorage.getItem('refresh');
  if (!token) return Promise.reject(new Error('Missing refresh token'));
  refreshing ??= request<Partial<Tokens>>(accounts + 'refresh/', json({ refresh: token }), false)
    .then(data => {
      if (!data.access || localStorage.getItem('refresh') !== token) throw new Error('Session changed');
      return save({ access: data.access, refresh: data.refresh ?? token });
    }).finally(() => { refreshing = undefined; });
  return refreshing;
}

class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(status: number, data: unknown, message: string) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function sendRequest(path: string, options: RequestInit, protectedRoute: boolean) {
  const session = localStorage.getItem('refresh');
  const access = localStorage.getItem('access');
  const send = (token: string | null) => {
    const headers = new Headers(options.headers);
    if (typeof options.body === 'string') headers.set('Content-Type', 'application/json');
    if (protectedRoute && token) headers.set('Authorization', 'Bearer ' + token);
    return fetch(baseURL + path, { ...options, headers });
  };
  let response = await send(access);
  if (protectedRoute && response.status === 401 && session === localStorage.getItem('refresh')) {
    try {
      if (access === localStorage.getItem('access')) await refresh();
    } catch (error) {
      if (session === localStorage.getItem('refresh')) clearSession();
      throw error;
    }
    const retry = localStorage.getItem('access');
    response = await send(retry);
    if (response.status === 401 && retry === localStorage.getItem('access')) clearSession();
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const message = typeof data === 'string' ? data : data?.detail || Object.values(data ?? {}).flat().join(' ');
    throw new ApiError(response.status, data, message || 'HTTP ' + response.status);
  }
  return response;
}

export async function request<T>(path: string, options: RequestInit = {}, protectedRoute = true): Promise<T> {
  const response = await sendRequest(path, options, protectedRoute);
  return response.status === 204 ? undefined as T : response.json();
}

export type AssistantTurn = { role: 'user' | 'model'; content: string };
export type ChartKind = 'bar' | 'line' | 'area' | 'pie' | 'donut';
export type AssistantChart = {
  type: ChartKind;
  title: string;
  rows: { label: string; value: number }[];
};
export type AssistantReply = {
  reply: string;
  source?: 'platform';
  charts?: AssistantChart[];
  context?: string;
};

export const askSmartAssistant = (message: string, history: AssistantTurn[] = [], signal?: AbortSignal, context?: string) =>
  request<AssistantReply>(assessments + 'smart-assistant/', {
    ...json({ message, history, context }),
    signal,
  });

export const login = (username: string, password: string) =>
  request<Tokens>(accounts + 'login/', json({ username, password }), false).then(save);
export const requestPasswordReset = (email: string) =>
  request<{ detail: string; reset_token?: string }>(accounts + 'password-reset/', json({ email }), false);
export const confirmPasswordReset = (token: string, new_password: string) =>
  request<{ detail: string }>(accounts + 'password-reset/confirm/', json({ token, new_password }), false);

type Registration = {
  username: string; email: string; password: string; role_name: UserRole;
  first_name?: string; last_name?: string;
};

function registrationError(error: unknown) {
  if (!(error instanceof ApiError)) return new Error('تعذّر الاتصال بالخادم. تحقق من الاتصال وأعد المحاولة.');
  const data = error.data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const labels: Record<string, string> = {
      username: 'اسم المستخدم', email: 'البريد الإلكتروني', password: 'كلمة المرور',
      first_name: 'الاسم الأول', last_name: 'اسم العائلة', role_name: 'الدور الوظيفي',
    };
    const messages = Object.entries(data).flatMap(([field, value]) => {
      const items = Array.isArray(value) ? value : [value];
      return items.filter((item): item is string => typeof item === 'string').map(item =>
        labels[field] && !item.includes(labels[field]) ? labels[field] + ' — ' + item : item);
    });
    if (messages.length) return new Error(messages.join(' '));
  }
  return error;
}

export async function register(data: Registration) {
  const path = accounts + 'register/';
  const options = json(data);
  try {
    try {
      return await request(path, options, false);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 403) throw error;
      const csrf = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1];
      if (!csrf) throw error;
      return await request(path, {
        ...options, credentials: 'include', headers: { 'X-CSRFToken': decodeURIComponent(csrf) },
      }, false);
    }
  } catch (error) {
    throw registrationError(error);
  }
}
export type Profile = {
  id: string; username: string; email: string; first_name: string; last_name: string; role_name: UserRole;
};
export type DamageLevel = 'intact' | 'minor' | 'major' | 'destroyed';
export type Dashboard = {
  total_damage: number;
  affected_regions: number;
  active_projects: number;
  estimated_budget: number;
  field_tasks_count: number;
  hazards_active: number;
  notifications_unread: number;
  damage_distribution?: Record<DamageLevel, number>;
};
export const me = () => request<Profile>(accounts + 'me/');
export const getDashboard = () => request<Dashboard>(assessments + 'dashboard/');

export async function logout() {
  const token = localStorage.getItem('refresh');
  try {
    await request(accounts + 'logout/', json({ refresh: token }));
  } finally {
    if (localStorage.getItem('refresh') === token) clearSession();
  }
}
type SatelliteFields = { capture_date: string; resolution_type: string };
type SatelliteUpload = SatelliteFields & { id: string; image: string; minio_raw_path: string };

export function uploadSatelliteImage(file: File, extraFields: SatelliteFields, signal?: AbortSignal) {
  const body = new FormData();
  body.append('image', file);
  body.append('capture_date', extraFields.capture_date);
  body.append('resolution_type', extraFields.resolution_type);
  return request<SatelliteUpload>(geo + 'satellite-uploads/', { method: 'POST', body, signal });
}

export const getAssetOptions = () =>
  request<{ id: string; p_code: string; area_sqm: number; p_code__governorate_district: string }[]>(
    geo + 'assets/?fields=options');
export const getAssets = (level?: DamageLevel) =>
  request<FeatureCollection>(geo + 'assets/' + (level ? '?damage_level=' + level : ''));
export const getFacilities = () => request<FeatureCollection>(geo + 'facilities/');
export const getAdminBoundaries = () => request<Boundary[]>(geo + 'admin-boundaries/');
export const getAuditLogs = () => request<Audit[]>(assessments + 'audit-logs/');
export const getFieldTasks = (assignedUser?: string) =>
  request<Task[]>(assessments + 'field-tasks/' + (assignedUser ? '?assigned_user=' + encodeURIComponent(assignedUser) : ''));
export const getMyFieldTasks = () => request<Task[]>(assessments + 'field-tasks/my/');
export function completeFieldTask(id: string, data: Record<string, string>, image?: File) {
  const url = assessments + 'field-tasks/' + id + '/complete/';
  if (!image) return request<Task>(url, json(data, 'PATCH'));
  const body = new FormData();
  for (const [key, value] of Object.entries(data)) {
    if (key !== 'drone_image_path') body.append(key, value);
  }
  body.append('image', image);
  return request<Task>(url, { method: 'PATCH', body });
}
export const rejectFieldReport = (id: string, reason: string) =>
  request<Task>(assessments + 'field-tasks/' + id + '/reject-reverify/', json({ reason }));
export const updateFieldTask = (id: string, status: Task['status']) =>
  request<Task>(assessments + 'field-tasks/' + id + '/', json({ status }, 'PATCH'));
export const createFieldTask = (data: Payload) => request(assessments + 'field-tasks/', json(data));
export const getHazards = (cleared?: boolean) =>
  request<FeatureCollection>(assessments + 'hazards/' + (cleared === undefined ? '' : '?is_cleared=' + cleared));
export const clearHazard = (id: string) => request(assessments + 'hazards/' + id + '/clear/', json({}, 'PATCH'));
type PlanEngineer = { id: string; username: string; role_name: string; is_active: boolean };
export async function getPlanEngineers() {
  const users = await request<PlanEngineer[]>(accounts + 'users/');
  return users.filter(u => u.is_active && u.role_name === 'engineer')
    .map(({ id, username }) => ({ id, username })).sort((a, b) => a.username.localeCompare(b.username));
}

export const createNotification = (payload: {
  recipient: string; related_region: string; notification_type: 'analysis_needed'; message_content: string;
}) => request<Notice>(assessments + 'notifications/', json(payload));

export const approveScenario = (scenarioId: string, payload: {
  weights: Record<string, number>; region_pcode: string; scenario_name: string; engineer: string;
}) => request<{ scenario_id: string; project_id: string; status: 'final_approved' }>(
  '/api/costs/planning-scenarios/' + encodeURIComponent(scenarioId) + '/approve/', json(payload));

export const getEngineerPlans = () => request<{
  id: string; project_name: string; scenario_id: string; scenario_name: string;
  region_name: string; p_code: string; status: 'final_approved' | 'pending_analysis';
  allocated_budget: string | null; created_at: string;
}[]>('/api/costs/engineer-plans/');

export const getNotifications = () => request<Notice[]>(assessments + 'notifications/');
export const markNotificationRead = (id: string) =>
  request<Notice>(assessments + 'notifications/' + id + '/read/', json({}, 'PATCH'));
export const createSatelliteUpload = (data: Payload) => request(geo + 'satellite-uploads/', json(data));
export type OSMBounds = [number, number, number, number]; // south, west, north, east
export type OSMLayer = 'buildings' | 'roads';
export type OSMLog = {
  id: string; p_code: string | null; p_code_name: string | null; imported_layer: OSMLayer;
  status: 'queued' | 'running' | 'completed' | 'failed';
  import_timestamp: string; features_added_count: number; bbox: OSMBounds | null;
};
const imports = geo + 'osm-imports/';
export const createOSMImport = (payload: { imported_layer: OSMLayer; p_code: string; bbox?: OSMBounds }) =>
  request<OSMLog>(imports, json(payload));
export const fetchOSMImport = (payload: { layer: OSMLayer; p_code: string; bbox?: OSMBounds | null }) =>
  request<OSMLog>(imports + 'fetch/', json(payload));
export const getOSMImports = () => request<OSMLog[]>(imports);
export const getOSMImport = (id: string) => request<OSMLog>(imports + encodeURIComponent(id) + '/');
export const getRoads = () => request<FeatureCollection>(geo + 'roads/');

const damage = assessments + 'damage-assessments/';
const jobs = assessments + 'processing-jobs/';
export type AnalysisJob = {
  id: string; asset: string; created_at: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed';
};
export type Assessment = {
  id: string; before_image_path: string; after_image_path: string;
  damage_level: DamageLevel | null; confidence: string | null; spatial_confidence: string | null;
  probabilities: Partial<Record<DamageLevel, number>> | null; verified: boolean;
  status: 'pending' | 'approved' | 'revision_requested' | 'field_verification';
  engineer_notes: string; estimated_cost?: { total_cost: number; currency?: string } | null;
};
export type ReviewAction = 'approve' | 'request-revision' | 'send-to-field' | 'reopen' | 'verify';
// TODO: CRUD المشاريع (ReconstructionProject) لزميلتي؛ هذه القراءة فقط.
export type ProjectReportStatus = 'pending_analysis' | 'final_approved' | 'revision_approved' | 'revision_rejected';
export type EmployeeReport = {
  id: string; project_name: string; allocated_budget: string | null; roi_score: number | null;
  p_code: string | null; p_code_name: string | null; sector: string | null; status: ProjectReportStatus;
  damage_level: DamageLevel | null; confidence: number | string | null;
  project_details: string | null; model_version: string | null;
  created_at: string | null; last_report_at: string | null;
};
export type FieldTeamReport = {
  approved_report__id: string | null;
  id: string; asset_id: string; p_code: string; p_code_name: string; area_sqm: number;
  assigned_user: string | null; assigned_user_name: string | null;
  status: Task['status']; damage_level: DamageLevel | null; observed_damage: DamageLevel | '';
  confidence: number | null; field_notes: string; security_warning: string;
  drone_image_path: string; drone_image_url: string | null; completed_at: string | null; hazards_count: number; created_at: string | null;
};
function reportUrl(path: string, params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  return assessments + path + (query.size ? '?' + query : '');
}
export const getEmployeeReports = (params: {
  p_code?: string; sector?: string; status?: string; search?: string;
} = {}) => request<EmployeeReport[]>(reportUrl('employee-reports/', params));
export const getEmployeeReportSummary = (p_code?: string) =>
  request<{ region: string | null; projects_count: number; total_budget: number; projects: EmployeeReport[] }>(
    reportUrl('employee-reports/summary/', { p_code }));
export const getFieldTeamReports = (params: {
  assigned_user?: string; p_code?: string; status?: Task['status']; search?: string;
} = {}) => request<FieldTeamReport[]>(reportUrl('field-team-reports/', params));
export const getFieldTeamReportSummary = () => request<{
  tasks_completed: number; hazards_reported: number; hazards_cleared: number; regions_covered: number;
}>(assessments + 'field-team-reports/summary/');

export type MaterialPriceInput = {
  material_name: string;
  unit_price: number | string;
  engineering_coefficient?: number | string;
  unit?: string;
  stock?: number | string;
  source?: string;
  previous_price?: number | string | null;
  effective_date?: string | null;
};
export type MaterialPriceSnapshot = {
  id: string; material_name: string; unit_price: string; engineering_coefficient: string;
  snapshot_timestamp: string; unit: string; stock: string; source: string;
  previous_price: string | null; effective_date: string | null;
};
type MaterialFilters = { material_name?: string; search?: string };
export const getMaterialPrices = (params: MaterialFilters = {}) =>
  request<MaterialPriceSnapshot[]>(reportUrl('material-prices/', params));
export const getLatestMaterialPrices = (params: MaterialFilters = {}) =>
  request<MaterialPriceSnapshot[]>(reportUrl('material-prices/latest/', params));
export const createMaterialPrice = (payload: MaterialPriceInput) =>
  request<MaterialPriceSnapshot>(assessments + 'material-prices/', json(payload));
export const getMaterialPriceHistory = (material_name?: string, limit?: number) =>
  request<MaterialPriceSnapshot[]>(reportUrl('material-prices/history/', { material_name, limit: limit?.toString() }));

export type PendingAssessment = Assessment & {
  p_code: string;
  p_code_name: string;
  area_sqm: string;
  last_activity: string | null;
};

type PendingParams = {
  status?: Assessment['status'];
  damage_level?: DamageLevel | 'null';
  p_code?: string;
  search?: string;
  include_approved?: boolean;
};

export function getPendingAssessments(params: PendingParams = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  return request<PendingAssessment[]>(damage + 'pending/' + (query.size ? '?' + query : ''));
}

export const getPendingAssessmentsCount = () => request<{ count: number }>(damage + 'pending/count/');
export const getAssessment = (id: string) => request<Assessment>(damage + id + '/');
export const getFieldTeam = () => request<{ id: string; username: string }[]>(damage + 'field-team/');
export const getAnalysisJobs = (asset?: string) => request<AnalysisJob[]>(
  jobs + '?job_type=damage_detection&' + (asset ? 'asset=' + encodeURIComponent(asset) : 'mine=true'));
export const getJob = (id: string) => request<AnalysisJob>(jobs + id + '/');
export const runAnalysis = (asset_id: string, before_image_path: string, after_image_path: string) =>
  request<AnalysisJob>(damage + 'run/', json({ asset_id, before_image_path, after_image_path }));
export const reviewAssessment = (id: string, action: ReviewAction, data: Payload) =>
  request<Assessment>(damage + id + '/' + action + '/', json(data, action === 'verify' ? 'PATCH' : 'POST'));
export const exportAssessments = async (format: 'csv' | 'geojson') =>
  (await sendRequest(damage + 'export/?format=' + format, {}, true)).blob();

export type DamageSummary = {
  verification?: {
    task_id: string; asset_id: string; area_sqm: string; damage_level: DamageLevel | null;
    confidence: string | null; engineer_notes: string; observed_damage: DamageLevel | '';
    field_team: string | null; field_notes: string; security_warning: string;
    drone_image_path: string; completed_at: string | null;
  };
  id: string; governorate_district: string; p_code: string;
  total: number; analyzed: number; damaged_area: string;
  intact: number; minor: number; major: number; destroyed: number;
};
export type RegionReport = {
  field_image_url: string | null;
  id: string; engineer: string; results: DamageSummary; notes: string; created_at: string;
};
const regionReports = assessments + 'region-damage-reports/';
export const getRegionReports = () => request<RegionReport[]>(regionReports);
export const getReportOptions = () => request<{
  regions: DamageSummary[]; employees: { id: string; username: string }[];
}>(regionReports + 'options/');
export const approveFieldReport = (field_task: string, recipient: string, notes: string) =>
  request<RegionReport>(regionReports, json({ field_task, recipient, notes }));
export const sendRegionReport = (payload: { region: string; recipient: string; notes: string }) =>
  request<RegionReport>(regionReports, json(payload));
