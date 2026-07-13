import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ModalController } from '@ionic/angular';
import { TripTimezone } from '../../core/models/timezone.model';
import { TripStoreService } from '../../core/services/trip-store.service';

/** タイムゾーンの新規作成/編集(名前 + 符号・時・分によるUTCオフセット指定)。 */
@Component({
  selector: 'app-timezone-edit-modal',
  templateUrl: './timezone-edit-modal.component.html',
  styleUrls: ['./timezone-edit-modal.component.scss'],
  standalone: false,
})
export class TimezoneEditModalComponent implements OnInit {
  @Input() timezone: TripTimezone | null = null;

  readonly hourOptions = Array.from({ length: 15 }, (_, i) => i); // 0-14
  readonly minuteOptions = [0, 15, 30, 45];

  readonly form = this.fb.group({
    name: ['', Validators.required],
    sign: this.fb.nonNullable.control<'+' | '-'>('+'),
    hours: [9],
    minutes: [0],
  });

  constructor(
    private fb: FormBuilder,
    private modalCtrl: ModalController,
    private tripStore: TripStoreService,
  ) {}

  ngOnInit(): void {
    if (this.timezone) {
      const abs = Math.abs(this.timezone.offsetMinutes);
      this.form.patchValue({
        name: this.timezone.name,
        sign: this.timezone.offsetMinutes < 0 ? '-' : '+',
        hours: Math.floor(abs / 60),
        minutes: abs % 60,
      });
    }
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const magnitude = (value.hours ?? 0) * 60 + (value.minutes ?? 0);
    const offsetMinutes = value.sign === '-' ? -magnitude : magnitude;
    const patch = { name: value.name ?? '', offsetMinutes };

    if (this.timezone) {
      await this.tripStore.updateTimezone(this.timezone.id, patch);
    } else {
      await this.tripStore.createTimezone(patch);
    }
    await this.modalCtrl.dismiss();
  }

  cancel(): void {
    this.modalCtrl.dismiss();
  }
}
