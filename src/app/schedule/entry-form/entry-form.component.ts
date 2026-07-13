import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { FormArray, FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { EntryType, PlanEntry, PlanNote, PlanReference } from '../../core/models/plan-entry.model';
import { AttachmentService } from '../../core/services/attachment.service';
import { generateId } from '../../core/services/id.util';
import { TripStoreService } from '../../core/services/trip-store.service';
import { CURRENCY_OPTIONS, ENTRY_TYPE_LABELS, ENTRY_TYPE_ORDER } from '../../core/utils/entry-type.const';
import { formatOffset } from '../../core/utils/timezone.util';

interface ReferenceFormControls {
  id: FormControl<string>;
  label: FormControl<string>;
  file: FormControl<File | null>;
  existingFileId: FormControl<string | null>;
  fileName: FormControl<string>;
  mimeType: FormControl<string>;
}

interface NoteFormControls {
  id: FormControl<string>;
  title: FormControl<string>;
  body: FormControl<string>;
}

type ReferenceForm = FormGroup<ReferenceFormControls>;
type NoteForm = FormGroup<NoteFormControls>;

/**
 * 予定入力フォーム(素のフォーム、ion-headerを持たない)。
 * タイムライン画面の「入力」セグメントに直接埋め込む場合と、
 * EntryFormModalComponentでモーダル化して詳細画面から開く場合の両方で使う。
 */
@Component({
  selector: 'app-entry-form',
  templateUrl: './entry-form.component.html',
  styleUrls: ['./entry-form.component.scss'],
  standalone: false,
})
export class EntryFormComponent implements OnChanges, OnDestroy {
  @Input() entry: PlanEntry | null = null;
  @Input() tripId!: string;
  @Input() defaultDate?: string;
  @Input() defaultStartTime?: string;
  @Output() saved = new EventEmitter<PlanEntry>();
  @Output() cancelled = new EventEmitter<void>();

  readonly entryTypeOrder = ENTRY_TYPE_ORDER;
  readonly entryTypeLabels = ENTRY_TYPE_LABELS;
  readonly currencyOptions = CURRENCY_OPTIONS;

  private readonly today = new Date();
  readonly currentYear = this.today.getFullYear();
  readonly currentMonth = this.today.getMonth() + 1;
  readonly yearOptions = Array.from({ length: 4 }, (_, i) => this.currentYear - 1 + i);
  readonly monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);

  readonly form = this.fb.group({
    type: this.fb.control<EntryType>('sightseeing', Validators.required),
    typeLabel: this.fb.control(''),
    dateYear: this.fb.control<number>(this.currentYear, Validators.required),
    dateMonth: this.fb.control<number>(this.currentMonth, Validators.required),
    dateDay: this.fb.control<number>(this.today.getDate(), Validators.required),
    title: this.fb.control('', Validators.required),
    startTime: this.fb.control('', Validators.required),
    endTime: this.fb.control('', Validators.required),
    amount: this.fb.control<number | null>(null),
    currency: this.fb.control('JPY'),
    timezoneId: this.fb.control<string | null>(null),
    references: this.fb.array<ReferenceForm>([]),
    notes: this.fb.array<NoteForm>([]),
  });

  saving = false;
  errorMessage = '';

  private readonly subscriptions = new Subscription();

  constructor(
    private fb: NonNullableFormBuilder,
    private attachmentService: AttachmentService,
    readonly tripStore: TripStoreService,
  ) {
    this.subscriptions.add(this.form.controls.dateYear.valueChanges.subscribe(() => this.clampDay()));
    this.subscriptions.add(this.form.controls.dateMonth.valueChanges.subscribe(() => this.clampDay()));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ('entry' in changes) {
      this.resetForm();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  /** 選択中の年・月における末日まで(1〜28/29/30/31)。 */
  get dayOptions(): number[] {
    const days = new Date(this.form.controls.dateYear.value, this.form.controls.dateMonth.value, 0).getDate();
    return Array.from({ length: days }, (_, i) => i + 1);
  }

  get references(): FormArray<ReferenceForm> {
    return this.form.controls.references;
  }

  get notes(): FormArray<NoteForm> {
    return this.form.controls.notes;
  }

  get isOther(): boolean {
    return this.form.controls.type.value === 'other';
  }

  formatOffset(offsetMinutes: number): string {
    return formatOffset(offsetMinutes);
  }

  addReference(): void {
    this.references.push(this.buildReferenceGroup());
  }

  removeReference(index: number): void {
    this.references.removeAt(index);
  }

  onReferenceFileSelected(index: number, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.references.at(index).patchValue({ file, fileName: file.name, mimeType: file.type });
  }

  addNote(): void {
    this.notes.push(this.buildNoteGroup());
  }

  removeNote(index: number): void {
    this.notes.removeAt(index);
  }

  async submit(): Promise<void> {
    const typeLabel = this.form.controls.typeLabel.value.trim();
    if (this.form.invalid || (this.isOther && !typeLabel)) {
      this.form.markAllAsTouched();
      this.errorMessage = '必須項目を入力してください';
      return;
    }
    this.saving = true;
    this.errorMessage = '';
    try {
      const value = this.form.getRawValue();

      const references: PlanReference[] = [];
      for (const ref of value.references) {
        if (!ref.label) continue;
        if (ref.file) {
          const attachment = await this.attachmentService.save(this.tripId, ref.file);
          references.push({
            id: ref.id,
            label: ref.label,
            fileId: attachment.id,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
          });
        } else if (ref.existingFileId) {
          references.push({
            id: ref.id,
            label: ref.label,
            fileId: ref.existingFileId,
            fileName: ref.fileName,
            mimeType: ref.mimeType,
          });
        }
      }

      const notes: PlanNote[] = value.notes
        .filter((n) => n.title || n.body)
        .map((n) => ({ id: n.id, title: n.title, body: n.body }));

      const now = new Date().toISOString();
      const date = `${value.dateYear}-${String(value.dateMonth).padStart(2, '0')}-${String(value.dateDay).padStart(2, '0')}`;
      const result: PlanEntry = {
        id: this.entry?.id ?? generateId(),
        tripId: this.tripId,
        type: value.type,
        typeLabel: value.type === 'other' ? typeLabel : undefined,
        title: value.title,
        date,
        startTime: value.startTime,
        endTime: value.endTime,
        amount: value.amount ?? undefined,
        currency: value.currency || undefined,
        timezoneId: value.timezoneId ?? undefined,
        references,
        notes,
        createdAt: this.entry?.createdAt ?? now,
        updatedAt: now,
      };
      this.saved.emit(result);
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : '保存に失敗しました';
    } finally {
      this.saving = false;
    }
  }

  cancel(): void {
    this.cancelled.emit();
  }

  private resetForm(): void {
    this.errorMessage = '';
    this.references.clear();
    this.notes.clear();
    const dateStr = this.entry?.date ?? this.defaultDate;
    const [year, month, day] = this.parseDate(dateStr);

    if (this.entry) {
      this.form.reset({
        type: this.entry.type,
        typeLabel: this.entry.typeLabel ?? '',
        dateYear: year,
        dateMonth: month,
        dateDay: day,
        title: this.entry.title,
        startTime: this.entry.startTime,
        endTime: this.entry.endTime,
        amount: this.entry.amount ?? null,
        currency: this.entry.currency ?? 'JPY',
        timezoneId: this.entry.timezoneId ?? this.tripStore.displayTimezoneId(),
      });
      for (const ref of this.entry.references) {
        this.references.push(this.buildReferenceGroup(ref));
      }
      for (const note of this.entry.notes) {
        this.notes.push(this.buildNoteGroup(note));
      }
    } else {
      this.form.reset({
        type: 'sightseeing',
        typeLabel: '',
        dateYear: year,
        dateMonth: month,
        dateDay: day,
        title: '',
        startTime: this.defaultStartTime ?? '',
        endTime: '',
        amount: null,
        currency: 'JPY',
        timezoneId: this.tripStore.displayTimezoneId(),
      });
    }
  }

  /** "YYYY-MM-DD" をパースする。未指定なら今日の年月日を返す。 */
  private parseDate(dateStr: string | undefined): [number, number, number] {
    if (!dateStr) return [this.currentYear, this.currentMonth, this.today.getDate()];
    const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
    return [y || this.currentYear, m || this.currentMonth, d || this.today.getDate()];
  }

  /** 年・月の変更で選択中の日が月末を超えた場合、月末日にクランプする。 */
  private clampDay(): void {
    const maxDay = this.dayOptions.length;
    const dayControl = this.form.controls.dateDay;
    if (dayControl.value > maxDay) {
      dayControl.setValue(maxDay);
    }
  }

  private buildReferenceGroup(existing?: PlanReference): ReferenceForm {
    return this.fb.group({
      id: this.fb.control(existing?.id ?? generateId()),
      label: this.fb.control(existing?.label ?? '', Validators.required),
      file: this.fb.control<File | null>(null),
      existingFileId: this.fb.control<string | null>(existing?.fileId ?? null),
      fileName: this.fb.control(existing?.fileName ?? ''),
      mimeType: this.fb.control(existing?.mimeType ?? ''),
    });
  }

  private buildNoteGroup(existing?: PlanNote): NoteForm {
    return this.fb.group({
      id: this.fb.control(existing?.id ?? generateId()),
      title: this.fb.control(existing?.title ?? ''),
      body: this.fb.control(existing?.body ?? ''),
    });
  }
}
