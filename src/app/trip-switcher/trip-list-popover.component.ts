import { Component } from '@angular/core';
import { ModalController, PopoverController } from '@ionic/angular';
import { Trip } from '../core/models/trip.model';
import { TripStoreService } from '../core/services/trip-store.service';
import { TripEditModalComponent } from './trip-edit-modal.component';

/** ヘッダーの旅行切替ボタンから開くpopoverの中身: 旅行一覧+新規作成。 */
@Component({
  selector: 'app-trip-list-popover',
  templateUrl: './trip-list-popover.component.html',
  styleUrls: ['./trip-list-popover.component.scss'],
  standalone: false,
})
export class TripListPopoverComponent {
  constructor(
    readonly tripStore: TripStoreService,
    private popoverCtrl: PopoverController,
    private modalCtrl: ModalController,
  ) {}

  async selectTrip(trip: Trip): Promise<void> {
    await this.tripStore.setActiveTrip(trip.id);
    await this.popoverCtrl.dismiss();
  }

  async editTrip(trip: Trip, event: Event): Promise<void> {
    event.stopPropagation();
    await this.popoverCtrl.dismiss();
    const modal = await this.modalCtrl.create({ component: TripEditModalComponent, componentProps: { trip } });
    await modal.present();
  }

  async addTrip(): Promise<void> {
    await this.popoverCtrl.dismiss();
    const modal = await this.modalCtrl.create({ component: TripEditModalComponent, componentProps: { trip: null } });
    await modal.present();
  }
}
