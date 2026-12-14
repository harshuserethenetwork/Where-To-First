export type OpeningHoursPeriod = {
  /** 24-hour HH:mm */
  openTime: string;
  /** 24-hour HH:mm. A value at or before openTime spans past midnight. */
  closeTime: string;
};

export type OpeningHoursDay = {
  /** 0 = Sunday, 1 = Monday, ... 6 = Saturday (matches Date#getDay). */
  dayOfWeek: number;
  isClosed: boolean;
  is24Hours: boolean;
  periods: OpeningHoursPeriod[];
};

export type PlaceDto = {
  id: string;
  tripId: string;
  name: string;
  description: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  category: string | null;
  imageUrl: string | null;
  timezone: string;
  openingHours: OpeningHoursDay[];
  createdAt: string;
  updatedAt: string;
};

export const DAY_LABELS: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

/** Monday-first display order for the weekly schedule form. */
export const ORDERED_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;
