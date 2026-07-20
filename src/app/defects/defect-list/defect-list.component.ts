import { Component, OnInit, OnDestroy, ChangeDetectorRef, ApplicationRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { DefectService } from '../../services/defect.service';
import { TeamService } from '../../services/team.service';
import { Defect, DefectStatus, DefectPriority } from '../../models';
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
  filterTag = 'all';
  filterPriority: DefectPriority | 'all' = 'all';
  filterAssignee = 'all';
  searchQuery = '';

  statuses: (DefectStatus | 'all')[] = ['all', 'open', 'in-progress', 'on-hold', 'resolved', 'closed'];
  priorities: (DefectPriority | 'all')[] = ['all', 'high', 'medium', 'low'];

  get availableTags(): string[] {
    const all = this.defects.flatMap(d => d.tags);
    return ['all', ...Array.from(new Set(all)).sort()];
  }

  private sub = new Subscription();

  constructor(
    private defectService: DefectService,
    private teamService: TeamService,
    private cdr: ChangeDetectorRef,
    private appRef: ApplicationRef,
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.defectService.getAll().subscribe(defects => {
        this.defects = defects;
        this.applyFilters();
        this.cdr.detectChanges();
        this.appRef.tick();
      })
    );
    this.sub.add(
      this.teamService.getAll().subscribe(m => {
        this.members = m;
        this.cdr.detectChanges();
        this.appRef.tick();
      })
    );
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }

  applyFilters(): void {
    this.filteredDefects = this.defects.filter(d => {
      const matchStatus   = this.filterStatus   === 'all' || d.status   === this.filterStatus;
      const matchTag      = this.filterTag       === 'all' || d.tags.includes(this.filterTag);
      const matchPriority = this.filterPriority  === 'all' || d.priority === this.filterPriority;
      const matchAssignee = this.filterAssignee  === 'all' || d.assigneeId === this.filterAssignee;
      const q = this.searchQuery.toLowerCase();
      const matchSearch = !q || d.title.toLowerCase().includes(q) || d.description.toLowerCase().includes(q);
      return matchStatus && matchTag && matchPriority && matchAssignee && matchSearch;
    });
  }

  openCreate(): void { this.detailItem = null; this.editingDefect = null; this.showForm = true; }
  openEdit(defect: Defect): void { this.detailItem = null; this.editingDefect = { ...defect }; this.showForm = true; }
  openDetail(defect: Defect): void { this.detailItem = { type: 'defect', data: defect }; }
  onDetailEdit(item: DetailItem): void { this.detailItem = null; if (item.type === 'defect') this.openEdit(item.data); }
  closeForm(): void { this.showForm = false; this.editingDefect = null; }

  async deleteDefect(id: string): Promise<void> {
    if (confirm('Delete this defect?')) await this.defectService.delete(id);
  }

  async cycleStatus(defect: Defect): Promise<void> {
    const order: DefectStatus[] = ['open', 'in-progress', 'on-hold', 'resolved', 'closed'];
    const next = order[(order.indexOf(defect.status) + 1) % order.length];
    await this.defectService.updateStatus(defect.id, next);
  }

  getStatusClass(s: string): string { return 'badge badge--' + s; }
  getSeverityClass(s: string): string { return 'badge badge--severity-' + s; }
  getPriorityClass(p: string): string { return 'badge badge--priority-' + p; }
  trackById(_: number, item: Defect): string { return item.id; }
  isOverdue(defect: Defect): boolean {
    return !!defect.dueDate && new Date(defect.dueDate) < new Date()
      && defect.status !== 'resolved' && defect.status !== 'closed' && defect.status !== 'on-hold';
  }
}
