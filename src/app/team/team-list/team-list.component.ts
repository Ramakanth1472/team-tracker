import { Component, OnInit, OnDestroy, ChangeDetectorRef, ApplicationRef } from '@angular/core';
import { Subscription, combineLatest } from 'rxjs';
import { TeamService } from '../../services/team.service';
import { TaskService } from '../../services/task.service';
import { DefectService } from '../../services/defect.service';
import { TeamMember } from '../../models';

interface MemberCard {
  member: TeamMember;
  taskCount: number;
  openDefects: number;
  doneTasks: number;
}

@Component({
  selector: 'app-team-list',
  standalone: false,
  templateUrl: './team-list.component.html',
  styleUrl: './team-list.component.scss',
})
export class TeamListComponent implements OnInit, OnDestroy {
  memberCards: MemberCard[] = [];
  filteredCards: MemberCard[] = [];
  searchQuery = '';
  showForm = false;
  editingMember: TeamMember | null = null;

  private sub = new Subscription();

  constructor(
    private teamService: TeamService,
    private taskService: TaskService,
    private defectService: DefectService,
    private cdr: ChangeDetectorRef,
    private appRef: ApplicationRef,
  ) {}

  ngOnInit(): void {
    this.sub.add(
      combineLatest([
        this.teamService.getAll(),
        this.taskService.getAll(),
        this.defectService.getAll(),
      ]).subscribe(([members, tasks, defects]) => {
        this.memberCards = members.map(member => ({
          member,
          taskCount:   tasks.filter(t => t.assigneeId === member.id).length,
          openDefects: defects.filter(d => d.assigneeId === member.id && d.status === 'open').length,
          doneTasks:   tasks.filter(t => t.assigneeId === member.id && t.status === 'done').length,
        }));
        this.applyFilter();
        this.cdr.detectChanges();
        this.appRef.tick();
      })
    );
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }

  applyFilter(): void {
    const q = this.searchQuery.toLowerCase();
    this.filteredCards = !q ? [...this.memberCards]
      : this.memberCards.filter(c =>
          c.member.name.toLowerCase().includes(q) ||
          c.member.role.toLowerCase().includes(q) ||
          c.member.email.toLowerCase().includes(q));
  }

  openCreate(): void { this.editingMember = null; this.showForm = true; }
  openEdit(member: TeamMember): void { this.editingMember = { ...member }; this.showForm = true; }
  closeForm(): void { this.showForm = false; this.editingMember = null; }

  async deleteMember(id: string): Promise<void> {
    if (confirm('Remove this team member?')) await this.teamService.delete(id);
  }

  completionRate(card: MemberCard): number {
    if (!card.taskCount) return 0;
    return Math.round((card.doneTasks / card.taskCount) * 100);
  }

  trackById(_: number, card: MemberCard): string { return card.member.id; }
}
