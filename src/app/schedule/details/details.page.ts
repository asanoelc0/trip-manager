import { Component } from '@angular/core';
import { ModalController, PopoverController } from '@ionic/angular';
import { EntryFormModalComponent } from '../entry-form/entry-form-modal.component';
import { EntryType, PlanEntry } from '../../core/models/plan-entry.model';
import { TripStoreService } from '../../core/services/trip-store.service';
import { ENTRY_TYPE_LABELS, ENTRY_TYPE_ORDER } from '../../core/utils/entry-type.const';
import { TypeFilterPopoverComponent } from './type-filter-popover/type-filter-popover.component';

type FilterMode = 'all' | 'date' | 'type';

@Component({
  selector: 'app-details',
  templateUrl: 'details.page.html',
  styleUrls: ['details.page.scss'],
  standalone: false,
})
export class DetailsPage {
  segment: 'table' | 'cost' = 'table';
  filterMode: FilterMode = 'all';
  filterDate = '';
  filterType: EntryType = 'hotel';

  readonly entryTypeOrder = ENTRY_TYPE_ORDER;
  readonly entryTypeLabels = ENTRY_TYPE_LABELS;

  constructor(
    readonly tripStore: TripStoreService,
    private modalCtrl: ModalController,
    private popoverCtrl: PopoverController,
  ) {}

  async openTypeFilter(event: Event): Promise<void> {
    const popover = await this.popoverCtrl.create({
      component: TypeFilterPopoverComponent,
      componentProps: { selected: this.filterType },
      event,
    });
    await popover.present();
    const { data } = await popover.onDidDismiss<EntryType>();
    if (data) this.filterType = data;
  }

  get tripId(): string | null {
    return this.tripStore.activeTripId();
  }

  /** 表示タイムゾーンで変換された予定一覧。 */
  get entries(): PlanEntry[] {
    return [...this.tripStore.displayEntries()].sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`),
    );
  }

  get availableDates(): string[] {
    return [...new Set(this.entries.map((e) => e.date))].sort();
  }

  get filteredEntries(): PlanEntry[] {
    if (this.filterMode === 'date' && this.filterDate) {
      return this.entries.filter((e) => e.date === this.filterDate);
    }
    if (this.filterMode === 'type') {
      return this.entries.filter((e) => e.type === this.filterType);
    }
    return this.entries;
  }

  /** 表の行をタップ: 編集モーダルを開く(表示変換前の生データを渡す)。 */
  async openEntry(entry: PlanEntry): Promise<void> {
    const raw = this.tripStore.entries().find((e) => e.id === entry.id) ?? entry;
    const modal = await this.modalCtrl.create({
      component: EntryFormModalComponent,
      componentProps: { entry: raw, tripId: this.tripId },
    });
    await modal.present();
    const { data, role } = await modal.onWillDismiss<PlanEntry>();
    if (role === 'save' && data) await this.tripStore.upsertEntry(data);
    if (role === 'delete' && data) await this.tripStore.removeEntry(data.id);
  }
}
