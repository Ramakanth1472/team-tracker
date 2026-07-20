export type DefectStatus = 'open' | 'in-progress' | 'on-hold' | 'resolved' | 'closed';
export type DefectSeverity = 'critical' | 'major' | 'minor' | 'trivial';
export type DefectPriority = 'low' | 'medium' | 'high';

export interface Defect {
  id: string;
  title: string;
  description: string;
  stepsToReproduce: string;
  status: DefectStatus;
  severity: DefectSeverity;
  priority: DefectPriority;
  assigneeId: string;
  assigneeName?: string;
  reportedBy: string;
  scheduledDate: Date | null;
  dueDate: Date | null;
  images: string[];
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
}
