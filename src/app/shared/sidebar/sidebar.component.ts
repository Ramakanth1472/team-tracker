import { Component, Input } from '@angular/core';

export interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  @Input() collapsed = false;

  navItems: NavItem[] = [
    { label: 'Dashboard', icon: '📊', route: '/dashboard' },
    { label: 'Tasks', icon: '✅', route: '/tasks' },
    { label: 'Defects', icon: '🐛', route: '/defects' },
    { label: 'Team', icon: '👥', route: '/team' },
  ];
}
