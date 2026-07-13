export type EntryType = 'hotel' | 'transport' | 'sightseeing' | 'dining' | 'other';

export interface PlanReference {
  id: string;
  label: string; // 参考名 (例: 領収書, Map)
  fileId: string; // AttachmentFile.id
  fileName: string;
  mimeType: string;
}

export interface PlanNote {
  id: string;
  title: string;
  body: string;
}

export interface PlanEntry {
  id: string;
  tripId: string;
  type: EntryType;
  typeLabel?: string; // type === 'other' の時のカスタム種類名
  title: string; // 予定名
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  amount?: number;
  currency?: string; // 'JPY' | 'USD' | ...
  references: PlanReference[];
  notes: PlanNote[];
  createdAt: string;
  updatedAt: string;
}
