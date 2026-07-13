import { Component } from '@angular/core';
import { AlertController, ModalController } from '@ionic/angular';
import { TripTimezone } from '../core/models/timezone.model';
import { TripStoreService } from '../core/services/trip-store.service';
import { formatOffset } from '../core/utils/timezone.util';
import { TimezoneEditModalComponent } from './timezone-edit-modal/timezone-edit-modal.component';

@Component({
  selector: 'app-other',
  templateUrl: 'other.page.html',
  styleUrls: ['other.page.scss'],
  standalone: false,
})
export class OtherPage {
  constructor(
    readonly tripStore: TripStoreService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
  ) {}

  formatOffset(offsetMinutes: number): string {
    return formatOffset(offsetMinutes);
  }

  async addTimezone(): Promise<void> {
    const modal = await this.modalCtrl.create({ component: TimezoneEditModalComponent, componentProps: { timezone: null } });
    await modal.present();
  }

  async editTimezone(tz: TripTimezone, event: Event): Promise<void> {
    event.stopPropagation();
    const modal = await this.modalCtrl.create({ component: TimezoneEditModalComponent, componentProps: { timezone: tz } });
    await modal.present();
  }

  async selectAsDisplay(tz: TripTimezone): Promise<void> {
    await this.tripStore.setDisplayTimezone(tz.id);
  }

  async deleteTimezone(tz: TripTimezone, event: Event): Promise<void> {
    event.stopPropagation();
    const alert = await this.alertCtrl.create({
      header: 'タイムゾーンを削除',
      message: `「${tz.name}」を削除しますか？このタイムゾーンを使っている予定は、以後は表示タイムゾーンとの差分なしとして扱われます。`,
      buttons: [
        { text: 'キャンセル', role: 'cancel' },
        { text: '削除', role: 'destructive', handler: () => this.tripStore.deleteTimezone(tz.id) },
      ],
    });
    await alert.present();
  }
}
