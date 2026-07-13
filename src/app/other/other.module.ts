import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { TripSwitcherModule } from '../trip-switcher/trip-switcher.module';
import { OtherPageRoutingModule } from './other-routing.module';
import { OtherPage } from './other.page';
import { TimezoneEditModalComponent } from './timezone-edit-modal/timezone-edit-modal.component';

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, IonicModule, TripSwitcherModule, OtherPageRoutingModule],
  declarations: [OtherPage, TimezoneEditModalComponent],
})
export class OtherPageModule {}
