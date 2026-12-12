import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('@/lib/db/mongoose', () => ({
  connectDB: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('mongoose', () => ({
  default: {
    startSession: vi.fn(),
  },
}));

vi.mock('@/models/Trip', () => ({
  Trip: {
    findOne: vi.fn(),
    findOneAndDelete: vi.fn(),
  },
}));

vi.mock('@/models/Place', () => ({
  Place: {
    deleteMany: vi.fn(),
  },
}));

import mongoose from 'mongoose';
import { Place } from '@/models/Place';
import { Trip } from '@/models/Trip';
import { deleteTrip } from '@/services/trip.service';

type MockedTripModel = {
  findOne: Mock;
  findOneAndDelete: Mock;
};

const tripModel = Trip as unknown as MockedTripModel;
const placeModel = Place as unknown as { deleteMany: Mock };
const mongooseMock = mongoose as unknown as { startSession: Mock };

const USER_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const TRIP_ID = 'bbbbbbbbbbbbbbbbbbbbbbbb';

function makeTripDoc() {
  return {
    _id: { toString: () => TRIP_ID },
    userId: USER_ID,
    name: 'Vrindavan trip',
    destination: 'Vrindavan',
    description: null,
    status: 'upcoming',
    startDate: null,
    endDate: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('deleteTrip cascade', () => {
  it('deletes the trip and its places inside a transaction', async () => {
    const tripDoc = makeTripDoc();
    const session = {
      withTransaction: vi.fn(async (callback: () => Promise<void>) => callback()),
      endSession: vi.fn().mockResolvedValue(undefined),
    };
    const tripQuery = { session: vi.fn().mockResolvedValue(tripDoc) };
    const placeQuery = { session: vi.fn().mockResolvedValue(undefined) };

    mongooseMock.startSession.mockResolvedValue(session);
    tripModel.findOneAndDelete.mockReturnValue(tripQuery);
    placeModel.deleteMany.mockReturnValue(placeQuery);

    const result = await deleteTrip(USER_ID, TRIP_ID);

    expect(tripModel.findOneAndDelete).toHaveBeenCalledWith({
      _id: TRIP_ID,
      userId: USER_ID,
    });
    expect(tripQuery.session).toHaveBeenCalledWith(session);
    expect(placeModel.deleteMany).toHaveBeenCalledWith({
      tripId: tripDoc._id,
      userId: USER_ID,
    });
    expect(placeQuery.session).toHaveBeenCalledWith(session);
    expect(session.endSession).toHaveBeenCalledOnce();
    expect(result?.id).toBe(TRIP_ID);
  });

  it('does not delete places when the trip is not owned by the user', async () => {
    const session = {
      withTransaction: vi.fn(async (callback: () => Promise<void>) => callback()),
      endSession: vi.fn().mockResolvedValue(undefined),
    };

    mongooseMock.startSession.mockResolvedValue(session);
    tripModel.findOneAndDelete.mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    });

    const result = await deleteTrip(USER_ID, TRIP_ID);

    expect(result).toBeNull();
    expect(placeModel.deleteMany).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  it('falls back to ordered cleanup when transactions are unsupported', async () => {
    const tripDoc = makeTripDoc();
    const session = {
      withTransaction: vi
        .fn()
        .mockRejectedValue(
          new Error(
            'Transaction numbers are only allowed on a replica set member or mongos'
          )
        ),
      endSession: vi.fn().mockResolvedValue(undefined),
    };

    mongooseMock.startSession.mockResolvedValue(session);
    tripModel.findOne.mockResolvedValue(tripDoc);
    placeModel.deleteMany.mockResolvedValue(undefined);
    tripModel.findOneAndDelete.mockResolvedValue(tripDoc);

    const result = await deleteTrip(USER_ID, TRIP_ID);

    expect(result?.id).toBe(TRIP_ID);
    expect(tripModel.findOne).toHaveBeenCalledWith({
      _id: TRIP_ID,
      userId: USER_ID,
    });
    expect(placeModel.deleteMany).toHaveBeenCalledWith({
      tripId: tripDoc._id,
      userId: USER_ID,
    });

    const placeDeleteOrder = placeModel.deleteMany.mock.invocationCallOrder[0];
    const tripDeleteOrder =
      tripModel.findOneAndDelete.mock.invocationCallOrder[0];

    expect(placeDeleteOrder).toBeLessThan(tripDeleteOrder);
  });

  it('does not fall back when an unexpected transaction error occurs', async () => {
    const session = {
      withTransaction: vi.fn().mockRejectedValue(new Error('boom')),
      endSession: vi.fn().mockResolvedValue(undefined),
    };

    mongooseMock.startSession.mockResolvedValue(session);

    await expect(deleteTrip(USER_ID, TRIP_ID)).rejects.toThrow('boom');
    expect(placeModel.deleteMany).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });
});
