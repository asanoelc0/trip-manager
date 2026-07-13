import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { EntryFormModule } from '../entry-form/entry-form.module';
import { NextPlanCardComponent } from './next-plan-card/next-plan-card.component';
import { TimelineGraphComponent } from './timeline-graph/timeline-graph.component';
import { TimelinePageRoutingModule } from './timeline-routing.module';
import { TimelinePage } from './timeline.page';
import { TripSwitcherModule } from '../../trip-switcher/trip-switcher.module';
import { TimezoneSwitcherModule } from '../timezone-switcher/timezone-switcher.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    EntryFormModule,
    TripSwitcherModule,
    TimezoneSwitcherModule,
    TimelinePageRoutingModule,
  ],
  declarations: [TimelinePage, TimelineGraphComponent, NextPlanCardComponent],
})
export class TimelinePageModule {}
