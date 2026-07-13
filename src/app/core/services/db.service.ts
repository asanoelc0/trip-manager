import { Injectable } from '@angular/core';
import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { AttachmentFile } from '../models/attachment.model';
import { PlanEntry } from '../models/plan-entry.model';
import { Trip } from '../models/trip.model';
import { TripTimezone } from '../models/timezone.model';

interface TripManagerDB extends DBSchema {
  trips: { key: string; value: Trip };
  entries: { key: string; value: PlanEntry; indexes: { tripId: string } };
  attachments: { key: string; value: AttachmentFile; indexes: { tripId: string } };
  timezones: { key: string; value: TripTimezone; indexes: { tripId: string } };
}

const DB_NAME = 'trip-manager';
const DB_VERSION = 3;

/**
 * IndexedDBラッパー(idbパッケージ)。旅行・予定・添付ファイルの3ストアを保持する。
 * 単一旅行スケールを前提に、一覧取得はtripIdの単純indexのみで十分としている。
 */
@Injectable({ providedIn: 'root' })
export class DbService {
  private dbPromise: Promise<IDBPDatabase<TripManagerDB>>;

  constructor() {
    this.dbPromise = openDB<TripManagerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('trips')) {
          db.createObjectStore('trips', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('entries')) {
          const store = db.createObjectStore('entries', { keyPath: 'id' });
          store.createIndex('tripId', 'tripId');
        }
        if (!db.objectStoreNames.contains('attachments')) {
          const store = db.createObjectStore('attachments', { keyPath: 'id' });
          store.createIndex('tripId', 'tripId');
        }
        if (!db.objectStoreNames.contains('timezones')) {
          const store = db.createObjectStore('timezones', { keyPath: 'id' });
          store.createIndex('tripId', 'tripId');
        }
      },
      blocked() {
        console.warn('IndexedDBのアップグレードが他のタブによりブロックされています');
      },
      blocking: () => {
        // 他タブが新しいバージョンでDBを開こうとしている: 自分の接続を閉じてブロックを解除する
        this.dbPromise.then((db) => db.close());
      },
      terminated() {
        console.warn('IndexedDB接続が予期せず終了しました');
      },
    });
  }

  async ready(): Promise<IDBPDatabase<TripManagerDB>> {
    return this.dbPromise;
  }

  async getAllTrips(): Promise<Trip[]> {
    const db = await this.ready();
    return db.getAll('trips');
  }

  async putTrip(trip: Trip): Promise<void> {
    const db = await this.ready();
    await db.put('trips', trip);
  }

  /** 旅行の削除に伴い、紐づく予定・添付ファイル・タイムゾーンも1トランザクションでカスケード削除する。 */
  async deleteTrip(tripId: string): Promise<void> {
    const db = await this.ready();
    const tx = db.transaction(['trips', 'entries', 'attachments', 'timezones'], 'readwrite');
    await tx.objectStore('trips').delete(tripId);

    const entryStore = tx.objectStore('entries');
    const entryKeys = await entryStore.index('tripId').getAllKeys(tripId);
    await Promise.all(entryKeys.map((key) => entryStore.delete(key)));

    const attachmentStore = tx.objectStore('attachments');
    const attachmentKeys = await attachmentStore.index('tripId').getAllKeys(tripId);
    await Promise.all(attachmentKeys.map((key) => attachmentStore.delete(key)));

    const timezoneStore = tx.objectStore('timezones');
    const timezoneKeys = await timezoneStore.index('tripId').getAllKeys(tripId);
    await Promise.all(timezoneKeys.map((key) => timezoneStore.delete(key)));

    await tx.done;
  }

  async getEntriesByTrip(tripId: string): Promise<PlanEntry[]> {
    const db = await this.ready();
    return db.getAllFromIndex('entries', 'tripId', tripId);
  }

  async putEntry(entry: PlanEntry): Promise<void> {
    const db = await this.ready();
    await db.put('entries', entry);
  }

  async deleteEntry(entryId: string): Promise<void> {
    const db = await this.ready();
    await db.delete('entries', entryId);
  }

  async getAttachment(fileId: string): Promise<AttachmentFile | undefined> {
    const db = await this.ready();
    return db.get('attachments', fileId);
  }

  async putAttachment(file: AttachmentFile): Promise<void> {
    const db = await this.ready();
    try {
      await db.put('attachments', file);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        throw new Error('保存容量の上限に達しました。添付ファイルを削除してから再度お試しください。');
      }
      throw err;
    }
  }

  async deleteAttachment(fileId: string): Promise<void> {
    const db = await this.ready();
    await db.delete('attachments', fileId);
  }

  async getTimezonesByTrip(tripId: string): Promise<TripTimezone[]> {
    const db = await this.ready();
    return db.getAllFromIndex('timezones', 'tripId', tripId);
  }

  async putTimezone(timezone: TripTimezone): Promise<void> {
    const db = await this.ready();
    await db.put('timezones', timezone);
  }

  async deleteTimezone(id: string): Promise<void> {
    const db = await this.ready();
    await db.delete('timezones', id);
  }
}
