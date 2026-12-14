import { z } from 'zod';
import { isValidIanaTimezone } from '@/features/trip-places/lib/timezone';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const TIME_MESSAGE = 'Use 24-hour time in HH:mm format.';

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function coordinateField(
  label: string,
  min: number,
  max: number
) {
  return z
    .union([z.string(), z.number()], {
      error: `${label} is required.`,
    })
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .refine((value) => value !== '', `${label} is required.`)
    .transform((value) => (typeof value === 'number' ? value : Number(value)))
    .refine((value) => Number.isFinite(value), `${label} must be a number.`)
    .refine(
      (value) => value >= min && value <= max,
      `${label} must be between ${min} and ${max}.`
    );
}

const timeField = z.string().trim().regex(TIME_PATTERN, TIME_MESSAGE);

type TimePeriod = {
  openTime: string;
  closeTime: string;
};

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);

  return hours * 60 + minutes;
}

function periodSegments(period: TimePeriod): Array<[number, number]> {
  const open = timeToMinutes(period.openTime);
  const close = timeToMinutes(period.closeTime);

  if (close > open) {
    return [[open, close]];
  }

  // Overnight periods span midnight, so split them across the day boundary.
  return [
    [open, 24 * 60],
    [0, close],
  ];
}

function hasOverlappingPeriods(periods: TimePeriod[]): boolean {
  const segments = periods
    .flatMap(periodSegments)
    .sort((left, right) => left[0] - right[0]);
  let previousEnd = -1;

  for (const [start, end] of segments) {
    if (start < previousEnd) {
      return true;
    }

    previousEnd = Math.max(previousEnd, end);
  }

  return false;
}

const openingHoursPeriodSchema = z.object({
  openTime: timeField,
  closeTime: timeField,
});

export const openingHoursDaySchema = z
  .object({
    dayOfWeek: z
      .number()
      .int('Day of week must be a whole number.')
      .min(0, 'Day of week must be between 0 and 6.')
      .max(6, 'Day of week must be between 0 and 6.'),
    isClosed: z.boolean().default(false),
    is24Hours: z.boolean().default(false),
    periods: z
      .array(openingHoursPeriodSchema)
      .max(8, 'A day can contain at most 8 opening periods.')
      .default([]),
  })
  .superRefine((day, context) => {
    if (day.isClosed || day.is24Hours) {
      return;
    }

    if (day.periods.length === 0) {
      context.addIssue({
        code: 'custom',
        message:
          'Add an opening period, mark the day 24 hours, or mark it closed.',
        path: ['periods'],
      });
      return;
    }

    day.periods.forEach((period, index) => {
      if (period.openTime === period.closeTime) {
        context.addIssue({
          code: 'custom',
          message: 'Opening and closing times cannot match.',
          path: ['periods', index, 'closeTime'],
        });
      }
    });

    if (hasOverlappingPeriods(day.periods)) {
      context.addIssue({
        code: 'custom',
        message: 'Opening periods cannot overlap.',
        path: ['periods'],
      });
    }
  });

export const openingHoursSchema = z
  .array(openingHoursDaySchema)
  .max(7, 'A weekly schedule can contain at most 7 days.')
  .superRefine((days, context) => {
    const seenDays = new Set<number>();

    days.forEach((day, index) => {
      if (seenDays.has(day.dayOfWeek)) {
        context.addIssue({
          code: 'custom',
          message: 'Each weekday can only appear once.',
          path: [index, 'dayOfWeek'],
        });
        return;
      }

      seenDays.add(day.dayOfWeek);
    });
  })
  .optional()
  .default([]);

const placeFields = {
  name: z
    .string()
    .trim()
    .min(2, 'Location name must be at least 2 characters.')
    .max(150, 'Location name must be 150 characters or fewer.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be 2000 characters or fewer.')
    .optional()
    .default(''),
  category: z
    .string()
    .trim()
    .max(80, 'Category must be 80 characters or fewer.')
    .optional()
    .default(''),
  address: z
    .string()
    .trim()
    .max(300, 'Address must be 300 characters or fewer.')
    .optional()
    .default(''),
  imageUrl: z
    .string()
    .trim()
    .max(2048, 'Image URL must be 2048 characters or fewer.')
    .optional()
    .default('')
    .refine(
      (value) => value === '' || isHttpUrl(value),
      'Enter a valid http(s) image URL.'
    ),
  latitude: coordinateField('Latitude', -90, 90),
  longitude: coordinateField('Longitude', -180, 180),
  timezone: z
    .string()
    .trim()
    .min(1, 'Timezone is required.')
    .refine(
      isValidIanaTimezone,
      'Enter a valid IANA timezone, for example Asia/Kolkata.'
    ),
  openingHours: openingHoursSchema,
};

export const createPlaceSchema = z.object(placeFields);

export const updatePlaceSchema = z.object(placeFields);

export type CreatePlaceInput = z.infer<typeof createPlaceSchema>;
export type UpdatePlaceInput = z.infer<typeof updatePlaceSchema>;
export type PlaceFormInput = z.input<typeof createPlaceSchema>;
export type OpeningHoursDayInput = z.input<typeof openingHoursDaySchema>;
