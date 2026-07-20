import { Component, OnInit, OnDestroy, ChangeDetectorRef, ApplicationRef } from '@angular/core';
import { Subscription, combineLatest } from 'rxjs';
import { TaskService } from '../services/task.service';
import { DefectService } from '../services/defect.service';
import { TeamService } from '../services/team.service';
import { Task } from '../models/task.model';
import { Defect } from '../models/defect.model';
import { TeamMember } from '../models/team-member.model';
import { DetailItem } from '../shared/detail-panel/detail-panel.component';

interface MemberSummary {
  member: TeamMember;
  taskCount: number;
  defectCount: number;
  doneCount: number;
}

interface DayMemberRow {
  member: TeamMember;
  tasks: Task[];
  defects: Defect[];
}

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  taskStats = { total: 0, todo: 0, inProgress: 0, onHold: 0, done: 0, highPriority: 0 };
  defectStats = { total: 0, open: 0, inProgress: 0, onHold: 0, resolved: 0, closed: 0, critical: 0 };

  recentTasks: Task[] = [];
  recentDefects: Defect[] = [];
  memberSummaries: MemberSummary[] = [];

  selectedDate: string = localStorage.getItem('dashboard_selected_date') ?? this.toDateString(new Date());
  dayMemberRows: DayMemberRow[] = [];
  dayTaskCount = 0;
  dayDefectCount = 0;

  // Detail panel
  detailItem: DetailItem | null = null;

  // Edit forms
  showTaskForm = false;
  showDefectForm = false;
  editingTask: Task | null = null;
  editingDefect: Defect | null = null;

  private allTasks: Task[] = [];
  private allDefects: Defect[] = [];
  private allMembers: TeamMember[] = [];
  private sub = new Subscription();

  constructor(
    private taskService: TaskService,
    private defectService: DefectService,
    private teamService: TeamService,
    private cdr: ChangeDetectorRef,
    private appRef: ApplicationRef,
  ) {}

  ngOnInit(): void {
    this.sub.add(
      combineLatest([
        this.taskService.getAll(),
        this.defectService.getAll(),
        this.teamService.getAll(),
      ]).subscribe(([tasks, defects, members]) => {
        this.allTasks = tasks;
        this.allDefects = defects;
        this.allMembers = members;

        // Compute stats directly from live data
        this.taskStats = {
          total: tasks.length,
          todo: tasks.filter(t => t.status === 'todo').length,
          inProgress: tasks.filter(t => t.status === 'in-progress').length,
          onHold: tasks.filter(t => t.status === 'on-hold').length,
          done: tasks.filter(t => t.status === 'done').length,
          highPriority: tasks.filter(t => t.priority === 'high').length,
        };
        this.defectStats = {
          total: defects.length,
          open: defects.filter(d => d.status === 'open').length,
          inProgress: defects.filter(d => d.status === 'in-progress').length,
          onHold: defects.filter(d => d.status === 'on-hold').length,
          resolved: defects.filter(d => d.status === 'resolved').length,
          closed: defects.filter(d => d.status === 'closed').length,
          critical: defects.filter(d => d.severity === 'critical').length,
        };

        this.recentTasks = [...tasks]
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .slice(0, 5);

        this.recentDefects = [...defects]
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .slice(0, 5);

        this.memberSummaries = members.map(member => ({
          member,
          taskCount: tasks.filter(t => t.assigneeId === member.id).length,
          defectCount: defects.filter(d => d.assigneeId === member.id).length,
          doneCount: tasks.filter(t => t.assigneeId === member.id && t.status === 'done').length,
        }));

        this.buildDayView();
        this.cdr.detectChanges();
        this.appRef.tick();
      })
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  onDateChange(): void {
    localStorage.setItem('dashboard_selected_date', this.selectedDate);
    this.buildDayView();
  }

  goToday(): void {
    this.selectedDate = this.toDateString(new Date());
    localStorage.setItem('dashboard_selected_date', this.selectedDate);
    this.buildDayView();
  }

  openTaskDetail(task: Task): void {
    this.detailItem = { type: 'task', data: task };
  }

  openDefectDetail(defect: Defect): void {
    this.detailItem = { type: 'defect', data: defect };
  }

  /** Called when the detail panel's Edit button is clicked */
  onDetailEdit(item: DetailItem): void {
    this.detailItem = null;
    if (item.type === 'task') {
      this.editingTask = { ...item.data };
      this.showTaskForm = true;
    } else {
      this.editingDefect = { ...item.data };
      this.showDefectForm = true;
    }
  }

  closeTaskForm(): void {
    this.showTaskForm = false;
    this.editingTask = null;
  }

  closeDefectForm(): void {
    this.showDefectForm = false;
    this.editingDefect = null;
  }

  private buildDayView(): void {
    const rows: DayMemberRow[] = [];
    let totalTasks = 0;
    let totalDefects = 0;

    for (const member of this.allMembers) {
      const tasks = this.allTasks.filter(t =>
        t.assigneeId === member.id &&
        t.scheduledDate &&
        this.toDateString(new Date(t.scheduledDate)) === this.selectedDate
      );
      const defects = this.allDefects.filter(d =>
        d.assigneeId === member.id &&
        d.scheduledDate &&
        this.toDateString(new Date(d.scheduledDate)) === this.selectedDate
      );
      if (tasks.length > 0 || defects.length > 0) {
        rows.push({ member, tasks, defects });
        totalTasks += tasks.length;
        totalDefects += defects.length;
      }
    }

    this.dayMemberRows = rows;
    this.dayTaskCount = totalTasks;
    this.dayDefectCount = totalDefects;
  }

  private toDateString(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  getStatusClass(status: string): string {
    return 'badge badge--' + status.replace(' ', '-');
  }

  getPriorityClass(priority: string): string {
    return 'badge badge--priority-' + priority;
  }

  getSeverityClass(severity: string): string {
    return 'badge badge--severity-' + severity;
  }

  trackById(_: number, item: { id: string } | { member: TeamMember }): string {
    if ('id' in item) return item.id;
    return (item as { member: TeamMember }).member.id;
  }

  trackByMemberId(_: number, summary: MemberSummary | DayMemberRow): string {
    return summary.member.id;
  }
}
