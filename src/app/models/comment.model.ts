export interface Comment {
  id: string;
  parentId: string;
  parentType: 'task' | 'defect';
  text: string;
  authorName: string;
  imageUrl: string | null;
  createdAt: Date;
}
