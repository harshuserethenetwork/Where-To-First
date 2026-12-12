import 'server-only';
import {
  model,
  models,
  Schema,
  type HydratedDocument,
  type Model,
  type Types,
} from 'mongoose';
import type { OpeningHoursDay } from '@/types/place';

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
  openingHours: OpeningHoursDay[];
  createdAt: Date;
  updatedAt: Date;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const openingHoursDaySchema = new Schema<OpeningHoursDay>(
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

    if (day.isClosed) {
      continue;
    }

    if (!day.openTime || !TIME_PATTERN.test(day.openTime)) {
      this.invalidate('openingHours', 'Opening time is required for open days.');
    }

    if (!day.closeTime || !TIME_PATTERN.test(day.closeTime)) {
      this.invalidate('openingHours', 'Closing time is required for open days.');
    }
  }
});

export type PlaceDocument = HydratedDocument<Place>;
export type PlaceModel = Model<Place>;

export const Place: PlaceModel =
  (models.Place as PlaceModel | undefined) ?? model<Place>('Place', placeSchema);
