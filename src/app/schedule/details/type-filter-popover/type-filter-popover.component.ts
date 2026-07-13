import { Component, Input } from '@angular/core';
import { PopoverController } from '@ionic/angular';
import { EntryType } from '../../../core/models/plan-entry.model';
import { ENTRY_TYPE_LABELS, ENTRY_TYPE_ORDER } from '../../../core/utils/entry-type.const';

/** 種類フィルターの選択肢一覧(次の予定カードと同じ色付きバッジで表示)。popoverの中身。 */
@Component({
  selector: 'app-type-filter-popover',
  templateUrl: './type-filter-popover.component.html',
  styleUrls: ['./type-filter-popover.component.scss'],
  standalone: false,
})
export class TypeFilterPopoverComponent {
  @Input() selected: EntryType = 'hotel';

  readonly entryTypeOrder = ENTRY_TYPE_ORDER;
  readonly entryTypeLabels = ENTRY_TYPE_LABELS;

  constructor(private popoverCtrl: PopoverController) {}

  choose(type: EntryType): void {
    this.popoverCtrl.dismiss(type);
  }
}
