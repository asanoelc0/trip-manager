import { EntryType } from './plan-entry.model';

export interface SampleEntrySeed {
  type: EntryType;
  typeLabel?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  amount?: number;
  currency?: string;
  notes?: { title: string; body: string }[];
}

export interface SampleTripSeed {
  name: string;
  startDate: string;
  endDate: string;
  homeCurrency: string;
  entries: SampleEntrySeed[];
}

/** 初回起動時のみ投入するサンプル旅行データ。 */
export function buildSampleTrip(): SampleTripSeed {
  return {
    name: '沖縄旅行',
    startDate: '2026-08-01',
    endDate: '2026-08-05',
    homeCurrency: 'JPY',
    entries: [
      {
        type: 'transport',
        title: '羽田空港 → 那覇空港',
        date: '2026-08-01',
        startTime: '08:00',
        endTime: '10:20',
        amount: 32000,
        currency: 'JPY',
      },
      {
        type: 'hotel',
        title: 'オーシャンビューホテル チェックイン',
        date: '2026-08-01',
        startTime: '15:00',
        endTime: '15:30',
      },
      {
        type: 'sightseeing',
        title: '国際通り散策',
        date: '2026-08-01',
        startTime: '17:00',
        endTime: '19:00',
      },
      {
        type: 'dining',
        title: '沖縄そば 三笠',
        date: '2026-08-01',
        startTime: '19:30',
        endTime: '20:30',
        amount: 2600,
        currency: 'JPY',
      },
      {
        type: 'sightseeing',
        title: '美ら海水族館',
        date: '2026-08-02',
        startTime: '10:00',
        endTime: '13:00',
        amount: 2180,
        currency: 'JPY',
        notes: [{ title: 'メモ', body: '朝一が空いているらしいので早めに行く' }],
      },
      {
        type: 'other',
        typeLabel: 'レンタカー',
        title: 'レンタカー返却',
        date: '2026-08-05',
        startTime: '09:00',
        endTime: '09:30',
      },
      {
        type: 'transport',
        title: '那覇空港 → 羽田空港',
        date: '2026-08-05',
        startTime: '11:00',
        endTime: '13:20',
        amount: 30000,
        currency: 'JPY',
      },
    ],
  };
}
