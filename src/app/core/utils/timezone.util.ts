function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * "YYYY-MM-DD"+"HH:mm"をナイーブな時刻(タイムゾーンを持たない値)としてUTCエポックms化し、
 * deltaMinutes分シフトして日付・時刻を再構築する。月またぎ・年またぎもDateのUTCフィールドが
 * 自動的に正しく繰り上げ/繰り下げてくれる。
 */
export function convertWallClock(date: string, time: string, deltaMinutes: number): { date: string; time: string } {
  const [y, m, d] = date.split('-').map((n) => parseInt(n, 10));
  const [hh, mm] = time.split(':').map((n) => parseInt(n, 10));
  const base = Date.UTC(y, m - 1, d, hh, mm);
  const shifted = new Date(base + deltaMinutes * 60_000);
  return {
    date: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    time: `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`,
  };
}

/** 指定オフセットの地点における「現在時刻」を返す(Date.now()はタイムゾーン非依存のUTCエポックmsのため、そのままオフセットを足すだけでよい)。 */
export function nowInOffset(offsetMinutes: number): { date: string; time: string } {
  const shifted = new Date(Date.now() + offsetMinutes * 60_000);
  return {
    date: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    time: `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`,
  };
}

/** 例: 540 → "+9:00"、-600 → "-10:00" */
export function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}:${pad(m)}`;
}
