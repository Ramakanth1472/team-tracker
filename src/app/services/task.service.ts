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

  getSnapshot(): Task[] {
    // Synchronous snapshot not available with Firestore — use getAll() instead
    return [];
  }

  async add(task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    const now = new Date().toISOString();
    await addDoc(collection(this.firestore, COL), {
      ...task,
      scheduledDate: task.scheduledDate ? (task.scheduledDate as Date).toISOString() : null,
      dueDate: task.dueDate ? (task.dueDate as Date).toISOString() : null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async update(id: string, changes: Partial<Task>): Promise<void> {
    const payload: Record<string, unknown> = { ...changes, updatedAt: new Date().toISOString() };
    if (changes.scheduledDate !== undefined) {
      payload['scheduledDate'] = changes.scheduledDate ? (changes.scheduledDate as Date).toISOString() : null;
    }
    if (changes.dueDate !== undefined) {
      payload['dueDate'] = changes.dueDate ? (changes.dueDate as Date).toISOString() : null;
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
    // Stats are computed reactively in components via getAll() — this stub keeps the interface
    return { total: 0, todo: 0, inProgress: 0, onHold: 0, done: 0, highPriority: 0 };
  }

  private deserialize(d: Record<string, unknown>): Task {
    return {
      ...(d as unknown as Task),
      createdAt: new Date(d['createdAt'] as string),
      updatedAt: new Date(d['updatedAt'] as string),
      dueDate: d['dueDate'] ? new Date(d['dueDate'] as string) : null,
      scheduledDate: d['scheduledDate'] ? new Date(d['scheduledDate'] as string) : null,
      tags: (d['tags'] as string[]) ?? [],
    };
  }
}
