import {
  Component, Input, Output, EventEmitter,
  OnInit, OnDestroy, OnChanges, SimpleChanges,
  ChangeDetectorRef, ApplicationRef, ViewChild, ElementRef,
} from '@angular/core';
import { Unsubscribable } from 'rxjs';
import { Task } from '../../models/task.model';
import { Defect } from '../../models/defect.model';
import { Comment } from '../../models/comment.model';
import { CommentService } from '../../services/comment.service';
import { ImageUploadService } from '../../services/image-upload.service';

export type DetailItem = { type: 'task'; data: Task } | { type: 'defect'; data: Defect };

@Component({
  selector: 'app-detail-panel',
  standalone: false,
  templateUrl: './detail-panel.component.html',
  styleUrl: './detail-panel.component.scss',
})
export class DetailPanelComponent implements OnInit, OnDestroy, OnChanges {
  @Input() item: DetailItem | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() editRequested = new EventEmitter<DetailItem>();

  @ViewChild('commentFileInput') commentFileInput!: ElementRef<HTMLInputElement>;

  comments: Comment[] = [];
  newCommentText = '';
  newCommentAuthor = '';
  commentImageFile: File | null = null;
  commentImagePreview: string | null = null;
  commentUploadProgress = 0;
  submitting = false;
  isFullscreen = false;
  lightboxUrl: string | null = null;

  // Use a plain subscription reference — avoids Subscription.add() reuse bug
  private commentUnsub: Unsubscribable | null = null;

  constructor(
    private commentService: CommentService,
    private imageUploadService: ImageUploadService,
    private cdr: ChangeDetectorRef,
    private appRef: ApplicationRef,
  ) {}

  ngOnInit(): void { this.loadComments(); }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['item']) this.loadComments();
  }

  ngOnDestroy(): void { this.commentUnsub?.unsubscribe(); }

  private loadComments(): void {
    // Tear down previous subscription before creating a new one
    this.commentUnsub?.unsubscribe();
    this.commentUnsub = null;
    this.comments = [];

    const id = this.parentId;
    if (!id) return;

    this.commentUnsub = this.commentService.getForParent(id).subscribe({
      next: comments => {
        this.comments = comments;
        this.cdr.detectChanges();
        this.appRef.tick();
      },
      error: err => console.error('Comment subscription error:', err),
    });
  }

  pickCommentImage(): void { this.commentFileInput.nativeElement.click(); }

  onCommentImagePicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.commentImageFile = file;
    const reader = new FileReader();
    reader.onload = e => {
      this.commentImagePreview = e.target?.result as string;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  removeCommentImage(): void {
    this.commentImageFile = null;
    this.commentImagePreview = null;
    if (this.commentFileInput) this.commentFileInput.nativeElement.value = '';
  }

  async submitComment(): Promise<void> {
    if (!this.newCommentText.trim() || !this.newCommentAuthor.trim() || this.submitting) return;
    this.submitting = true;
    this.commentUploadProgress = 0;
    try {
      let imageUrl: string | null = null;
      if (this.commentImageFile) {
        imageUrl = await this.imageUploadService.upload(
          this.commentImageFile, 'comments',
          pct => { this.commentUploadProgress = pct; this.cdr.detectChanges(); }
        );
      }
      await this.commentService.add(
        this.parentId, this.item!.type,
        this.newCommentText, this.newCommentAuthor, imageUrl,
      );
      this.newCommentText = '';
      this.removeCommentImage();
      this.commentUploadProgress = 0;
    } catch (err) {
      console.error('Comment submit error:', err);
    } finally {
      this.submitting = false;
      this.cdr.detectChanges();
    }
  }

  async deleteComment(id: string): Promise<void> {
    await this.commentService.delete(id);
  }

  openLightbox(url: string): void { this.lightboxUrl = url; }
  closeLightbox(): void { this.lightboxUrl = null; }
  toggleFullscreen(): void { this.isFullscreen = !this.isFullscreen; }

  get parentId(): string {
    if (!this.item) return '';
    return this.item.type === 'task' ? this.item.data.id : this.item.data.id;
  }

  get isTask(): boolean { return this.item?.type === 'task'; }
  get task(): Task | null { return this.item?.type === 'task' ? this.item.data : null; }
  get defect(): Defect | null { return this.item?.type === 'defect' ? this.item.data : null; }
  get itemTitle(): string { return this.task?.title ?? this.defect?.title ?? ''; }
  get itemDescription(): string { return this.task?.description ?? this.defect?.description ?? ''; }
  get itemImages(): string[] { return this.task?.images ?? this.defect?.images ?? []; }

  getStatusClass(s: string): string { return 'badge badge--' + s; }
  getPriorityClass(p: string): string { return 'badge badge--priority-' + p; }
  getSeverityClass(s: string): string { return 'badge badge--severity-' + s; }
  requestEdit(): void { if (this.item) this.editRequested.emit(this.item); }
  trackById(_: number, c: Comment): string { return c.id; }
}
