import { PlanEntry } from '../models/plan-entry.model';
import { ENTRY_TYPE_LABELS } from './entry-type.const';

/** The entry's type label — the custom label for 'other', otherwise the fixed label for its type. */
export function formatEntryTypeLabel(entry: PlanEntry): string {
  return entry.type === 'other' ? entry.typeLabel || ENTRY_TYPE_LABELS.other : ENTRY_TYPE_LABELS[entry.type];
}

/**
 * Shared by the entry table so it shows: "{種類ラベル}：{予定名}" — the type prefix is
 * always shown since every EntryType (including 'other') carries a meaningful label.
 */
export function formatEntryDisplayTitle(entry: PlanEntry): string {
  return `${formatEntryTypeLabel(entry)}：${entry.title}`;
}
