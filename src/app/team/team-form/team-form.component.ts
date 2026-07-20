import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { NgForm } from '@angular/forms';
import { TeamService } from '../../services/team.service';
import { TeamMember } from '../../models';

@Component({
  selector: 'app-team-form',
  standalone: false,
  templateUrl: './team-form.component.html',
  styleUrl: './team-form.component.scss',
})
export class TeamFormComponent implements OnInit {
  @Input() member: TeamMember | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  model = { name: '', email: '', role: '' };
  saving = false;

  get isEdit(): boolean { return !!this.member; }

  constructor(private teamService: TeamService) {}

  ngOnInit(): void {
    if (this.member) {
      this.model = { name: this.member.name, email: this.member.email, role: this.member.role };
    }
  }

  async submit(form: NgForm): Promise<void> {
    if (form.invalid || this.saving) return;
    this.saving = true;
    try {
      if (this.isEdit && this.member) {
        await this.teamService.update(this.member.id, { ...this.model });
      } else {
        await this.teamService.add({ ...this.model });
      }
      this.saved.emit();
    } finally {
      this.saving = false;
    }
  }
}
