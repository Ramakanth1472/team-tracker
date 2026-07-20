import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { SharedModule } from '../shared/shared.module';
import { DefectListComponent } from './defect-list/defect-list.component';

const routes: Routes = [{ path: '', component: DefectListComponent }];

@NgModule({
  declarations: [DefectListComponent],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild(routes),
    SharedModule,
  ],
})
export class DefectsModule {}
