export type ProjectStatus = 'draft' | 'pending_engineer' | 'approved' | 'in_progress' | 'completed';
export type ProjectSector = 'housing' | 'health' | 'education' | 'infrastructure';

export interface Project {
  id: string;
  name: string;
  sector: ProjectSector;
  pcode: string;
  regionName: string;
  status: ProjectStatus;
  budget?: number;
  expectedCost?: number;
  lowCost?: number;
  highCost?: number;
  verificationRate?: number;
  roiGrade?: 'A' | 'B' | 'C';
  createdAt: string;
  createdBy: string;
}