import { useEffect, useRef, useState } from 'react';
import {
  exportAssessments, getAdminBoundaries, getAnalysisJobs, getAssessment, getAssets,
  getEstimate, getFieldTeam, getJob, reviewAssessment, runAnalysis, uploadSatelliteImage,
  type AnalysisJob, type Assessment, type Estimate, type ReviewAction,
} from '../../lib/api';

type AssetOption = { id: string; label: string; boundary: string };
export const jobLabels = { pending: 'بانتظار المعالجة', running: 'قيد المعالجة', failed: 'فشل التحليل', completed: 'مكتمل' };
export const reviewLabels = {
  pending: 'قيد المراجعة', approved: 'معتمد', revision_requested: 'مطلوب تعديل', field_verification: 'تحقق ميداني',
};
export const levelLabels = { intact: 'سليم', minor: 'طفيف', major: 'كبير', destroyed: 'مدمر' };
export const confidenceLabels = { low: 'منخفضة', medium: 'متوسطة', high: 'مرتفعة' };

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function useSatelliteImage(label: string) {
  const [path, setPath] = useState('');
  const [image, setImage] = useState<{ name: string; size: number; url: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url);
  }, [image]);

  const reset = (value = '') => {
    controller.current?.abort();
    setImage(null);
    setUploading(false);
    setPath(value);
    setError('');
  };

  const select = async (file: File) => {
    reset();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('حجم الصورة يتجاوز الحد الأقصى البالغ 20 م.ب.');
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setImage({ name: file.name, size: file.size, url: URL.createObjectURL(file) });
    setUploading(true);
    try {
      const upload = await uploadSatelliteImage(file, {
        capture_date: new Date().toISOString(), resolution_type: 'unknown',
      }, request.signal);
      const stored = upload.minio_raw_path || upload.image;
      if (!stored?.trim()) throw new Error('Missing image path');
      if (!request.signal.aborted) setPath(stored);
    } catch {
      if (!request.signal.aborted) setError('تعذّر رفع ' + label + '. تحقق من الملف والاتصال وأعد المحاولة.');
    } finally {
      if (!request.signal.aborted) setUploading(false);
    }
  };

  return { path, image, uploading, error, select, reset };
}

