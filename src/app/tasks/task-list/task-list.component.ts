import { Component, OnInit, OnDestroy, ChangeDetectorRef, ApplicationRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { TaskService } from '../../services/task.service';
import { TeamService } from '../../services/team.service';
import { Task, TaskStatus, TaskPriority } from '../../models';
import { TeamMember } from '../../models';
import { DetailItem } from '../../shared/detail-panel/detail-panel.component';

@Component({
  selector: 'app-task-list',
  standalone: false,
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.scss',
})
export class TaskListComponent implements OnInit, OnDestroy {
  tasks: Task[] = [];
  filteredTasks: Task[] = [];
  members: TeamMember[] = [];
  showForm = false;
  editingTask: Task | null = null;
  detailItem: DetailItem | null = null;

  filterStatus: TaskStatus | 'all' = 'all';
  filterPriority: TaskPriority | 'all' = 'all';
  filterAssignee = 'all';
  searchQuery = '';

  statuses: (TaskStatus | 'all')[] = ['all', 'todo', 'in-progress', 'on-hold', 'done'];
  priorities: (TaskPriority | 'all')[] = ['all', 'high', 'medium', 'low'];

  private sub = new Subscription();

  constructor(
    private taskService: TaskService,
    private teamService: TeamService,
    private cdr: ChangeDetectorRef,
    private appRef: ApplicationRef,
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.taskService.getAll().subscribe(tasks => {
        this.tasks = tasks;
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
    this.filteredTasks = this.tasks.filter(t => {
      const matchStatus   = this.filterStatus   === 'all' || t.status   === this.filterStatus;
      const matchPriority = this.filterPriority === 'all' || t.priority === this.filterPriority;
      const matchAssignee = this.filterAssignee === 'all' || t.assigneeId === this.filterAssignee;
      const q = this.searchQuery.toLowerCase();
      const matchSearch = !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
      return matchStatus && matchPriority && matchAssignee && matchSearch;
    });
  }

  openCreate(): void { this.detailItem = null; this.editingTask = null; this.showForm = true; }
  openEdit(task: Task): void { this.detailItem = null; this.editingTask = { ...task }; this.showForm = true; }
  openDetail(task: Task): void { this.detailItem = { type: 'task', data: task }; }
  onDetailEdit(item: DetailItem): void { this.detailItem = null; if (item.type === 'task') this.openEdit(item.data); }
  closeForm(): void { this.showForm = false; this.editingTask = null; }

  async deleteTask(id: string): Promise<void> {
    if (confirm('Delete this task?')) await this.taskService.delete(id);
  }

  async cycleStatus(task: Task): Promise<void> {
    const order: TaskStatus[] = ['todo', 'in-progress', 'on-hold', 'done'];
    const next = order[(order.indexOf(task.status) + 1) % order.length];
    await this.taskService.updateStatus(task.id, next);
  }

  getStatusClass(s: string): string { return 'badge badge--' + s; }
  getPriorityClass(p: string): string { return 'badge badge--priority-' + p; }
  trackById(_: number, item: Task): string { return item.id; }
  isOverdue(task: Task): boolean {
    return !!task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done' && task.status !== 'on-hold';
  }
}
