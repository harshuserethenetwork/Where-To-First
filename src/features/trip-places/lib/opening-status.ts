import type { OpeningHoursDay, PlaceDto } from '@/types/place';

export type OpeningStatusKind =
  | 'open'
  | 'closed'
  | 'closing-soon'
  | 'opening-soon'
  | 'unavailable';

export type OpeningStatus = {
  kind: OpeningStatusKind;
  /** Whole minutes until the next open/close change, when it is known. */
  minutesUntilChange: number | null;
};

export const OPENING_STATUS_LABELS: Record<OpeningStatusKind, string> = {
  open: 'Open',
  closed: 'Closed',
  'closing-soon': 'Closing soon',
  'opening-soon': 'Opens soon',
  unavailable: 'Hours unavailable',
};

const MINUTES_PER_DAY = 24 * 60;
/** Statuses switch to "soon" within this many minutes of a change. */
export const SOON_WINDOW_MINUTES = 60;
/** How many days ahead to look so a closed place can find its next opening. */
const LOOKAHEAD_DAYS = 7;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(timeZone);

  if (cached) {
    return cached;
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  formatterCache.set(timeZone, formatter);

  return formatter;
}

type LocalTime = {
  dayOfWeek: number;
  minutes: number;
};

function getLocalTime(now: Date, timeZone: string): LocalTime | null {
  try {
    const parts = getFormatter(timeZone).formatToParts(now);
    let dayOfWeek: number | null = null;
    let hour = 0;
    let minute = 0;

    for (const part of parts) {
      if (part.type === 'weekday') {
        dayOfWeek = WEEKDAY_INDEX[part.value] ?? null;
      } else if (part.type === 'hour') {
        hour = Number(part.value) % 24;
      } else if (part.type === 'minute') {
        minute = Number(part.value);
      }
    }

    if (
      dayOfWeek === null ||
      !Number.isFinite(hour) ||
      !Number.isFinite(minute)
    ) {
      return null;
    }

    return { dayOfWeek, minutes: hour * 60 + minute };
  } catch {
    return null;
  }
}

type Interval = {
  /** Minutes relative to the current local midnight. */
  start: number;
  end: number;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function timeToMinutes(time: string): number | null {
  const match = TIME_PATTERN.exec(time);

  if (!match) {
    return null;
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function dayIntervals(
  day: OpeningHoursDay | undefined,
  dayOffset: number
): Interval[] {
  if (!day || day.isClosed) {
    return [];
  }

  const base = dayOffset * MINUTES_PER_DAY;

  if (day.is24Hours) {
    return [{ start: base, end: base + MINUTES_PER_DAY }];
  }

  const intervals: Interval[] = [];

  for (const period of day.periods ?? []) {
    const open = timeToMinutes(period.openTime);
    const close = timeToMinutes(period.closeTime);

    if (open === null || close === null || open === close) {
      continue;
    }

    if (close > open) {
      intervals.push({ start: base + open, end: base + close });
    } else {
      // Overnight periods run past midnight into the following day.
      intervals.push({
        start: base + open,
        end: base + MINUTES_PER_DAY + close,
      });
    }
  }

  return intervals;
}

function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((left, right) => left.start - right.start);
  const merged: Interval[] = [];

  for (const interval of sorted) {
    const last = merged[merged.length - 1];

    if (last && interval.start <= last.end) {
      last.end = Math.max(last.end, interval.end);
    } else {
      merged.push({ ...interval });
    }
  }

  return merged;
}

function normalizeWeekday(dayOfWeek: number): number {
  return ((dayOfWeek % 7) + 7) % 7;
}

export function getOpeningStatus(
  place: Pick<PlaceDto, 'timezone' | 'openingHours'>,
  now: Date
): OpeningStatus {
  if (!place.openingHours || place.openingHours.length === 0) {
    return { kind: 'unavailable', minutesUntilChange: null };
  }

  const localTime = getLocalTime(now, place.timezone);

  if (!localTime) {
    return { kind: 'unavailable', minutesUntilChange: null };
  }

  const byDay = new Map(
    place.openingHours.map((day) => [day.dayOfWeek, day])
  );
  const intervals: Interval[] = [];

  for (let offset = -1; offset <= LOOKAHEAD_DAYS; offset += 1) {
    const dayOfWeek = normalizeWeekday(localTime.dayOfWeek + offset);

    intervals.push(...dayIntervals(byDay.get(dayOfWeek), offset));
  }

  const merged = mergeIntervals(intervals);
  const nowMinutes = localTime.minutes;
  const current = merged.find(
    (interval) =>
      interval.start <= nowMinutes && nowMinutes < interval.end
  );

  if (current) {
    const minutesUntilChange = current.end - nowMinutes;

    if (minutesUntilChange <= SOON_WINDOW_MINUTES) {
      return { kind: 'closing-soon', minutesUntilChange };
    }

    return { kind: 'open', minutesUntilChange };
  }

  const next = merged.find((interval) => interval.start > nowMinutes);

  if (!next) {
    return { kind: 'closed', minutesUntilChange: null };
  }

  const minutesUntilChange = next.start - nowMinutes;

  if (minutesUntilChange <= SOON_WINDOW_MINUTES) {
    return { kind: 'opening-soon', minutesUntilChange };
  }

  return { kind: 'closed', minutesUntilChange };
}

export function formatOpeningStatusDetail(
  status: OpeningStatus
): string | null {
  if (
    status.minutesUntilChange === null ||
    (status.kind !== 'closing-soon' && status.kind !== 'opening-soon')
  ) {
    return null;
  }

  const minutes = status.minutesUntilChange;

  if (minutes < 1) {
    return null;
  }

  return status.kind === 'closing-soon'
    ? `Closes in ${minutes} min`
    : `Opens in ${minutes} min`;
}