export function useAnalysis() {
  const [assetVersion, setAssetVersion] = useState(0);
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [assetStatus, setAssetStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [regions, setRegions] = useState<Awaited<ReturnType<typeof getAdminBoundaries>>>([]);
  const [team, setTeam] = useState<Awaited<ReturnType<typeof getFieldTeam>>>([]);
  const [history, setHistory] = useState<AnalysisJob[]>([]);
  const [assetId, setAssetId] = useState('');
  const before = useSatelliteImage('صورة قبل الضرر');
  const after = useSatelliteImage('صورة بعد الضرر');
  const beforePath = before.path;
  const afterPath = after.path;
  const [job, setJob] = useState<AnalysisJob>();
  const [result, setResult] = useState<Assessment>();
  const [cost, setCost] = useState<Estimate>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const processing = job?.status === 'pending' || job?.status === 'running';

  useEffect(() => {
    let active = true;
    // Unassessed OSM imports have a null damage_level. Request the entire collection.
    getAssets().then(({ features }) => {
      if (!active) return;
      setAssets(features.map(({ id, properties: p }) => ({
        id: String(id), boundary: String(p?.p_code ?? ''),
        label: [p?.p_code_name, p?.area_sqm != null ? p.area_sqm + ' م²' : '', id]
          .filter(Boolean).join(' · '),
      })));
      setAssetStatus('ready');
    }).catch(() => {
      if (active) setAssetStatus('error');
    });
    return () => { active = false; };
  }, [assetVersion]);

  useEffect(() => {
    let active = true;
    const fail = (e: unknown) => { if (active) setError(String(e)); };
    getAdminBoundaries().then(rows => { if (active) setRegions(rows); }).catch(fail);
    getFieldTeam().then(rows => { if (active) setTeam(rows); }).catch(fail);
    getAnalysisJobs().then(rows => { if (active) setHistory(rows.filter(row => row.asset)); }).catch(fail);
    return () => { active = false; };
  }, []);

  const selectAsset = async (id: string) => {
    if (busy) return;
    setAssetId(id);
    setResult(undefined);
    setJob(undefined);
    setCost(undefined);
    setError('');
    // Keep files picked before the first asset selection.
    const keepBefore = !assetId && id && before.image;
    const keepAfter = !assetId && id && after.image;
    if (!keepBefore) before.reset();
    if (!keepAfter) after.reset();
    if (!id) return;
    setBusy(true);
    try {
      const [assessment, jobs] = await Promise.all([getAssessment(id), getAnalysisJobs(id)]);
      setResult(assessment);
      setJob(jobs[0]);
      if (!keepBefore) before.reset(assessment.before_image_path);
      if (!keepAfter) after.reset(assessment.after_image_path);
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  };

  const refreshStatus = async () => {
    if (!job || busy || !processing) return;
    setBusy(true);
    setError('');
    try {
      const next = await getJob(job.id);
      if (next.status === 'completed' || next.status === 'failed') {
        setResult(await getAssessment(assetId));
      }
      setJob(next);
      setHistory(rows => rows.map(row => row.id === next.id ? next : row));
    } catch {
      setError('تعذّر تحديث حالة التحليل. حاول مرة أخرى.');
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!result || (processing && result.status !== 'approved')) return;
    let active = true;
    if (result.estimated_cost) setCost(result.estimated_cost);
    getEstimate(result.id).then(value => { if (active) setCost(value); })
      .catch(e => { if (active) setError(String(e)); });
    return () => { active = false; };
  }, [result, processing]);

  const run = async () => {
    if (busy || processing || !assetId || !beforePath.trim() || !afterPath.trim()) return;
    setBusy(true);
    setError('');
    try {
      const next = await runAnalysis(assetId, beforePath.trim(), afterPath.trim());
      setJob(next);
      setHistory(rows => [next, ...rows]);
      setCost(undefined);
      setResult(undefined);
      try {
        setResult(await getAssessment(assetId));
      } catch {
        setError('تم إنشاء المهمة، لكن تعذّر تحميل التقييم. حدّث الحالة لاحقاً.');
      }
    } catch (e) {
      const detail = e instanceof Error ? e.message : '';
      setError(/^HTTP 5/.test(detail) || !detail || e instanceof TypeError
        ? 'تعذّر بدء تحليل الأضرار. تحقق من الاتصال بالخادم وحاول مرة أخرى.'
        : 'تعذّر بدء تحليل الأضرار. ' + detail);
    }
    finally { setBusy(false); }
  };

  const review = async (action: ReviewAction, data: Record<string, unknown> = {}) => {
    if (!result || busy) return false;
    setBusy(true);
    setError('');
    try {
      const updated = await reviewAssessment(result.id, action, data);
      setResult(updated);
      if (action === 'reopen') {
        try {
          setResult(await getAssessment(result.id));
        } catch {
          setError('تمت إعادة فتح التقييم، لكن تعذّر تحميل آخر تحديث.');
        }
      }
      return true;
    } catch (e) { setError(String(e)); return false; }
    finally { setBusy(false); }
  };

  const exportFile = async (format: 'csv' | 'geojson') => {
    try { download(await exportAssessments(format), 'assessments.' + format); }
    catch (e) { setError(String(e)); }
  };

  const refreshAssets = () => {
    setAssetStatus('loading');
    setAssetVersion(n => n + 1);
  };

  return { assets, assetStatus, refreshAssets, regions, team, history, assetId, selectAsset, before, after, job, result, cost, busy, error, processing, run, refreshStatus, review, exportFile };
}
