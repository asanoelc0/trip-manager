import { Component, Input } from '@angular/core';
import { PlanEntry } from '../../../core/models/plan-entry.model';
import { ENTRY_TYPE_LABELS } from '../../../core/utils/entry-type.const';

/** 「次の予定」を大きく表示するカード。タイムライン画面の最上部に置く。 */
@Component({
  selector: 'app-next-plan-card',
  templateUrl: './next-plan-card.component.html',
  styleUrls: ['./next-plan-card.component.scss'],
  standalone: false,
})
export class NextPlanCardComponent {
  @Input() entry: PlanEntry | null = null;

  get typeLabel(): string {
    if (!this.entry) return '';
    return this.entry.type === 'other'
      ? this.entry.typeLabel || ENTRY_TYPE_LABELS.other
      : ENTRY_TYPE_LABELS[this.entry.type];
  }
}
