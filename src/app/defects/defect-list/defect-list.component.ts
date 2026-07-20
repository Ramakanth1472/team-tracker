import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { DefectService } from '../../services/defect.service';
import { TeamService } from '../../services/team.service';
import { Defect, DefectStatus, DefectSeverity, DefectPriority } from '../../models';
import { TeamMember } from '../../models';
import { DetailItem } from '../../shared/detail-panel/detail-panel.component';

@Component({
  selector: 'app-defect-list',
  standalone: false,
  templateUrl: './defect-list.component.html',
  styleUrl: './defect-list.component.scss',
})
export class DefectListComponent implements OnInit, OnDestroy {
  defects: Defect[] = [];
  filteredDefects: Defect[] = [];
  members: TeamMember[] = [];
  showForm = false;
  editingDefect: Defect | null = null;
  detailItem: DetailItem | null = null;

  filterStatus: DefectStatus | 'all' = 'all';
  filterSeverity: DefectSeverity | 'all' = 'all';
  filterPriority: DefectPriority | 'all' = 'all';
  filterAssignee = 'all';
  searchQuery = '';

  statuses: (DefectStatus | 'all')[] = ['all', 'open', 'in-progress', 'on-hold', 'resolved', 'closed'];
  severities: (DefectSeverity | 'all')[] = ['all', 'critical', 'major', 'minor', 'trivial'];
  priorities: (DefectPriority | 'all')[] = ['all', 'high', 'medium', 'low'];

  private sub = new Subscription();

  constructor(
    private defectService: DefectService,
    private teamService: TeamService,
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.defectService.getAll().subscribe(defects => {
        this.defects = defects;
        this.applyFilters();
      })
    );
    this.sub.add(
      this.teamService.getAll().subscribe(m => (this.members = m))
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  applyFilters(): void {
    this.filteredDefects = this.defects.filter(d => {
      const matchStatus   = this.filterStatus   === 'all' || d.status   === this.filterStatus;
      const matchSeverity = this.filterSeverity === 'all' || d.severity === this.filterSeverity;
      const matchPriority = this.filterPriority === 'all' || d.priority === this.filterPriority;
      const matchAssignee = this.filterAssignee === 'all' || d.assigneeId === this.filterAssignee;
      const q = this.searchQuery.toLowerCase();
      const matchSearch = !q || d.title.toLowerCase().includes(q) || d.description.toLowerCase().includes(q);
      return matchStatus && matchSeverity && matchPriority && matchAssignee && matchSearch;
    });
  }

  openCreate(): void {
    this.detailItem = null;
    this.editingDefect = null;
    this.showForm = true;
  }

  openEdit(defect: Defect): void {
    this.detailItem = null;
    this.editingDefect = { ...defect };
    this.showForm = true;
  }

  openDetail(defect: Defect): void {
    this.detailItem = { type: 'defect', data: defect };
  }

  onDetailEdit(item: DetailItem): void {
    this.detailItem = null;
    if (item.type === 'defect') this.openEdit(item.data);
  }

  closeForm(): void {
    this.showForm = false;
    this.editingDefect = null;
  }

  async deleteDefect(id: string): Promise<void> {
    if (confirm('Delete this defect?')) {
      await this.defectService.delete(id);
    }
  }

  async cycleStatus(defect: Defect): Promise<void> {
    const order: DefectStatus[] = ['open', 'in-progress', 'on-hold', 'resolved', 'closed'];
    const next = order[(order.indexOf(defect.status) + 1) % order.length];
    await this.defectService.updateStatus(defect.id, next);
  }

  getStatusClass(status: string): string {
    return 'badge badge--' + status;
  }

  getSeverityClass(severity: string): string {
    return 'badge badge--severity-' + severity;
  }

  getPriorityClass(priority: string): string {
    return 'badge badge--priority-' + priority;
  }

  trackById(_: number, item: Defect): string {
    return item.id;
  }

  isOverdue(defect: Defect): boolean {
    return (
      !!defect.dueDate &&
      new Date(defect.dueDate) < new Date() &&
      defect.status !== 'resolved' &&
      defect.status !== 'closed' &&
      defect.status !== 'on-hold'
    );
  }
}
