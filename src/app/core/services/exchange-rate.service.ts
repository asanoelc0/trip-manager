import { Injectable } from '@angular/core';

export interface ExchangeRateCache {
  base: string;
  rates: Record<string, number>;
  fetchedAt: string;
}

const CACHE_KEY_PREFIX = 'trip-manager.fxRates.';
const STALE_MS = 12 * 60 * 60 * 1000; // 12時間

/**
 * open.er-api.com (無料・キー不要) から為替レートを取得しlocalStorageにキャッシュする。
 * オフライン・取得失敗時は直近のキャッシュにフォールバックする。
 */
@Injectable({ providedIn: 'root' })
export class ExchangeRateService {
  async getRates(homeCurrency: string): Promise<ExchangeRateCache | null> {
    const cached = this.readCache(homeCurrency);
    if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < STALE_MS) {
      return cached;
    }
    try {
      const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(homeCurrency)}`);
      if (!res.ok) throw new Error(`為替レートの取得に失敗しました (${res.status})`);
      const json = await res.json();
      if (json.result !== 'success' || !json.rates) throw new Error('為替レートの取得に失敗しました');
      const fresh: ExchangeRateCache = {
        base: homeCurrency,
        rates: json.rates,
        fetchedAt: new Date().toISOString(),
      };
      this.writeCache(homeCurrency, fresh);
      return fresh;
    } catch {
      return cached; // オフライン等: キャッシュがあればそれを使う、なければnull
    }
  }

  /**
   * amount(currency建て)をhomeCurrency建てに変換する。
   * ratesは「1 homeCurrency = rates[X] X」の向きで返るため、割り算が正しい変換方向。
   * 同一通貨はキャッシュ有無に関わらずそのまま返す。レート未取得の他通貨はnull(呼び出し側で「レート未取得」として除外・表示)。
   */
  convertToHome(amount: number, currency: string, homeCurrency: string, cache: ExchangeRateCache | null): number | null {
    if (currency === homeCurrency) return amount;
    if (!cache) return null;
    const rate = cache.rates[currency];
    if (!rate) return null;
    return amount / rate;
  }

  private readCache(homeCurrency: string): ExchangeRateCache | null {
    try {
      const raw = localStorage.getItem(CACHE_KEY_PREFIX + homeCurrency);
      return raw ? (JSON.parse(raw) as ExchangeRateCache) : null;
    } catch {
      return null;
    }
  }

  private writeCache(homeCurrency: string, cache: ExchangeRateCache): void {
    try {
      localStorage.setItem(CACHE_KEY_PREFIX + homeCurrency, JSON.stringify(cache));
    } catch {
      // 容量超過等は無視(費用集計の鮮度が下がるのみで致命的ではない)
    }
  }
}
