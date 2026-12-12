import 'server-only';
import { connectDB } from '@/lib/db/mongoose';
import { AppError } from '@/lib/errors/app-error';
import { Place, type PlaceDocument } from '@/models/Place';
import { Trip } from '@/models/Trip';
import type {
  CreatePlaceInput,
  UpdatePlaceInput,
} from '@/features/trip-places/validations/place';
import type { OpeningHoursDay, PlaceDto } from '@/types/place';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

function isValidObjectId(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value);
}

function tripNotFoundError(): AppError {
  return new AppError('TRIP_NOT_FOUND', 'Trip not found.', { statusCode: 404 });
}

function nullableText(value: string): string | null {
  const trimmed = value.trim();

  return trimmed === '' ? null : trimmed;
}

function toOpeningHoursDay(day: OpeningHoursDay): OpeningHoursDay {
  return {
    dayOfWeek: day.dayOfWeek,
    isClosed: day.isClosed,
    openTime: day.isClosed ? null : day.openTime ?? null,
    closeTime: day.isClosed ? null : day.closeTime ?? null,
  };
}

function toPlaceDto(place: PlaceDocument): PlaceDto {
  return {
    id: place._id.toString(),
    tripId: place.tripId.toString(),
    name: place.name,
    description: place.description ?? null,
    latitude: place.latitude,
    longitude: place.longitude,
    address: place.address ?? null,
    category: place.category ?? null,
    imageUrl: place.imageUrl ?? null,
    timezone: place.timezone,
    openingHours: (place.openingHours ?? []).map(toOpeningHoursDay),
    createdAt: place.createdAt.toISOString(),
    updatedAt: place.updatedAt.toISOString(),
  };
}

function toPlaceFields(input: CreatePlaceInput | UpdatePlaceInput) {
  return {
    name: input.name,
    description: nullableText(input.description),
    latitude: input.latitude,
    longitude: input.longitude,
    address: nullableText(input.address),
    category: nullableText(input.category),
    imageUrl: nullableText(input.imageUrl),
    timezone: input.timezone,
    openingHours: [...input.openingHours]
      .sort((left, right) => left.dayOfWeek - right.dayOfWeek)
      .map((day) => ({
        dayOfWeek: day.dayOfWeek,
        isClosed: day.isClosed,
        openTime: day.isClosed ? null : nullableText(day.openTime),
        closeTime: day.isClosed ? null : nullableText(day.closeTime),
      })),
  };
}

async function assertTripOwned(userId: string, tripId: string): Promise<void> {
  const trip = await Trip.exists({ _id: tripId, userId });

  if (!trip) {
    throw tripNotFoundError();
  }
}

export async function listPlaces(
  userId: string,
  tripId: string
): Promise<PlaceDto[] | null> {
  if (!isValidObjectId(tripId)) {
    return null;
  }

  await connectDB();

  const trip = await Trip.exists({ _id: tripId, userId });

  if (!trip) {
    return null;
  }

  const places = await Place.find({ tripId, userId }).sort({ createdAt: -1 });

  return places.map(toPlaceDto);
}

export async function createPlace(
  userId: string,
  tripId: string,
  input: CreatePlaceInput
): Promise<PlaceDto> {
  if (!isValidObjectId(tripId)) {
    throw tripNotFoundError();
  }

  await connectDB();
  await assertTripOwned(userId, tripId);

  const place = await Place.create({
    ...toPlaceFields(input),
    userId,
    tripId,
  });

  return toPlaceDto(place);
}

export async function getPlace(
  userId: string,
  placeId: string
): Promise<PlaceDto | null> {
  if (!isValidObjectId(placeId)) {
    return null;
  }

  await connectDB();

  const place = await Place.findOne({ _id: placeId, userId });

  return place ? toPlaceDto(place) : null;
}

export async function updatePlace(
  userId: string,
  placeId: string,
  input: UpdatePlaceInput
): Promise<PlaceDto | null> {
  if (!isValidObjectId(placeId)) {
    return null;
  }

  await connectDB();

  const place = await Place.findOneAndUpdate(
    { _id: placeId, userId },
    { $set: toPlaceFields(input) },
    { new: true, runValidators: true }
  );

  return place ? toPlaceDto(place) : null;
}

export async function deletePlace(
  userId: string,
  placeId: string
): Promise<PlaceDto | null> {
  if (!isValidObjectId(placeId)) {
    return null;
  }

  await connectDB();

  const place = await Place.findOneAndDelete({ _id: placeId, userId });

  return place ? toPlaceDto(place) : null;
}
