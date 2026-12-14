import 'server-only';
import {
  model,
  models,
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from 'mongoose';
import type { OpeningHoursPeriod } from '@/types/place';

export interface OpeningHoursDayRecord {
  dayOfWeek: number;
  isClosed: boolean;
  is24Hours?: boolean;
  periods?: OpeningHoursPeriod[];
  /** Legacy single-period fields kept for previously stored documents. */
  openTime?: string | null;
  closeTime?: string | null;
}

export interface Place {
  userId: Types.ObjectId;
  tripId: Types.ObjectId;
  name: string;
  description?: string | null;
  latitude: number;
  longitude: number;
  address?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  timezone: string;
  openingHours: OpeningHoursDayRecord[];
  createdAt: Date;
  updatedAt: Date;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);

  return hours * 60 + minutes;
}

function hasOverlappingPeriods(periods: OpeningHoursPeriod[]): boolean {
  const segments = periods
    .flatMap((period): Array<[number, number]> => {
      const open = timeToMinutes(period.openTime);
      const close = timeToMinutes(period.closeTime);

      return close > open
        ? [[open, close]]
        : [
            [open, 24 * 60],
            [0, close],
          ];
    })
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

const openingHoursPeriodSchema = new Schema<OpeningHoursPeriod>(
  {
    openTime: {
      type: String,
      required: true,
      match: [TIME_PATTERN, 'Opening time must use 24-hour HH:mm format.'],
    },
    closeTime: {
      type: String,
      required: true,
      match: [TIME_PATTERN, 'Closing time must use 24-hour HH:mm format.'],
    },
  },
  {
    _id: false,
  }
);

const openingHoursDaySchema = new Schema<OpeningHoursDayRecord>(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },
    isClosed: {
      type: Boolean,
      required: true,
      default: false,
    },
    is24Hours: {
      type: Boolean,
      default: false,
    },
    periods: {
      type: [openingHoursPeriodSchema],
      default: [],
    },
    openTime: {
      type: String,
      default: null,
      match: [TIME_PATTERN, 'Opening time must use 24-hour HH:mm format.'],
    },
    closeTime: {
      type: String,
      default: null,
      match: [TIME_PATTERN, 'Closing time must use 24-hour HH:mm format.'],
    },
  },
  {
    _id: false,
  }
);

const placeSchema = new Schema<Place>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: null,
    },
    timezone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    openingHours: {
      type: [openingHoursDaySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

placeSchema.index({ tripId: 1, userId: 1 });
placeSchema.index({ userId: 1, createdAt: -1 });
placeSchema.index({ tripId: 1, name: 1 });

placeSchema.pre('validate', function validateOpeningHours() {
  const seenDays = new Set<number>();

  for (const day of this.openingHours ?? []) {
    if (seenDays.has(day.dayOfWeek)) {
      this.invalidate('openingHours', 'Each weekday can only appear once.');
      break;
    }

    seenDays.add(day.dayOfWeek);

    if (day.isClosed || day.is24Hours) {
      continue;
    }

    const storedPeriods = (day.periods ?? []).filter(
      (period) => period.openTime && period.closeTime
    );
    const periods: OpeningHoursPeriod[] = storedPeriods.length
      ? storedPeriods
      : day.openTime && day.closeTime
        ? [{ openTime: day.openTime, closeTime: day.closeTime }]
        : [];

    if (periods.length === 0) {
      this.invalidate(
        'openingHours',
        'Each open day needs an opening period, 24 hours, or a closed marker.'
      );
      continue;
    }

    for (const period of periods) {
      if (!TIME_PATTERN.test(period.openTime)) {
        this.invalidate(
          'openingHours',
          'Opening time must use 24-hour HH:mm format.'
        );
      }

      if (!TIME_PATTERN.test(period.closeTime)) {
        this.invalidate(
          'openingHours',
          'Closing time must use 24-hour HH:mm format.'
        );
      }

      if (period.openTime === period.closeTime) {
        this.invalidate(
          'openingHours',
          'Opening and closing times cannot match.'
        );
      }
    }

    if (hasOverlappingPeriods(periods)) {
      this.invalidate('openingHours', 'Opening periods cannot overlap.');
    }
  }
});

export type PlaceDocument = HydratedDocument<Place>;
export type PlaceModel = Model<Place>;

export const Place: PlaceModel =
  (models.Place as PlaceModel | undefined) ?? model<Place>('Place', placeSchema);
