import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('@/lib/db/mongoose', () => ({
  connectDB: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/models/Place', () => ({
  Place: {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    findOneAndUpdate: vi.fn(),
    findOneAndDelete: vi.fn(),
  },
}));

vi.mock('@/models/Trip', () => ({
  Trip: {
    exists: vi.fn(),
  },
}));

import { Place } from '@/models/Place';
import { Trip } from '@/models/Trip';
import {
  createPlace,
  deletePlace,
  getPlace,
  listPlaces,
  updatePlace,
} from '@/services/place.service';
import type { CreatePlaceInput } from '@/features/trip-places/validations/place';

type MockedPlaceModel = {
  find: Mock;
  findOne: Mock;
  create: Mock;
  findOneAndUpdate: Mock;
  findOneAndDelete: Mock;
};

type MockedTripModel = {
  exists: Mock;
};

const placeModel = Place as unknown as MockedPlaceModel;
const tripModel = Trip as unknown as MockedTripModel;

const USER_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const OTHER_USER_ID = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const TRIP_ID = 'cccccccccccccccccccccccc';
const PLACE_ID = 'dddddddddddddddddddddddd';
const INVALID_ID = 'not-an-object-id';

function makePlaceDoc(overrides: Record<string, unknown> = {}) {
  return {
    _id: { toString: () => PLACE_ID },
    tripId: { toString: () => TRIP_ID },
    userId: USER_ID,
    name: 'Prem Mandir',
    description: 'A large temple complex.',
    latitude: 27.582,
    longitude: 77.7,
    address: 'Vrindavan',
    category: 'Temple',
    imageUrl: null,
    timezone: 'Asia/Kolkata',
    openingHours: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    ...overrides,
  };
}

const validInput: CreatePlaceInput = {
  name: 'Prem Mandir',
  description: '',
  category: '',
  address: '',
  imageUrl: '',
  latitude: 27.582,
  longitude: 77.7,
  timezone: 'Asia/Kolkata',
  openingHours: [
    {
      dayOfWeek: 1,
      isClosed: false,
      is24Hours: false,
      periods: [{ openTime: '08:30', closeTime: '20:00' }],
    },
    {
      dayOfWeek: 2,
      isClosed: true,
      is24Hours: false,
      periods: [],
    },
  ],
};

function sortableQuery(value: unknown) {
  return { sort: vi.fn().mockResolvedValue(value) };
}

beforeEach(() => {
  vi.clearAllMocks();
  tripModel.exists.mockResolvedValue({ _id: TRIP_ID });
});

