export type TaskStatus = 'todo' | 'in-progress' | 'on-hold' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  assigneeName?: string;
  scheduledDate: Date | null;
  dueDate: Date | null;
  images: string[];
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
}
