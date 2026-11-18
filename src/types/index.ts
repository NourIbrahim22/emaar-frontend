export * from './user.types';
export * from './asset.types';

export type FieldTaskStatus = 'pending' | 'in_progress' | 'completed';

export interface FieldTask {
  id: string;
  assessment_id: string;
  location: string;
  coordinates: { lat: number; lng: number };
  reason: string; // سبب التحقق (ثقة منخفضة، تنازع، إلخ)
  priority: 'low' | 'medium' | 'high';
  status: FieldTaskStatus;
  due_date: string;
  assigned_to: string;
  created_at: string;
}
