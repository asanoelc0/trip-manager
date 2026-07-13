import { PlanEntry } from '../models/plan-entry.model';
import { ENTRY_TYPE_LABELS } from './entry-type.const';

/**
 * Shared by the timeline blocks and the entry table so both show the same
 * text: "{種類ラベル}：{予定名}" — the type prefix is always shown since every
 * EntryType (including 'other') carries a meaningful label.
 */
export function formatEntryDisplayTitle(entry: PlanEntry): string {
  const typeLabel = entry.type === 'other' ? entry.typeLabel || ENTRY_TYPE_LABELS.other : ENTRY_TYPE_LABELS[entry.type];
  return `${typeLabel}：${entry.title}`;
}
