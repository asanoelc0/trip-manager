export interface TripTimezone {
  id: string;
  tripId: string;
  name: string; // 例: '日本'
  offsetMinutes: number; // UTC+9:00 → 540, UTC-10:00 → -600
  createdAt: string;
  updatedAt: string;
}
