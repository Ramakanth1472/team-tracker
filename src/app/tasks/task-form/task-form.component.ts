import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Subscription } from 'rxjs';
import { TaskService } from '../../services/task.service';
import { TeamService } from '../../services/team.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { Task, TaskStatus, TaskPriority } from '../../models';
import { TeamMember } from '../../models';

@Component({
  selector: 'app-task-form',
  standalone: false,
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.scss',
})
export class TaskFormComponent implements OnInit, OnDestroy {
  @Input() task: Task | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
  @ViewChild('imageInput') imageInput!: ElementRef<HTMLInputElement>;

  members: TeamMember[] = [];
  saving = false;
  uploadProgress = 0;
  errorMessage = '';

  // Image handling
  existingImages: string[] = [];
  newImageFiles: File[] = [];
  newImagePreviews: string[] = [];

  model = {
    title: '',
    description: '',
    status: 'todo' as TaskStatus,
    priority: 'medium' as TaskPriority,
    assigneeId: '',
    scheduledDate: '',
    dueDate: '',
    tags: '',
  };

  statuses: TaskStatus[] = ['todo', 'in-progress', 'on-hold', 'done'];
  priorities: TaskPriority[] = ['low', 'medium', 'high'];

  private sub = new Subscription();
  get isEdit(): boolean { return !!this.task; }

  constructor(
    private taskService: TaskService,
    private teamService: TeamService,
    private imageUploadService: ImageUploadService,
  ) {}

  ngOnInit(): void {
    this.sub.add(this.teamService.getAll().subscribe(m => (this.members = m)));
    if (this.task) {
      this.model = {
        title: this.task.title,
        description: this.task.description,
        status: this.task.status,
        priority: this.task.priority,
        assigneeId: this.task.assigneeId,
        scheduledDate: this.task.scheduledDate ? this.formatDate(this.task.scheduledDate) : '',
        dueDate: this.task.dueDate ? this.formatDate(this.task.dueDate) : '',
        tags: this.task.tags.join(', '),
      };
      this.existingImages = [...(this.task.images ?? [])];
    }
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }

  pickImages(): void { this.imageInput.nativeElement.click(); }

  onImagesPicked(event: Event): void {
    const files = Array.from((event.target as HTMLInputElement).files ?? []);
    files.forEach(file => {
      this.newImageFiles.push(file);
      const reader = new FileReader();
      reader.onload = e => this.newImagePreviews.push(e.target?.result as string);
      reader.readAsDataURL(file);
    });
  }

  removeNewImage(index: number): void {
    this.newImageFiles.splice(index, 1);
    this.newImagePreviews.splice(index, 1);
  }

  removeExistingImage(index: number): void {
    this.existingImages.splice(index, 1);
  }

  async submit(form: NgForm): Promise<void> {
    if (form.invalid || this.saving) return;
    this.saving = true;
    this.uploadProgress = 0;
    this.errorMessage = '';

    // 20-second overall timeout guard
    const timeoutId = setTimeout(() => {
      if (this.saving) {
        this.saving = false;
        this.errorMessage = 'Save timed out. Check your Firebase rules and internet connection.';
      }
    }, 20000);

    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < this.newImageFiles.length; i++) {
        const url = await this.imageUploadService.upload(
          this.newImageFiles[i], 'tasks',
          pct => { this.uploadProgress = Math.round(((i / this.newImageFiles.length) + pct / 100 / this.newImageFiles.length) * 100); }
        );
        uploadedUrls.push(url);
      }

      const assignee = this.members.find(m => m.id === this.model.assigneeId);
      const payload = {
        title: this.model.title.trim(),
        description: this.model.description.trim(),
        status: this.model.status,
        priority: this.model.priority,
        assigneeId: this.model.assigneeId,
        assigneeName: assignee?.name ?? '',
        scheduledDate: this.model.scheduledDate ? new Date(this.model.scheduledDate) : null,
        dueDate: this.model.dueDate ? new Date(this.model.dueDate) : null,
        tags: this.model.tags.split(',').map(t => t.trim()).filter(Boolean),
        images: [...this.existingImages, ...uploadedUrls],
      };

      if (this.isEdit && this.task) {
        await this.taskService.update(this.task.id, payload);
      } else {
        await this.taskService.add(payload);
      }
      clearTimeout(timeoutId);
      this.saved.emit();
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      this.errorMessage = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
    } finally {
      this.saving = false;
    }
  }

  private formatDate(date: Date): string {
    return new Date(date).toISOString().split('T')[0];
  }
}
