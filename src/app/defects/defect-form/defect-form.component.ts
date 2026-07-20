import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DefectService } from '../../services/defect.service';
import { TeamService } from '../../services/team.service';
import { ImageUploadService } from '../../services/image-upload.service';
import { Defect, DefectStatus, DefectSeverity, DefectPriority } from '../../models';
import { TeamMember } from '../../models';

@Component({
  selector: 'app-defect-form',
  standalone: false,
  templateUrl: './defect-form.component.html',
  styleUrl: './defect-form.component.scss',
})
export class DefectFormComponent implements OnInit, OnDestroy {
  @Input() defect: Defect | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
  @ViewChild('imageInput') imageInput!: ElementRef<HTMLInputElement>;

  members: TeamMember[] = [];
  saving = false;
  uploadProgress = 0;
  errorMessage = '';

  existingImages: string[] = [];
  newImageFiles: File[] = [];
  newImagePreviews: string[] = [];

  model = {
    title: '',
    description: '',
    stepsToReproduce: '',
    status: 'open' as DefectStatus,
    severity: 'minor' as DefectSeverity,
    priority: 'medium' as DefectPriority,
    assigneeId: '',
    reportedBy: '',
    scheduledDate: '',
    dueDate: '',
    tags: '',
  };

  statuses: DefectStatus[]   = ['open', 'in-progress', 'on-hold', 'resolved', 'closed'];
  severities: DefectSeverity[] = ['critical', 'major', 'minor', 'trivial'];
  priorities: DefectPriority[] = ['high', 'medium', 'low'];

  private sub = new Subscription();
  get isEdit(): boolean { return !!this.defect; }

  constructor(
    private defectService: DefectService,
    private teamService: TeamService,
    private imageUploadService: ImageUploadService,
  ) {}

  ngOnInit(): void {
    this.sub.add(this.teamService.getAll().subscribe(m => (this.members = m)));
    if (this.defect) {
      this.model = {
        title: this.defect.title,
        description: this.defect.description,
        stepsToReproduce: this.defect.stepsToReproduce,
        status: this.defect.status,
        severity: this.defect.severity,
        priority: this.defect.priority,
        assigneeId: this.defect.assigneeId,
        reportedBy: this.defect.reportedBy,
        scheduledDate: this.defect.scheduledDate ? this.formatDate(this.defect.scheduledDate) : '',
        dueDate: this.defect.dueDate ? this.formatDate(this.defect.dueDate) : '',
        tags: this.defect.tags.join(', '),
      };
      this.existingImages = [...(this.defect.images ?? [])];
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
          this.newImageFiles[i], 'defects',
          pct => { this.uploadProgress = Math.round(((i / this.newImageFiles.length) + pct / 100 / this.newImageFiles.length) * 100); }
        );
        uploadedUrls.push(url);
      }

      const assignee = this.members.find(m => m.id === this.model.assigneeId);
      const payload = {
        title: this.model.title.trim(),
        description: this.model.description.trim(),
        stepsToReproduce: this.model.stepsToReproduce.trim(),
        status: this.model.status,
        severity: this.model.severity,
        priority: this.model.priority,
        assigneeId: this.model.assigneeId,
        assigneeName: assignee?.name ?? '',
        reportedBy: this.model.reportedBy.trim(),
        scheduledDate: this.model.scheduledDate ? new Date(this.model.scheduledDate) : null,
        dueDate: this.model.dueDate ? new Date(this.model.dueDate) : null,
        tags: this.model.tags.split(',').map(t => t.trim()).filter(Boolean),
        images: [...this.existingImages, ...uploadedUrls],
      };

      if (this.isEdit && this.defect) {
        await this.defectService.update(this.defect.id, payload);
      } else {
        await this.defectService.add(payload);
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
