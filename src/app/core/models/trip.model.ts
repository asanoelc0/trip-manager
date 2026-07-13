export interface Trip {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  homeCurrency: string; // 'JPY' 等、費用集計の換算先通貨
  displayTimezoneId?: string; // 現在アプリ全体で表示に使っているTripTimezone.id
  createdAt: string;
  updatedAt: string;
}
