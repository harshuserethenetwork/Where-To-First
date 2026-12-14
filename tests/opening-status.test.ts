import { describe, expect, it } from 'vitest';
import {
  formatOpeningStatusDetail,
  getOpeningStatus,
  type OpeningStatus,
} from '@/features/trip-places/lib/opening-status';
import type { OpeningHoursDay, PlaceDto } from '@/types/place';

type StatusPlace = Pick<PlaceDto, 'timezone' | 'openingHours'>;

function makePlace(
  openingHours: OpeningHoursDay[],
  timezone = 'Asia/Kolkata'
): StatusPlace {
  return { timezone, openingHours };
}

function openDay(
  dayOfWeek: number,
  periods: Array<{ openTime: string; closeTime: string }>
): OpeningHoursDay {
  return { dayOfWeek, isClosed: false, is24Hours: false, periods };
}

// Asia/Kolkata is UTC+05:30 and never observes daylight saving time.
// Monday 5 January 2026 local, expressed as UTC:
const MONDAY_10_00 = new Date('2026-01-05T04:30:00.000Z');
const MONDAY_16_30 = new Date('2026-01-05T11:00:00.000Z');
const MONDAY_17_00 = new Date('2026-01-05T11:30:00.000Z');
const MONDAY_09_00 = new Date('2026-01-05T03:30:00.000Z');
const MONDAY_08_30 = new Date('2026-01-05T03:00:00.000Z');
const MONDAY_21_00 = new Date('2026-01-05T15:30:00.000Z');

function statusFor(place: StatusPlace, now: Date): OpeningStatus {
  return getOpeningStatus(place, now);
}

describe('getOpeningStatus', () => {
  it('returns Open inside an opening period', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    const status = statusFor(place, MONDAY_10_00);

    expect(status.kind).toBe('open');
    expect(status.minutesUntilChange).toBe(7 * 60);
  });

  it('treats the opening minute as open', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    expect(statusFor(place, MONDAY_09_00).kind).toBe('open');
  });

  it('treats the closing minute as closed', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    expect(statusFor(place, MONDAY_17_00).kind).toBe('closed');
  });

  it('marks Closing soon within the final 60 minutes', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    const status = statusFor(place, MONDAY_16_30);

    expect(status.kind).toBe('closing-soon');
    expect(status.minutesUntilChange).toBe(30);
    expect(formatOpeningStatusDetail(status)).toBe('Closes in 30 min');
  });

  it('marks Opens soon within the first 60 minutes', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    const status = statusFor(place, MONDAY_08_30);

    expect(status.kind).toBe('opening-soon');
    expect(status.minutesUntilChange).toBe(30);
    expect(formatOpeningStatusDetail(status)).toBe('Opens in 30 min');
  });

  it('returns Closed outside the opening window', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    const status = statusFor(place, MONDAY_21_00);

    expect(status.kind).toBe('closed');
    expect(status.minutesUntilChange).toBeGreaterThan(60);
  });

  it('keeps 24-hour days open without a close timer', () => {
    const place = makePlace([
      { dayOfWeek: 1, isClosed: false, is24Hours: true, periods: [] },
    ]);

    const status = statusFor(place, MONDAY_10_00);

    expect(status.kind).toBe('open');
    expect(status.minutesUntilChange).toBe(14 * 60);
  });

  it('handles overnight periods spanning into the next day', () => {
    const place = makePlace([openDay(1, [{ openTime: '20:00', closeTime: '02:00' }])]);

    // Tuesday 00:30 local.
    const tuesdayEarly = new Date('2026-01-05T19:00:00.000Z');

    expect(statusFor(place, tuesdayEarly).kind).toBe('open');
    expect(statusFor(place, tuesdayEarly).minutesUntilChange).toBe(90);

    // Tuesday 01:30 local is within 60 minutes of the 02:00 close.
    const tuesdayLate = new Date('2026-01-05T20:00:00.000Z');

    expect(statusFor(place, tuesdayLate).kind).toBe('closing-soon');
  });

  it('supports multiple periods within a day', () => {
    const place = makePlace([
      openDay(1, [
        { openTime: '09:00', closeTime: '12:00' },
        { openTime: '14:00', closeTime: '18:00' },
      ]),
    ]);

    // Monday 11:30 local.
    expect(
      statusFor(place, new Date('2026-01-05T06:00:00.000Z')).kind
    ).toBe('closing-soon');

    // Monday 12:30 local sits between periods.
    expect(
      statusFor(place, new Date('2026-01-05T07:00:00.000Z')).kind
    ).toBe('closed');

    // Monday 15:00 local is inside the second period.
    expect(
      statusFor(place, new Date('2026-01-05T09:30:00.000Z')).kind
    ).toBe('open');
  });

  it('treats a missing weekday entry as closed', () => {
    const place = makePlace([openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])]);

    // Wednesday 12:00 local.
    const wednesdayNoon = new Date('2026-01-07T06:30:00.000Z');

    expect(statusFor(place, wednesdayNoon).kind).toBe('closed');
  });

  it('computes status in the place timezone during a DST change', () => {
    // America/New_York springs forward on 8 March 2026 at 02:00.
    const place = makePlace(
      [
        openDay(0, [{ openTime: '03:00', closeTime: '06:00' }]),
      ],
      'America/New_York'
    );

    // 08 March 2026 03:30 EDT is 07:30 UTC.
    const now = new Date('2026-03-08T07:30:00.000Z');

    expect(statusFor(place, now).kind).toBe('open');
  });

  it('returns Hours unavailable for an empty schedule', () => {
    expect(statusFor(makePlace([]), MONDAY_10_00).kind).toBe('unavailable');
  });

  it('returns Hours unavailable for an invalid timezone', () => {
    const place = makePlace(
      [openDay(1, [{ openTime: '09:00', closeTime: '17:00' }])],
      'Mars/Olympus_Mons'
    );

    expect(statusFor(place, MONDAY_10_00).kind).toBe('unavailable');
  });

  it('returns Hours unavailable for unknown status kinds when formatting', () => {
    expect(
      formatOpeningStatusDetail({ kind: 'open', minutesUntilChange: 120 })
    ).toBeNull();
    expect(
      formatOpeningStatusDetail({ kind: 'closed', minutesUntilChange: 120 })
    ).toBeNull();
    expect(
      formatOpeningStatusDetail({ kind: 'unavailable', minutesUntilChange: null })
    ).toBeNull();
  });
});
