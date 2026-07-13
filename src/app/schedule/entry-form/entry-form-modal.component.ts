import { Component, Input } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { PlanEntry } from '../../core/models/plan-entry.model';

/** EntryFormComponentにモーダル用のion-headerを被せる薄いラッパー。詳細画面の表から編集する際に使う。 */
@Component({
  selector: 'app-entry-form-modal',
  templateUrl: './entry-form-modal.component.html',
  styleUrls: ['./entry-form-modal.component.scss'],
  standalone: false,
})
export class EntryFormModalComponent {
  @Input() entry: PlanEntry | null = null;
  @Input() tripId!: string;

  constructor(private modalCtrl: ModalController) {}

  onSaved(entry: PlanEntry): void {
    this.modalCtrl.dismiss(entry, 'save');
  }

  onCancelled(): void {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  onDelete(): void {
    if (!this.entry) return;
    this.modalCtrl.dismiss(this.entry, 'delete');
  }
}
