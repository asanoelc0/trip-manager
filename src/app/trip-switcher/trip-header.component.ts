import { Component } from '@angular/core';
import { PopoverController } from '@ionic/angular';
import { TripStoreService } from '../core/services/trip-store.service';
import { TripListPopoverComponent } from './trip-list-popover.component';

/** 各ページのヘッダーに置く、現在の旅行名+切替ボタン。 */
@Component({
  selector: 'app-trip-header',
  templateUrl: './trip-header.component.html',
  styleUrls: ['./trip-header.component.scss'],
  standalone: false,
})
export class TripHeaderComponent {
  constructor(
    readonly tripStore: TripStoreService,
    private popoverCtrl: PopoverController,
  ) {}

  async openSwitcher(event: Event): Promise<void> {
    const popover = await this.popoverCtrl.create({
      component: TripListPopoverComponent,
      event,
      showBackdrop: true,
    });
    await popover.present();
  }
}
