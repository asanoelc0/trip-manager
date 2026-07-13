import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { EntryFormModule } from '../entry-form/entry-form.module';
import { TripSwitcherModule } from '../../trip-switcher/trip-switcher.module';
import { TimezoneSwitcherModule } from '../timezone-switcher/timezone-switcher.module';
import { CostSummaryComponent } from './cost-summary/cost-summary.component';
import { DetailsPageRoutingModule } from './details-routing.module';
import { DetailsPage } from './details.page';
import { EntryTableComponent } from './entry-table/entry-table.component';
import { TypeFilterPopoverComponent } from './type-filter-popover/type-filter-popover.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    EntryFormModule,
    TripSwitcherModule,
    TimezoneSwitcherModule,
    DetailsPageRoutingModule,
  ],
  declarations: [DetailsPage, EntryTableComponent, CostSummaryComponent, TypeFilterPopoverComponent],
})
export class DetailsPageModule {}
