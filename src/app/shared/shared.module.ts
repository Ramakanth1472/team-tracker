import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { HeaderComponent } from './header/header.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { StatsCardComponent } from './stats-card/stats-card.component';
import { DetailPanelComponent } from './detail-panel/detail-panel.component';
import { TaskFormComponent } from '../tasks/task-form/task-form.component';
import { DefectFormComponent } from '../defects/defect-form/defect-form.component';

@NgModule({
  declarations: [
    HeaderComponent,
    SidebarComponent,
    StatsCardComponent,
    DetailPanelComponent,
    TaskFormComponent,
    DefectFormComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
  ],
  exports: [
    HeaderComponent,
    SidebarComponent,
    StatsCardComponent,
    DetailPanelComponent,
    TaskFormComponent,
    DefectFormComponent,
  ],
})
export class SharedModule {}