describe('listPlaces', () => {
  it('returns null for an invalid trip id without querying the database', async () => {
    const result = await listPlaces(USER_ID, INVALID_ID);

    expect(result).toBeNull();
    expect(tripModel.exists).not.toHaveBeenCalled();
  });

  it("returns null for another user's trip", async () => {
    tripModel.exists.mockResolvedValue(null);

    const result = await listPlaces(OTHER_USER_ID, TRIP_ID);

    expect(result).toBeNull();
    expect(tripModel.exists).toHaveBeenCalledWith({
      _id: TRIP_ID,
      userId: OTHER_USER_ID,
    });
    expect(placeModel.find).not.toHaveBeenCalled();
  });

  it('returns places scoped to the trip and user', async () => {
    placeModel.find.mockReturnValue(sortableQuery([makePlaceDoc()]));

    const result = await listPlaces(USER_ID, TRIP_ID);

    expect(placeModel.find).toHaveBeenCalledWith({
      tripId: TRIP_ID,
      userId: USER_ID,
    });
    expect(result).toHaveLength(1);
    expect(result?.[0]).toMatchObject({
      id: PLACE_ID,
      tripId: TRIP_ID,
      name: 'Prem Mandir',
      timezone: 'Asia/Kolkata',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('returns an empty list when the owned trip has no places', async () => {
    placeModel.find.mockReturnValue(sortableQuery([]));

    const result = await listPlaces(USER_ID, TRIP_ID);

    expect(result).toEqual([]);
  });

  it('normalizes legacy single-period schedules into periods', async () => {
    placeModel.find.mockReturnValue(
      sortableQuery([
        makePlaceDoc({
          openingHours: [
            {
              dayOfWeek: 1,
              isClosed: false,
              openTime: '08:30',
              closeTime: '20:00',
            },
          ],
        }),
      ])
    );

    const result = await listPlaces(USER_ID, TRIP_ID);

    expect(result?.[0].openingHours).toEqual([
      {
        dayOfWeek: 1,
        isClosed: false,
        is24Hours: false,
        periods: [{ openTime: '08:30', closeTime: '20:00' }],
      },
    ]);
  });

  it('keeps 24-hour days without periods', async () => {
    placeModel.find.mockReturnValue(
      sortableQuery([
        makePlaceDoc({
          openingHours: [
            {
              dayOfWeek: 1,
              isClosed: false,
              is24Hours: true,
              periods: [],
            },
          ],
        }),
      ])
    );

    const result = await listPlaces(USER_ID, TRIP_ID);

    expect(result?.[0].openingHours).toEqual([
      {
        dayOfWeek: 1,
        isClosed: false,
        is24Hours: true,
        periods: [],
      },
    ]);
  });
});

describe('createPlace', () => {
  it('throws when the trip does not belong to the user', async () => {
    tripModel.exists.mockResolvedValue(null);

    await expect(createPlace(OTHER_USER_ID, TRIP_ID, validInput)).rejects.toMatchObject({
      code: 'TRIP_NOT_FOUND',
      statusCode: 404,
    });
    expect(placeModel.create).not.toHaveBeenCalled();
  });

  it('throws when the trip id is malformed', async () => {
    await expect(createPlace(USER_ID, INVALID_ID, validInput)).rejects.toMatchObject({
      code: 'TRIP_NOT_FOUND',
      statusCode: 404,
    });
    expect(placeModel.create).not.toHaveBeenCalled();
  });

  it('creates a place for the authenticated user and owned trip', async () => {
    placeModel.create.mockResolvedValue(makePlaceDoc());

    const result = await createPlace(USER_ID, TRIP_ID, validInput);

    expect(tripModel.exists).toHaveBeenCalledWith({
      _id: TRIP_ID,
      userId: USER_ID,
    });
    expect(placeModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: USER_ID,
        tripId: TRIP_ID,
        name: 'Prem Mandir',
        description: null,
        category: null,
        address: null,
        imageUrl: null,
        latitude: 27.582,
        longitude: 77.7,
        timezone: 'Asia/Kolkata',
      })
    );
    expect(result.id).toBe(PLACE_ID);
  });
});

describe('getPlace', () => {
  it('returns null for an invalid id', async () => {
    expect(await getPlace(USER_ID, INVALID_ID)).toBeNull();
    expect(placeModel.findOne).not.toHaveBeenCalled();
  });

  it('queries with both the place id and the session user id', async () => {
    placeModel.findOne.mockResolvedValue(makePlaceDoc());

    const result = await getPlace(USER_ID, PLACE_ID);

    expect(placeModel.findOne).toHaveBeenCalledWith({
      _id: PLACE_ID,
      userId: USER_ID,
    });
    expect(result?.id).toBe(PLACE_ID);
  });

  it("returns null for another user's place", async () => {
    placeModel.findOne.mockResolvedValue(null);

    expect(await getPlace(OTHER_USER_ID, PLACE_ID)).toBeNull();
  });
});

describe('updatePlace', () => {
  it("returns null instead of updating another user's place", async () => {
    placeModel.findOneAndUpdate.mockResolvedValue(null);

    const result = await updatePlace(OTHER_USER_ID, PLACE_ID, validInput);

    expect(result).toBeNull();
    expect(placeModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: PLACE_ID, userId: OTHER_USER_ID },
      expect.any(Object),
      { new: true, runValidators: true }
    );
  });

  it('updates an owned place and normalizes optional fields', async () => {
    placeModel.findOneAndUpdate.mockResolvedValue(makePlaceDoc());

    const result = await updatePlace(USER_ID, PLACE_ID, validInput);

    const [, update] = placeModel.findOneAndUpdate.mock.calls[0] as [
      unknown,
      { $set: Record<string, unknown> },
      unknown,
    ];

    expect(update.$set.description).toBeNull();
    expect(update.$set.openingHours).toEqual([
      {
        dayOfWeek: 1,
        isClosed: false,
        is24Hours: false,
        periods: [{ openTime: '08:30', closeTime: '20:00' }],
        openTime: null,
        closeTime: null,
      },
      {
        dayOfWeek: 2,
        isClosed: true,
        is24Hours: false,
        periods: [],
        openTime: null,
        closeTime: null,
      },
    ]);
    expect(result?.id).toBe(PLACE_ID);
  });

  it('returns null for a malformed place id', async () => {
    expect(await updatePlace(USER_ID, INVALID_ID, validInput)).toBeNull();
  });
});

describe('deletePlace', () => {
  it("returns null instead of deleting another user's place", async () => {
    placeModel.findOneAndDelete.mockResolvedValue(null);

    const result = await deletePlace(OTHER_USER_ID, PLACE_ID);

    expect(result).toBeNull();
    expect(placeModel.findOneAndDelete).toHaveBeenCalledWith({
      _id: PLACE_ID,
      userId: OTHER_USER_ID,
    });
  });

  it('deletes an owned place', async () => {
    placeModel.findOneAndDelete.mockResolvedValue(makePlaceDoc());

    const result = await deletePlace(USER_ID, PLACE_ID);

    expect(placeModel.findOneAndDelete).toHaveBeenCalledWith({
      _id: PLACE_ID,
      userId: USER_ID,
    });
    expect(result?.id).toBe(PLACE_ID);
  });

  it('returns null for a malformed place id', async () => {
    expect(await deletePlace(USER_ID, INVALID_ID)).toBeNull();
  });
});
