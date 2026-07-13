import { Component } from '@angular/core';
import { PopoverController } from '@ionic/angular';
import { TripTimezone } from '../../core/models/timezone.model';
import { formatOffset } from '../../core/utils/timezone.util';
import { TripStoreService } from '../../core/services/trip-store.service';

/** ヘッダーのタイムゾーン切替ボタンから開くpopover: 旅行に登録済みのタイムゾーンから表示用を選ぶ。 */
@Component({
  selector: 'app-timezone-list-popover',
  templateUrl: './timezone-list-popover.component.html',
  styleUrls: ['./timezone-list-popover.component.scss'],
  standalone: false,
})
export class TimezoneListPopoverComponent {
  constructor(
    readonly tripStore: TripStoreService,
    private popoverCtrl: PopoverController,
  ) {}

  formatOffset(offsetMinutes: number): string {
    return formatOffset(offsetMinutes);
  }

  async selectTimezone(timezone: TripTimezone): Promise<void> {
    await this.tripStore.setDisplayTimezone(timezone.id);
    await this.popoverCtrl.dismiss();
  }
}
