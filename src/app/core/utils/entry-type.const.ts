import { EntryType } from '../models/plan-entry.model';

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
  hotel: 'ホテル',
  transport: '移動',
  sightseeing: '観光',
  dining: '飲食',
  other: '新規追加',
};

export const ENTRY_TYPE_ORDER: EntryType[] = ['hotel', 'transport', 'sightseeing', 'dining', 'other'];

/** キュレーテッドな通貨リスト。為替レート照合の取りこぼしを防ぐため自由入力にはしない。 */
export const CURRENCY_OPTIONS = ['JPY', 'USD', 'EUR', 'GBP', 'KRW', 'CNY', 'TWD', 'THB', 'AUD', 'CAD'];
