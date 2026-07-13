import { Component, EventEmitter, Input, Output } from '@angular/core';
import { EntryType, PlanEntry } from '../../../core/models/plan-entry.model';
import { formatDayLabel } from '../../../core/utils/day-label.util';
import { formatEntryTypeLabel } from '../../../core/utils/entry-display.util';

export interface TimelineBlock {
  entry: PlanEntry;
  leftPct: number;
  widthPct: number;
  topPx: number;
  heightPx: number;
  type: EntryType;
  typeLabel: string;
}

export interface TimelineDayRow {
  date: string;
  /** e.g. "2日", or "8月1日" / "2027年8月1日" on the 1st of a month. */
  dayLabel: string;
  isToday: boolean;
  blocks: TimelineBlock[];
  laneCount: number;
  heightPx: number;
}

const HOUR_MARKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const STACK_OFFSET_PX = 22;
const MAX_STACK_LANES = 4;
const ROW_BASE_HEIGHT_PX = 46;
const MIN_BLOCK_HEIGHT_PX = 18;
/** Vertical breathing room (top+bottom) so a block doesn't touch neighboring days' blocks. */
const BLOCK_VERTICAL_GAP_PX = 6;
const WHEEL_STEP_THRESHOLD = 60;
const TOUCH_STEP_THRESHOLD = 40;
const SLIDE_ANIMATION_MS = 220;
/** 全表示への切り替えボタンの高さ。通常行(100%)や折りたたみヒントと見た目で区別するため75%にしている。 */
const EXPAND_HINT_HEIGHT_PX = ROW_BASE_HEIGHT_PX * 0.75;
/** Pointer must move at least this many px before a mousedown is treated as a drag-scroll
 *  (not a click/double-click on a block or row). Without this, any sub-pixel mouse jitter
 *  during a click would shift scrollLeft and make mousedown/mouseup land on different
 *  elements, silently breaking click and dblclick. */
const DRAG_THRESHOLD_PX = 6;

/**
 * Vertical=date / horizontal=time timeline. Overlapping entries render
 * stacked (offset + reduced opacity) rather than column-split, per the
 * lightweight-processing decision — no collision/column layout algorithm.
 *
 * Day paging (standard/windowed display only) is driven by: mouse wheel
 * anywhere over the graph, touch-swipe scoped to the date column, and mouse
 * drag over the content column when the drag is predominantly vertical (a
 * predominantly horizontal drag pans the content column instead). Each
 * row's height reflects only its own overlap count; blocks stretch to fill
 * their row's full height.
 *
 * A single tap/click on a row does nothing (avoids accidental entry
 * creation); double-tap/double-click adds a new entry at that time. Content
 * column mouse-drag uses Pointer Capture so a drag that exits the element
 * (or the browser window) doesn't leave the gesture in a stuck state.
 *
 * Known limitation (inherited, not fixed): entries crossing midnight
 * (e.g. 23:00-01:00) render as a near-invisible 1%-width sliver since the
 * data model has no "end date" concept.
 */
@Component({
  selector: 'app-timeline-graph',
  templateUrl: './timeline-graph.component.html',
  styleUrls: ['./timeline-graph.component.scss'],
  standalone: false,
})
export class TimelineGraphComponent {
  @Input() set days(value: string[]) {
    const previousFirst = this._days[0];
    this._days = value;
    this.recomputeAll();
    this.triggerSlideAnimation(previousFirst, value[0]);
  }
  get days(): string[] {
    return this._days;
  }

  @Input() set entries(value: PlanEntry[]) {
    this._entries = value;
    this.recomputeAll();
  }
  get entries(): PlanEntry[] {
    return this._entries;
  }

  @Input() todayDate = '';

  /** id of the entry shown on the "次の予定" card, if any; its block gets a shadow highlight. */
  @Input() nextEntryId: string | null = null;

  /**
   * When true (standard/windowed display active), shows the "switch to full display" hint
   * below the last visible day. This is a plain button — it no longer previews the next
   * day's actual content — so it stays visible even on the last day of the trip, where
   * there is no further day to preview.
   */
  @Input() showExpandHint = false;

  /** When true (full display active), shows a collapse hint below the last day. */
  @Input() showCollapseHint = false;

