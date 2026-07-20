import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { Defect, DefectStatus } from '../models';

const COL = 'defects';

@Injectable({ providedIn: 'root' })
export class DefectService {
  constructor(private firestore: Firestore) {}

  getAll(): Observable<Defect[]> {
    const ref = query(collection(this.firestore, COL), orderBy('createdAt', 'desc'));
    return collectionData(ref, { idField: 'id' }).pipe(
      map(docs => docs.map(d => this.deserialize(d as Record<string, unknown>)))
    );
  }

  getSnapshot(): Defect[] {
    return [];
  }

  async add(defect: Omit<Defect, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    const now = new Date().toISOString();
    await addDoc(collection(this.firestore, COL), {
      ...defect,
      scheduledDate: defect.scheduledDate ? (defect.scheduledDate as Date).toISOString() : null,
      dueDate: defect.dueDate ? (defect.dueDate as Date).toISOString() : null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async update(id: string, changes: Partial<Defect>): Promise<void> {
    const payload: Record<string, unknown> = { ...changes, updatedAt: new Date().toISOString() };
    if (changes.scheduledDate !== undefined) {
      payload['scheduledDate'] = changes.scheduledDate ? (changes.scheduledDate as Date).toISOString() : null;
    }
    if (changes.dueDate !== undefined) {
      payload['dueDate'] = changes.dueDate ? (changes.dueDate as Date).toISOString() : null;
    }
    await updateDoc(doc(this.firestore, COL, id), payload);
  }

  async updateStatus(id: string, status: DefectStatus): Promise<void> {
    await this.update(id, { status });
  }

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, COL, id));
  }

  getStats(): { total: number; open: number; inProgress: number; onHold: number; resolved: number; closed: number; critical: number } {
    return { total: 0, open: 0, inProgress: 0, onHold: 0, resolved: 0, closed: 0, critical: 0 };
  }

  private deserialize(d: Record<string, unknown>): Defect {
    return {
      ...(d as unknown as Defect),
      createdAt: new Date(d['createdAt'] as string),
      updatedAt: new Date(d['updatedAt'] as string),
      dueDate: d['dueDate'] ? new Date(d['dueDate'] as string) : null,
      scheduledDate: d['scheduledDate'] ? new Date(d['scheduledDate'] as string) : null,
      tags: (d['tags'] as string[]) ?? [],
    };
  }
}
