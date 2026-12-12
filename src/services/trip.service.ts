import 'server-only';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db/mongoose';
import { logger } from '@/lib/logger';
import { Place } from '@/models/Place';
import { Trip, type TripDocument } from '@/models/Trip';
import type { CreateTripInput, UpdateTripInput } from '@/features/trips/validations/trip';
import type { TripDto, TripStatus } from '@/types/trip';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

function isValidTripId(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value);
}

function parseDateOnly(value: string): Date | null {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

function toTripDto(trip: TripDocument): TripDto {
  return {
    id: trip._id.toString(),
    name: trip.name,
    destination: trip.destination,
    description: trip.description ?? null,
    status: trip.status as TripStatus,
    startDate: trip.startDate ? trip.startDate.toISOString() : null,
    endDate: trip.endDate ? trip.endDate.toISOString() : null,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
  };
}

function toTripFields(input: CreateTripInput | UpdateTripInput) {
  return {
    name: input.name,
    destination: input.destination,
    description: input.description || null,
    status: input.status,
    startDate: parseDateOnly(input.startDate),
    endDate: parseDateOnly(input.endDate),
  };
}

export async function listTrips(userId: string): Promise<TripDto[]> {
  await connectDB();

  const trips = await Trip.find({ userId }).sort({ createdAt: -1 });

  return trips.map(toTripDto);
}

export async function getTripById(
  userId: string,
  tripId: string
): Promise<TripDto | null> {
  if (!isValidTripId(tripId)) {
    return null;
  }

  await connectDB();

  const trip = await Trip.findOne({ _id: tripId, userId });

  return trip ? toTripDto(trip) : null;
}

export async function createTrip(
  userId: string,
  input: CreateTripInput
): Promise<TripDto> {
  await connectDB();

  const trip = await Trip.create({
    userId,
    ...toTripFields(input),
  });

  return toTripDto(trip);
}

export async function updateTrip(
  userId: string,
  tripId: string,
  input: UpdateTripInput
): Promise<TripDto | null> {
  if (!isValidTripId(tripId)) {
    return null;
  }

  await connectDB();

  const trip = await Trip.findOneAndUpdate(
    { _id: tripId, userId },
    { $set: toTripFields(input) },
    { new: true, runValidators: true }
  );

  return trip ? toTripDto(trip) : null;
}

export async function deleteTrip(
  userId: string,
  tripId: string
): Promise<TripDto | null> {
  if (!isValidTripId(tripId)) {
    return null;
  }

  await connectDB();

  try {
    return await deleteTripInTransaction(userId, tripId);
  } catch (error) {
    if (!isTransactionUnsupportedError(error)) {
      throw error;
    }

    logger.warn(
      'MongoDB transactions are unavailable; falling back to ordered place cleanup.',
      { tripId }
    );

    return deleteTripWithFallback(userId, tripId);
  }
}

async function deleteTripInTransaction(
  userId: string,
  tripId: string
): Promise<TripDto | null> {
  const session = await mongoose.startSession();

  try {
    let deletedTrip: TripDocument | null = null;

    await session.withTransaction(async () => {
      deletedTrip = await Trip.findOneAndDelete({
        _id: tripId,
        userId,
      }).session(session);

      if (deletedTrip) {
        await Place.deleteMany({
          tripId: deletedTrip._id,
          userId,
        }).session(session);
      }
    });

    return deletedTrip ? toTripDto(deletedTrip) : null;
  } finally {
    await session.endSession();
  }
}

/**
 * Fallback for deployments without transaction support (for example a
 * standalone MongoDB instance in local development). Places are deleted first
 * so a partially completed operation can never leave orphaned place records.
 * The only residual risk is losing places if the trip delete itself fails.
 */
async function deleteTripWithFallback(
  userId: string,
  tripId: string
): Promise<TripDto | null> {
  const existingTrip = await Trip.findOne({ _id: tripId, userId });

  if (!existingTrip) {
    return null;
  }

  await Place.deleteMany({ tripId: existingTrip._id, userId });

  const deletedTrip = await Trip.findOneAndDelete({ _id: tripId, userId });

  return deletedTrip ? toTripDto(deletedTrip) : null;
}

function isTransactionUnsupportedError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return /transaction numbers are only allowed|transaction support is not available|does not support transactions/i.test(
    error.message
  );
}