  @Output() entryClick = new EventEmitter<PlanEntry>();
  @Output() slotClick = new EventEmitter<{ date: string; minutes: number }>();
  /** Emits ±1 (or more) when the user scrolls/swipes over the date column. */
  @Output() daysStep = new EventEmitter<number>();
  /** Emitted when the user taps the peek row to reveal the full itinerary. */
  @Output() expandRequested = new EventEmitter<void>();
  /** Emitted when the user taps the collapse hint to return to the windowed view. */
  @Output() collapseRequested = new EventEmitter<void>();

  readonly hourMarks = HOUR_MARKS;
  readonly baseRowHeightPx = ROW_BASE_HEIGHT_PX;
  readonly expandHintHeightPx = EXPAND_HINT_HEIGHT_PX;
  rows: TimelineDayRow[] = [];
  slideClass: '' | 'slide-up' | 'slide-down' = '';

  private _days: string[] = [];
  private _entries: PlanEntry[] = [];
  private wheelAccum = 0;
  private touchStartY: number | null = null;
  private touchAccum = 0;
  private slideTimeout?: ReturnType<typeof setTimeout>;
  private dragScrollEl: HTMLElement | null = null;
  private dragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartScrollLeft = 0;
  private dragAxis: 'horizontal' | 'vertical' | null = null;
  private dragVerticalAccum = 0;

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.wheelAccum += event.deltaY;
    while (Math.abs(this.wheelAccum) >= WHEEL_STEP_THRESHOLD) {
      const direction = this.wheelAccum > 0 ? 1 : -1;
      this.daysStep.emit(direction);
      this.wheelAccum -= direction * WHEEL_STEP_THRESHOLD;
    }
  }

  onGutterTouchStart(event: TouchEvent): void {
    this.touchStartY = event.touches[0].clientY;
    this.touchAccum = 0;
  }

  onGutterTouchMove(event: TouchEvent): void {
    if (this.touchStartY === null) return;
    event.preventDefault();
    const y = event.touches[0].clientY;
    const delta = this.touchStartY - y;
    this.touchStartY = y;
    this.touchAccum += delta;
    while (Math.abs(this.touchAccum) >= TOUCH_STEP_THRESHOLD) {
      const direction = this.touchAccum > 0 ? 1 : -1;
      this.daysStep.emit(direction);
      this.touchAccum -= direction * TOUCH_STEP_THRESHOLD;
    }
  }

  onGutterTouchEnd(): void {
    this.touchStartY = null;
    this.touchAccum = 0;
  }

  /**
   * `days`/`entries` are recomputed getters upstream (e.g. `displayedDays` does a fresh
   * `.slice()` every change-detection cycle), so `rows`/`blocks` get new array/object
   * references far more often than the underlying data actually changes. Without trackBy,
   * *ngFor would tear down and recreate the row/block DOM nodes on every such cycle — and if
   * that happens to land between a pointerdown and pointerup on a block, the browser's
   * native click never fires because mousedown/mouseup no longer target the same element.
   */
  trackByDate(_index: number, row: TimelineDayRow): string {
    return row.date;
  }

  trackByEntryId(_index: number, block: TimelineBlock): string {
    return block.entry.id;
  }

  /** ダブルタップ/ダブルクリックした位置の時刻を初期値として新規予定を追加する。単発タップでは何もしない。 */
  onRowDoubleClick(date: string, event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const pct = (event.clientX - rect.left) / rect.width;
    const minutes = Math.round(pct * 24 * 60);
    this.slotClick.emit({ date, minutes: Math.min(Math.max(minutes, 0), 24 * 60) });
  }

  /**
   * マウスでのドラッグ操作でグラフを操作する(タッチはネイティブスクロールに任せる)。
   * 横方向優勢なら横スクロール、縦方向優勢なら日付のページング(標準表示中のみ)。
   * Pointer Captureで押下中の要素に以後のmove/upイベントを固定するため、カーソルが
   * 画面外やウィンドウ外に出てもドラッグ状態が壊れない。
   */
  onContentPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    const target = event.currentTarget as HTMLElement;
    // Deliberately do NOT capture the pointer here. Pointer Capture retargets the
    // eventual native "click" event to the capturing element instead of whatever the
    // user actually clicked — capturing unconditionally on every mousedown silently
    // broke clicks on blocks/rows. Capture is requested later, only once a real drag
    // is confirmed (see onContentPointerMove).
    this.dragScrollEl = target;
    this.dragPointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragStartScrollLeft = target.scrollLeft;
    this.dragAxis = null;
    this.dragVerticalAccum = 0;
  }

  onContentPointerMove(event: PointerEvent): void {
    if (!this.dragScrollEl || event.pointerType !== 'mouse') return;
    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;

    // Below the threshold, do nothing at all — leave scrollLeft/preventDefault/capture
    // untouched so an ordinary click/double-click on a block or row still fires normally.
    if (!this.dragAxis) {
      if (Math.abs(dx) < DRAG_THRESHOLD_PX && Math.abs(dy) < DRAG_THRESHOLD_PX) return;
      this.dragAxis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
      if (this.dragAxis === 'vertical') {
        this.dragStartY = event.clientY;
      }
      // Now that this is confirmed to be a genuine drag (not a click), capture the
      // pointer so the gesture survives the cursor leaving the element/window.
      try {
        this.dragScrollEl.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a robustness nicety; dragging still works without it.
      }
    }

    event.preventDefault();

    if (this.dragAxis === 'horizontal') {
      this.dragScrollEl.scrollLeft = this.dragStartScrollLeft - dx;
      return;
    }

    const delta = this.dragStartY - event.clientY;
    this.dragStartY = event.clientY;
    this.dragVerticalAccum += delta;
    while (Math.abs(this.dragVerticalAccum) >= TOUCH_STEP_THRESHOLD) {
      const direction = this.dragVerticalAccum > 0 ? 1 : -1;
      this.daysStep.emit(direction);
      this.dragVerticalAccum -= direction * TOUCH_STEP_THRESHOLD;
    }
  }

  onContentPointerUp(event: PointerEvent): void {
    if (this.dragScrollEl && this.dragPointerId !== null && this.dragScrollEl.hasPointerCapture(this.dragPointerId)) {
      this.dragScrollEl.releasePointerCapture(this.dragPointerId);
    }
    this.dragScrollEl = null;
    this.dragPointerId = null;
    this.dragAxis = null;
  }

  private recomputeAll(): void {
    this.rows = this._days.map((date) => this.buildRow(date));
  }

  private buildRow(date: string): TimelineDayRow {
    const dayEntries = this._entries
      .filter((e) => e.date === date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const activeEnds: number[] = [];
    const positioned: Omit<TimelineBlock, 'heightPx'>[] = [];
    let maxLane = 0;

    for (const entry of dayEntries) {
      const startMin = this.toMinutes(entry.startTime);
      const endMin = Math.max(this.toMinutes(entry.endTime), startMin + 1);

      // count still-overlapping previous entries -> stack lane (no column layout)
      for (let i = activeEnds.length - 1; i >= 0; i--) {
        if (activeEnds[i] <= startMin) activeEnds.splice(i, 1);
      }
      const lane = activeEnds.length;
      activeEnds.push(endMin);
      maxLane = Math.max(maxLane, lane);

      positioned.push({
        entry,
        leftPct: (startMin / 1440) * 100,
        widthPct: Math.max(((endMin - startMin) / 1440) * 100, 1),
        topPx: Math.min(lane, MAX_STACK_LANES) * STACK_OFFSET_PX,
        type: entry.type,
        typeLabel: formatEntryTypeLabel(entry),
      });
    }

    const laneCount = maxLane + 1;
    const heightPx = ROW_BASE_HEIGHT_PX + Math.min(laneCount, MAX_STACK_LANES) * STACK_OFFSET_PX;
    // Blocks fill their lane's slot (topPx down to the row's bottom edge), shrunk and
    // centered within it so there's a small gap from neighboring days' blocks.
    const blocks: TimelineBlock[] = positioned.map((b) => {
      const available = heightPx - b.topPx;
      const blockHeight = Math.max(available - BLOCK_VERTICAL_GAP_PX, MIN_BLOCK_HEIGHT_PX);
      return { ...b, topPx: b.topPx + (available - blockHeight) / 2, heightPx: blockHeight };
    });

    const currentYear = this.todayDate ? parseInt(this.todayDate.slice(0, 4), 10) : new Date().getFullYear();
    return {
      date,
      dayLabel: formatDayLabel(date, currentYear),
      isToday: date === this.todayDate,
      blocks,
      laneCount,
      heightPx,
    };
  }

  private toMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
    return h * 60 + m;
  }

  private triggerSlideAnimation(previousFirstDay: string | undefined, newFirstDay: string | undefined): void {
    if (!previousFirstDay || !newFirstDay || previousFirstDay === newFirstDay) return;
    this.slideClass = newFirstDay > previousFirstDay ? 'slide-up' : 'slide-down';
    clearTimeout(this.slideTimeout);
    this.slideTimeout = setTimeout(() => (this.slideClass = ''), SLIDE_ANIMATION_MS);
  }
}
