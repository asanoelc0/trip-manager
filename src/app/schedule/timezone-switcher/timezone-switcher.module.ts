import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { IonicModule } from '@ionic/angular';

import { TimezoneHeaderComponent } from './timezone-header.component';
import { TimezoneListPopoverComponent } from './timezone-list-popover.component';

@NgModule({
  imports: [CommonModule, IonicModule],
  declarations: [TimezoneHeaderComponent, TimezoneListPopoverComponent],
  exports: [TimezoneHeaderComponent],
})
export class TimezoneSwitcherModule {}
