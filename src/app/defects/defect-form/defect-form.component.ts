import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DefectService } from '../../services/defect.service';
import { TeamService } from '../../services/team.service';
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

  members: TeamMember[] = [];
  saving = false;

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
    }
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }

  async submit(form: NgForm): Promise<void> {
    if (form.invalid || this.saving) return;
    this.saving = true;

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
    };

    try {
      if (this.isEdit && this.defect) {
        await this.defectService.update(this.defect.id, payload);
      } else {
        await this.defectService.add(payload);
      }
      this.saved.emit();
    } finally {
      this.saving = false;
    }
  }

  private formatDate(date: Date): string {
    return new Date(date).toISOString().split('T')[0];
  }
}
