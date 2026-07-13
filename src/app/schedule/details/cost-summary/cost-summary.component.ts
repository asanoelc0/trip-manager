import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { PlanEntry } from '../../../core/models/plan-entry.model';
import { ExchangeRateCache, ExchangeRateService } from '../../../core/services/exchange-rate.service';

interface ConvertedLine {
  entry: PlanEntry;
  amountHome: number | null; // null = レート未取得
}

/** JPY(基準通貨)換算の全予定合計 + 現在のフィルターでの合計を表示する。 */
@Component({
  selector: 'app-cost-summary',
  templateUrl: './cost-summary.component.html',
  styleUrls: ['./cost-summary.component.scss'],
  standalone: false,
})
export class CostSummaryComponent implements OnChanges {
  @Input() allEntries: PlanEntry[] = [];
  @Input() filteredEntries: PlanEntry[] = [];
  @Input() homeCurrency = 'JPY';

  rateCache: ExchangeRateCache | null = null;
  loading = true;

  constructor(private exchangeRate: ExchangeRateService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if ('homeCurrency' in changes) {
      this.loading = true;
      this.exchangeRate.getRates(this.homeCurrency).then((cache) => {
        this.rateCache = cache;
        this.loading = false;
      });
    }
  }

  get allLines(): ConvertedLine[] {
    return this.convert(this.allEntries);
  }

  get filteredLines(): ConvertedLine[] {
    return this.convert(this.filteredEntries);
  }

  sumOf(lines: ConvertedLine[]): number {
    return lines.reduce((sum, l) => sum + (l.amountHome ?? 0), 0);
  }

  unresolvedCountOf(lines: ConvertedLine[]): number {
    return lines.filter((l) => l.amountHome === null).length;
  }

  private convert(entries: PlanEntry[]): ConvertedLine[] {
    return entries
      .filter((e): e is PlanEntry & { amount: number; currency: string } => e.amount != null && !!e.currency)
      .map((e) => ({
        entry: e,
        amountHome: this.exchangeRate.convertToHome(e.amount, e.currency, this.homeCurrency, this.rateCache),
      }));
  }
}
