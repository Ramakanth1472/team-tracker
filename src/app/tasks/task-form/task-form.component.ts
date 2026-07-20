import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Subscription } from 'rxjs';
import { TaskService } from '../../services/task.service';
import { TeamService } from '../../services/team.service';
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

  members: TeamMember[] = [];
  saving = false;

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
      status: this.model.status,
      priority: this.model.priority,
      assigneeId: this.model.assigneeId,
      assigneeName: assignee?.name ?? '',
      scheduledDate: this.model.scheduledDate ? new Date(this.model.scheduledDate) : null,
      dueDate: this.model.dueDate ? new Date(this.model.dueDate) : null,
      tags: this.model.tags.split(',').map(t => t.trim()).filter(Boolean),
    };

    try {
      if (this.isEdit && this.task) {
        await this.taskService.update(this.task.id, payload);
      } else {
        await this.taskService.add(payload);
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
