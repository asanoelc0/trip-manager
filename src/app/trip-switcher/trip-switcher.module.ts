import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { TripEditModalComponent } from './trip-edit-modal.component';
import { TripHeaderComponent } from './trip-header.component';
import { TripListPopoverComponent } from './trip-list-popover.component';

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, IonicModule],
  declarations: [TripHeaderComponent, TripListPopoverComponent, TripEditModalComponent],
  exports: [TripHeaderComponent],
})
export class TripSwitcherModule {}
