import { Component } from '@angular/core';
import { AlertController, ModalController } from '@ionic/angular';
import { eachDayOfInterval, format, parseISO } from 'date-fns';
import { EntryFormModalComponent } from '../entry-form/entry-form-modal.component';
import { PlanEntry } from '../../core/models/plan-entry.model';
import { TripStoreService } from '../../core/services/trip-store.service';
import { nowInOffset } from '../../core/utils/timezone.util';

const WINDOW_SIZE = 3;

@Component({
  selector: 'app-timeline',
  templateUrl: 'timeline.page.html',
  styleUrls: ['timeline.page.scss'],
  standalone: false,
})
export class TimelinePage {
  segment: 'timeline' | 'input' = 'timeline';

  fullDisplay = false;
  windowStart = 0;

  newEntryDefaultDate?: string;
  newEntryDefaultStartTime?: string;

  private previousWindowStart = 0;

  constructor(
    readonly tripStore: TripStoreService,
    private modalCtrl: ModalController,
    private alertCtrl: AlertController,
  ) {
    // "今日"はgetterなので通常のAngular変更検知のたびに再評価される。zone.jsはaddEventListener
    // 経由のコールバックでも変更検知を走らせるため、バックグラウンドタブが復帰した際の
    // 日付またぎも(高頻度タイマーを使わずに)反映される。
    document.addEventListener('visibilitychange', () => {});
  }

  /** Ionicのタブはページを破棄せず保持するため、他タブから戻るたびに「タイムライン」セグメントへ戻す。 */
  ionViewWillEnter(): void {
    this.segment = 'timeline';
  }

  get tripId(): string | null {
    return this.tripStore.activeTripId();
  }

  /** 表示タイムゾーンで変換された予定一覧。 */
  get entries(): PlanEntry[] {
    return this.tripStore.displayEntries();
  }

  get sortedEntries(): PlanEntry[] {
    return [...this.entries].sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  }

  /** 表示タイムゾーン基準の「今日」の日付。タイムゾーン未設定なら端末ローカル時刻。 */
  get todayDate(): string {
    return this.now().date;
  }

  /** 現在時刻(表示タイムゾーン基準)以降で最も近い予定。次の予定カードに表示する。 */
  get nextEntry(): PlanEntry | null {
    const now = this.now();
    const nowKey = `${now.date}T${now.time}`;
    return this.sortedEntries.find((e) => `${e.date}T${e.startTime}` >= nowKey) ?? null;
  }

  get allDays(): string[] {
    const trip = this.tripStore.activeTrip();
    const entryDates = this.entries.map((e) => e.date);
    if (!trip || !trip.startDate || !trip.endDate) {
      return [...new Set(entryDates)].sort();
    }
    const start = parseISO(trip.startDate);
    const end = parseISO(trip.endDate);
    const rangeDays = eachDayOfInterval({ start, end }).map((d) => format(d, 'yyyy-MM-dd'));
    return [...new Set([...rangeDays, ...entryDates])].sort();
  }

  get displayedDays(): string[] {
    return this.fullDisplay ? this.allDays : this.allDays.slice(this.windowStart, this.windowStart + WINDOW_SIZE);
  }

  /** Steps the 3-day window by `delta` days; no-op while all days are shown. */
  onDaysStep(delta: number): void {
    if (this.fullDisplay) return;
    const maxStart = Math.max(0, this.allDays.length - WINDOW_SIZE);
    this.windowStart = Math.min(Math.max(this.windowStart + delta, 0), maxStart);
  }

  expandToFullDisplay(): void {
    this.previousWindowStart = this.windowStart;
    this.fullDisplay = true;
  }

  collapseToWindowed(): void {
    this.fullDisplay = false;
    this.windowStart = this.previousWindowStart;
  }

  async presentTimelineInfo(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'タイムラインの使い方',
      message:
        '・日付欄(左端)を上下にスワイプ、またはマウスホイールで日付を移動できます\n' +
        '・グラフ下部のボタンをタップすると、全日程を表示します\n' +
        '・全日程表示中は、最終日の下のボタンをタップすると3日表示に戻ります\n' +
        '・グラフをドラッグすると横にスクロールできます\n' +
        '・空いている時間帯をダブルタップすると、その日時で予定を入力できます\n' +
        '・グラフ下の「予定を追加」ボタンからも新規に予定を追加できます',
      cssClass: 'timeline-info-alert',
      buttons: ['閉じる'],
    });
    await alert.present();
  }

  /** グラフ下の「予定を追加」ボタン: 今日の日付を初期値として新規追加フォームを開く。 */
  addNewEntry(): void {
    this.newEntryDefaultDate = undefined;
    this.newEntryDefaultStartTime = undefined;
    this.segment = 'input';
  }

  /** タイムライン上の予定ブロックをタップ: 編集モーダルを開く(表示変換前の生データを渡す)。 */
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

  /** タイムラインの空きスロットをダブルタップ: 「入力」セグメントに切り替え、日時を事前入力する(15分単位)。 */
  onSlotClick(event: { date: string; minutes: number }): void {
    this.newEntryDefaultDate = event.date;
    const h = Math.floor(event.minutes / 60);
    const m = event.minutes % 60 - (event.minutes % 60) % 15;
    this.newEntryDefaultStartTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    this.segment = 'input';
  }

  async onEntrySaved(entry: PlanEntry): Promise<void> {
    await this.tripStore.upsertEntry(entry);
    this.newEntryDefaultDate = undefined;
    this.newEntryDefaultStartTime = undefined;
    this.segment = 'timeline';
  }

  onEntryCancelled(): void {
    this.newEntryDefaultDate = undefined;
    this.newEntryDefaultStartTime = undefined;
    this.segment = 'timeline';
  }

  private now(): { date: string; time: string } {
    const tz = this.tripStore.timezones().find((t) => t.id === this.tripStore.displayTimezoneId());
    if (!tz) {
      const now = new Date();
      return { date: format(now, 'yyyy-MM-dd'), time: format(now, 'HH:mm') };
    }
    return nowInOffset(tz.offsetMinutes);
  }
}
