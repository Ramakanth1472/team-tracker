import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { Task, TaskStatus } from '../models';

const COL = 'tasks';

@Injectable({ providedIn: 'root' })
export class TaskService {
  constructor(private firestore: Firestore) {}

  getAll(): Observable<Task[]> {
    const ref = query(collection(this.firestore, COL), orderBy('createdAt', 'desc'));
    return collectionData(ref, { idField: 'id' }).pipe(
      map(docs => docs.map(d => this.deserialize(d as Record<string, unknown>)))
    );
  }

  getSnapshot(): Task[] { return []; }

  async add(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    const now = new Date().toISOString();
    await addDoc(collection(this.firestore, COL), {
      ...task,
      scheduledDate: task.scheduledDate ? this.toLocalDateString(task.scheduledDate as Date) : null,
      dueDate: task.dueDate ? this.toLocalDateString(task.dueDate as Date) : null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async update(id: string, changes: Partial<Task>): Promise<void> {
    const payload: Record<string, unknown> = { ...changes, updatedAt: new Date().toISOString() };
    if (changes.scheduledDate !== undefined) {
      payload['scheduledDate'] = changes.scheduledDate ? this.toLocalDateString(changes.scheduledDate as Date) : null;
    }
    if (changes.dueDate !== undefined) {
      payload['dueDate'] = changes.dueDate ? this.toLocalDateString(changes.dueDate as Date) : null;
    }
    await updateDoc(doc(this.firestore, COL, id), payload);
  }

  async updateStatus(id: string, status: TaskStatus): Promise<void> {
    await this.update(id, { status });
  }

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, COL, id));
  }

  getStats(): { total: number; todo: number; inProgress: number; onHold: number; done: number; highPriority: number } {
    return { total: 0, todo: 0, inProgress: 0, onHold: 0, done: 0, highPriority: 0 };
  }

  private deserialize(d: Record<string, unknown>): Task {
    return {
      ...(d as unknown as Task),
      createdAt: new Date(d['createdAt'] as string),
      updatedAt: new Date(d['updatedAt'] as string),
      dueDate: d['dueDate'] ? this.parseLocalDate(d['dueDate'] as string) : null,
      scheduledDate: d['scheduledDate'] ? this.parseLocalDate(d['scheduledDate'] as string) : null,
      tags: (d['tags'] as string[]) ?? [],
      images: (d['images'] as string[]) ?? [],
    };
  }

  private toLocalDateString(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Parse YYYY-MM-DD as local date (avoids UTC shift)
  private parseLocalDate(s: string): Date {
    const [y, m, d] = s.split('T')[0].split('-').map(Number);
    return new Date(y, m - 1, d);
  }
}
