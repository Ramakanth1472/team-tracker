import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Task } from '../../models/task.model';
import { Defect } from '../../models/defect.model';

export type DetailItem = { type: 'task'; data: Task } | { type: 'defect'; data: Defect };

@Component({
  selector: 'app-detail-panel',
  standalone: false,
  templateUrl: './detail-panel.component.html',
  styleUrl: './detail-panel.component.scss',
})
export class DetailPanelComponent {
  @Input() item: DetailItem | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() editRequested = new EventEmitter<DetailItem>();

  get isTask(): boolean {
    return this.item?.type === 'task';
  }

  get task(): Task | null {
    return this.item?.type === 'task' ? this.item.data : null;
  }

  get defect(): Defect | null {
    return this.item?.type === 'defect' ? this.item.data : null;
  }

  getStatusClass(status: string): string {
    return 'badge badge--' + status;
  }

  getPriorityClass(priority: string): string {
    return 'badge badge--priority-' + priority;
  }

  getSeverityClass(severity: string): string {
    return 'badge badge--severity-' + severity;
  }

  requestEdit(): void {
    if (this.item) this.editRequested.emit(this.item);
  }
}
