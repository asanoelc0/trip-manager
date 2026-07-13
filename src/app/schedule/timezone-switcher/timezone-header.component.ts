import { Component } from '@angular/core';
import { PopoverController } from '@ionic/angular';
import { formatOffset } from '../../core/utils/timezone.util';
import { TripStoreService } from '../../core/services/trip-store.service';
import { TimezoneListPopoverComponent } from './timezone-list-popover.component';

/** 各ページのヘッダーに置く、現在の表示タイムゾーン+切替ボタン。日程・詳細で共有する。 */
@Component({
  selector: 'app-timezone-header',
  templateUrl: './timezone-header.component.html',
  styleUrls: ['./timezone-header.component.scss'],
  standalone: false,
})
export class TimezoneHeaderComponent {
  constructor(
    readonly tripStore: TripStoreService,
    private popoverCtrl: PopoverController,
  ) {}

  get displayLabel(): string {
    const tz = this.tripStore.timezones().find((t) => t.id === this.tripStore.displayTimezoneId());
    if (!tz) return 'タイムゾーン未設定';
    return `${tz.name} ${formatOffset(tz.offsetMinutes)}`;
  }

  async openSwitcher(event: Event): Promise<void> {
    const popover = await this.popoverCtrl.create({
      component: TimezoneListPopoverComponent,
      event,
      showBackdrop: true,
    });
    await popover.present();
  }
}
