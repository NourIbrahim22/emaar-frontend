export type ProjectStatus = 'planning' | 'in_progress' | 'completed';
export type ProjectSector = 'housing' | 'health' | 'education' | 'infrastructure';

export interface Project {
  id: string;
  name: string;
  location: string;
  sector: ProjectSector;
  status: ProjectStatus;
  budget: number;
  spent: number;
  progress: number;
  start_date: string;
  end_date: string;
  team: string[];
  description: string;
  roi_grade?: 'A' | 'B' | 'C';
}