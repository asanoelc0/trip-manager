import { Component, Input, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ModalController } from '@ionic/angular';
import { Trip } from '../core/models/trip.model';
import { TripStoreService } from '../core/services/trip-store.service';
import { CURRENCY_OPTIONS } from '../core/utils/entry-type.const';

/** 旅行の新規作成/編集(名前・開始日・終了日・基準通貨)。 */
@Component({
  selector: 'app-trip-edit-modal',
  templateUrl: './trip-edit-modal.component.html',
  styleUrls: ['./trip-edit-modal.component.scss'],
  standalone: false,
})
export class TripEditModalComponent implements OnInit {
  @Input() trip: Trip | null = null;

  readonly currencyOptions = CURRENCY_OPTIONS;

  readonly form = this.fb.group({
    name: ['', Validators.required],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    homeCurrency: ['JPY', Validators.required],
  });

  constructor(
    private fb: FormBuilder,
    private modalCtrl: ModalController,
    private tripStore: TripStoreService,
  ) {}

  ngOnInit(): void {
    if (this.trip) {
      this.form.patchValue({
        name: this.trip.name,
        startDate: this.trip.startDate,
        endDate: this.trip.endDate,
        homeCurrency: this.trip.homeCurrency,
      });
    }
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue() as {
      name: string;
      startDate: string;
      endDate: string;
      homeCurrency: string;
    };
    if (this.trip) {
      await this.tripStore.updateTrip(this.trip.id, value);
    } else {
      await this.tripStore.createTrip(value);
    }
    await this.modalCtrl.dismiss();
  }

  cancel(): void {
    this.modalCtrl.dismiss();
  }
}
