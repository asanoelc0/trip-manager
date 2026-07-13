import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PlanEntry, PlanReference } from '../../../core/models/plan-entry.model';
import { AttachmentService } from '../../../core/services/attachment.service';
import { formatEntryDisplayTitle } from '../../../core/utils/entry-display.util';

/** 予定の一覧表。参考ファイルはこの画面から直接開ける。行タップで編集モーダルを開く(親に委譲)。 */
@Component({
  selector: 'app-entry-table',
  templateUrl: './entry-table.component.html',
  styleUrls: ['./entry-table.component.scss'],
  standalone: false,
})
export class EntryTableComponent {
  @Input() entries: PlanEntry[] = [];
  @Output() rowClick = new EventEmitter<PlanEntry>();

  constructor(private attachmentService: AttachmentService) {}

  displayTitle(entry: PlanEntry): string {
    return formatEntryDisplayTitle(entry);
  }

  typeClass(entry: PlanEntry): string {
    return `type-${entry.type}`;
  }

  openReference(ref: PlanReference, event: Event): void {
    event.stopPropagation();
    this.attachmentService.openInNewTab(ref.fileId);
  }
}
