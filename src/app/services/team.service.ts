import { Injectable } from '@angular/core';
import { Firestore, collection, collectionData, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { TeamMember } from '../models';

const COL = 'team_members';

@Injectable({ providedIn: 'root' })
export class TeamService {
  constructor(private firestore: Firestore) {}

  getAll(): Observable<TeamMember[]> {
    const ref = query(collection(this.firestore, COL), orderBy('createdAt', 'asc'));
    return collectionData(ref, { idField: 'id' }).pipe(
      map(docs => docs.map(d => this.deserialize(d as Record<string, unknown>)))
    );
  }

  getSnapshot(): TeamMember[] {
    return [];
  }

  getById(id: string): TeamMember | undefined {
    // Use getAll() reactively in components
    return undefined;
  }

  async add(member: Omit<TeamMember, 'id' | 'createdAt' | 'avatarInitials'>): Promise<void> {
    await addDoc(collection(this.firestore, COL), {
      ...member,
      avatarInitials: this.initials(member.name),
      createdAt: new Date().toISOString(),
    });
  }

  async update(id: string, changes: Partial<TeamMember>): Promise<void> {
    const payload: Record<string, unknown> = { ...changes };
    if (changes.name) {
      payload['avatarInitials'] = this.initials(changes.name);
    }
    await updateDoc(doc(this.firestore, COL, id), payload);
  }

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, COL, id));
  }

  private initials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  private deserialize(d: Record<string, unknown>): TeamMember {
    return {
      ...(d as unknown as TeamMember),
      createdAt: new Date(d['createdAt'] as string),
    };
  }
}
