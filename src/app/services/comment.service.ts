import { Injectable } from '@angular/core';
import {
  Firestore, collection, collectionData, doc,
  addDoc, deleteDoc, query, where, orderBy,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { Comment } from '../models/comment.model';

const COL = 'comments';

@Injectable({ providedIn: 'root' })
export class CommentService {
  constructor(private firestore: Firestore) {}

  getForParent(parentId: string): Observable<Comment[]> {
    const ref = query(
      collection(this.firestore, COL),
      where('parentId', '==', parentId),
      orderBy('createdAt', 'asc'),
    );
    return collectionData(ref, { idField: 'id' }).pipe(
      map(docs => docs.map(d => this.deserialize(d as Record<string, unknown>)))
    );
  }

  async add(
    parentId: string,
    parentType: 'task' | 'defect',
    text: string,
    authorName: string,
    imageUrl: string | null = null,
  ): Promise<void> {
    await addDoc(collection(this.firestore, COL), {
      parentId,
      parentType,
      text: text.trim(),
      authorName: authorName.trim(),
      imageUrl: imageUrl ?? null,
      createdAt: new Date().toISOString(),
    });
  }

  async delete(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, COL, id));
  }

  private deserialize(d: Record<string, unknown>): Comment {
    return {
      ...(d as unknown as Comment),
      createdAt: new Date(d['createdAt'] as string),
      imageUrl: (d['imageUrl'] as string) ?? null,
    };
  }
}
