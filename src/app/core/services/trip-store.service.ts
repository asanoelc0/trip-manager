import { Injectable, computed, signal } from '@angular/core';
import { PlanEntry } from '../models/plan-entry.model';
import { buildSampleTrip } from '../models/sample-trip.data';
import { Trip } from '../models/trip.model';
import { TripTimezone } from '../models/timezone.model';
import { convertWallClock } from '../utils/timezone.util';
import { DbService } from './db.service';
import { generateId } from './id.util';

const ACTIVE_TRIP_KEY = 'trip-manager.activeTripId';

export interface TripInput {
  name: string;
  startDate: string;
  endDate: string;
  homeCurrency: string;
}

/** 旅行・予定データのシングルソース。DB更新→signal更新の順で行い、UIはsignal経由で購読する。 */
@Injectable({ providedIn: 'root' })
export class TripStoreService {
  private readonly _trips = signal<Trip[]>([]);
  private readonly _activeTripId = signal<string | null>(null);
  private readonly _entries = signal<PlanEntry[]>([]);
  private readonly _timezones = signal<TripTimezone[]>([]);
  private readonly _ready = signal(false);

  readonly trips = this._trips.asReadonly();
  readonly activeTripId = this._activeTripId.asReadonly();
  readonly entries = this._entries.asReadonly();
  readonly timezones = this._timezones.asReadonly();
  readonly ready = this._ready.asReadonly();

  readonly activeTrip = computed<Trip | null>(
    () => this._trips().find((t) => t.id === this._activeTripId()) ?? null,
  );

  /** 現在アプリ全体の表示に使っているタイムゾーン。旅行にタイムゾーンが1件も無ければnull。 */
  readonly displayTimezoneId = computed<string | null>(() => this.activeTrip()?.displayTimezoneId ?? null);

  /**
   * 表示タイムゾーンで変換したエントリ一覧。各エントリのtimezoneId(未設定なら表示タイムゾーンと
   * 同一とみなす)と表示タイムゾーンのオフセット差分で date/startTime/endTime を変換する。
   * 旅行にタイムゾーンが1件も無い(表示タイムゾーン未設定)場合はentries()をそのまま返す
   * — タイムゾーン機能追加前と完全に同じ挙動になる後方互換パス。
   */
  readonly displayEntries = computed<PlanEntry[]>(() => {
    const entries = this._entries();
    const tzList = this._timezones();
    const displayTz = tzList.find((t) => t.id === this.displayTimezoneId());
    if (!displayTz) return entries;
    return entries.map((entry) => {
      const sourceTz = entry.timezoneId ? tzList.find((t) => t.id === entry.timezoneId) : undefined;
      const sourceOffset = sourceTz ? sourceTz.offsetMinutes : displayTz.offsetMinutes;
      const delta = displayTz.offsetMinutes - sourceOffset;
      if (delta === 0) return entry;
      const start = convertWallClock(entry.date, entry.startTime, delta);
      const end = convertWallClock(entry.date, entry.endTime, delta);
      return { ...entry, date: start.date, startTime: start.time, endTime: end.time };
    });
  });

  constructor(private db: DbService) {}

  async init(): Promise<void> {
    let trips = await this.db.getAllTrips();
    if (trips.length === 0) {
      trips = [await this.seedSampleTrip()];
    }
    trips.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    this._trips.set(trips);

    let activeId = localStorage.getItem(ACTIVE_TRIP_KEY);
    if (!activeId || !trips.some((t) => t.id === activeId)) {
      activeId = trips[0]?.id ?? null;
    }
    if (activeId) {
      await this.setActiveTrip(activeId);
    } else {
      this._ready.set(true);
    }
  }

  /** 初回起動(旅行が1件も無い)時にサンプル旅行を1件投入する。 */
  private async seedSampleTrip(): Promise<Trip> {
    const seed = buildSampleTrip();
    const now = new Date().toISOString();
    const trip: Trip = {
      id: generateId(),
      name: seed.name,
      startDate: seed.startDate,
      endDate: seed.endDate,
      homeCurrency: seed.homeCurrency,
      createdAt: now,
      updatedAt: now,
    };
    await this.db.putTrip(trip);
    for (const e of seed.entries) {
      const entry: PlanEntry = {
        id: generateId(),
        tripId: trip.id,
        type: e.type,
        typeLabel: e.typeLabel,
        title: e.title,
        date: e.date,
        startTime: e.startTime,
        endTime: e.endTime,
        amount: e.amount,
        currency: e.currency,
        references: [],
        notes: (e.notes ?? []).map((n) => ({ id: generateId(), title: n.title, body: n.body })),
        createdAt: now,
        updatedAt: now,
      };
      await this.db.putEntry(entry);
    }
    return trip;
  }

  async setActiveTrip(tripId: string): Promise<void> {
    this._activeTripId.set(tripId);
    localStorage.setItem(ACTIVE_TRIP_KEY, tripId);
    const [entries, timezones] = await Promise.all([
      this.db.getEntriesByTrip(tripId),
      this.db.getTimezonesByTrip(tripId),
    ]);
    this._entries.set(entries);
    this._timezones.set(timezones);
    this._ready.set(true);
  }

  async createTrip(input: TripInput): Promise<Trip> {
    const now = new Date().toISOString();
    const trip: Trip = { id: generateId(), createdAt: now, updatedAt: now, ...input };
    await this.db.putTrip(trip);
    this._trips.set([...this._trips(), trip]);
    await this.setActiveTrip(trip.id);
    return trip;
  }

  async updateTrip(tripId: string, patch: Partial<Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
    const trip = this._trips().find((t) => t.id === tripId);
    if (!trip) return;
    const updated: Trip = { ...trip, ...patch, updatedAt: new Date().toISOString() };
    await this.db.putTrip(updated);
    this._trips.set(this._trips().map((t) => (t.id === tripId ? updated : t)));
  }

  async deleteTrip(tripId: string): Promise<void> {
    await this.db.deleteTrip(tripId);
    const remaining = this._trips().filter((t) => t.id !== tripId);
    this._trips.set(remaining);
    if (this._activeTripId() === tripId) {
      const next = remaining[0]?.id ?? null;
      if (next) {
        await this.setActiveTrip(next);
      } else {
        this._activeTripId.set(null);
        this._entries.set([]);
        this._timezones.set([]);
        localStorage.removeItem(ACTIVE_TRIP_KEY);
      }
    }
  }

  async upsertEntry(entry: PlanEntry): Promise<void> {
    await this.db.putEntry(entry);
    const entries = this._entries().filter((e) => e.id !== entry.id);
    entries.push(entry);
    this._entries.set(entries);
  }

  async removeEntry(entryId: string): Promise<void> {
    await this.db.deleteEntry(entryId);
    this._entries.set(this._entries().filter((e) => e.id !== entryId));
  }

  setDisplayTimezone(id: string | null): Promise<void> {
    const tripId = this._activeTripId();
    if (!tripId) return Promise.resolve();
    return this.updateTrip(tripId, { displayTimezoneId: id ?? undefined });
  }

  /** 旅行に登録された最初のタイムゾーンは、明示操作を減らすため自動的に表示タイムゾーンにもする。 */
  async createTimezone(input: { name: string; offsetMinutes: number }): Promise<TripTimezone> {
    const tripId = this._activeTripId();
    if (!tripId) throw new Error('旅行が選択されていません');
    const now = new Date().toISOString();
    const timezone: TripTimezone = { id: generateId(), tripId, ...input, createdAt: now, updatedAt: now };
    await this.db.putTimezone(timezone);
    this._timezones.set([...this._timezones(), timezone]);
    if (this._timezones().length === 1) {
      await this.setDisplayTimezone(timezone.id);
    }
    return timezone;
  }

  async updateTimezone(id: string, patch: { name: string; offsetMinutes: number }): Promise<void> {
    const timezone = this._timezones().find((t) => t.id === id);
    if (!timezone) return;
    const updated: TripTimezone = { ...timezone, ...patch, updatedAt: new Date().toISOString() };
    await this.db.putTimezone(updated);
    this._timezones.set(this._timezones().map((t) => (t.id === id ? updated : t)));
  }

  async deleteTimezone(id: string): Promise<void> {
    await this.db.deleteTimezone(id);
    this._timezones.set(this._timezones().filter((t) => t.id !== id));
    if (this.displayTimezoneId() === id) {
      await this.setDisplayTimezone(this._timezones()[0]?.id ?? null);
    }
  }
}
