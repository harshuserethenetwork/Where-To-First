import { describe, expect, it } from 'vitest';
import {
  formatDistanceKm,
  haversineDistanceKm,
  rankPlacesByDistance,
} from '@/features/trip-places/lib/distance';
import type { PlaceDto } from '@/types/place';

function makePlace(
  id: string,
  latitude: number,
  longitude: number
): PlaceDto {
  return {
    id,
    tripId: 'cccccccccccccccccccccccc',
    name: `Place ${id}`,
    description: null,
    latitude,
    longitude,
    address: null,
    category: null,
    imageUrl: null,
    timezone: 'Asia/Kolkata',
    openingHours: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const VRINDAVAN = { latitude: 27.582, longitude: 77.7 };

describe('haversineDistanceKm', () => {
  it('returns zero for the same coordinate', () => {
    expect(haversineDistanceKm(VRINDAVAN, VRINDAVAN)).toBe(0);
  });

  it('matches one degree of longitude at the equator', () => {
    expect(
      haversineDistanceKm(
        { latitude: 0, longitude: 0 },
        { latitude: 0, longitude: 1 }
      )
    ).toBeCloseTo(111.1949, 3);
  });

  it('matches half the Earth circumference for antipodal points', () => {
    expect(
      haversineDistanceKm(
        { latitude: 0, longitude: 0 },
        { latitude: 0, longitude: 180 }
      )
    ).toBeCloseTo(20015.09, 1);
  });

  it('matches a known city pair within a reasonable tolerance', () => {
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const paris = { latitude: 48.8566, longitude: 2.3522 };
    const distance = haversineDistanceKm(london, paris);

    expect(distance).toBeGreaterThan(343);
    expect(distance).toBeLessThan(345);
  });
});

describe('rankPlacesByDistance', () => {
  it('orders places nearest-first and includes each distance', () => {
    const near = makePlace('near', 27.582, 77.7);
    const mathura = makePlace('mathura', 27.4924, 77.6737);
    const delhi = makePlace('delhi', 28.6139, 77.209);

    const ranked = rankPlacesByDistance([delhi, mathura, near], VRINDAVAN);

    expect(ranked.map((entry) => entry.place.id)).toEqual([
      'near',
      'mathura',
      'delhi',
    ]);
    expect(ranked[0].distanceKm).toBe(0);
    expect(ranked[0].distanceKm).toBeLessThan(ranked[1].distanceKm);
    expect(ranked[1].distanceKm).toBeLessThan(ranked[2].distanceKm);
  });

  it('does not mutate the input order', () => {
    const places = [
      makePlace('far', 28.6139, 77.209),
      makePlace('near', 27.582, 77.7),
    ];

    rankPlacesByDistance(places, VRINDAVAN);

    expect(places.map((place) => place.id)).toEqual(['far', 'near']);
  });

  it('keeps the caller order for equal distances', () => {
    const first = makePlace('first', 27.58, 77.7);
    const second = makePlace('second', 27.58, 77.7);

    expect(
      rankPlacesByDistance([first, second], VRINDAVAN).map(
        (entry) => entry.place.id
      )
    ).toEqual(['first', 'second']);
    expect(
      rankPlacesByDistance([second, first], VRINDAVAN).map(
        (entry) => entry.place.id
      )
    ).toEqual(['second', 'first']);
  });

  it('returns an empty list for no places', () => {
    expect(rankPlacesByDistance([], VRINDAVAN)).toEqual([]);
  });
});

describe('formatDistanceKm', () => {
  it('formats short distances in metres', () => {
    expect(formatDistanceKm(0)).toBe('0 m');
    expect(formatDistanceKm(0.42)).toBe('420 m');
  });

  it('formats nearby distances with one decimal place', () => {
    expect(formatDistanceKm(1.25)).toBe('1.3 km');
    expect(formatDistanceKm(9.94)).toBe('9.9 km');
  });

  it('formats longer distances as whole kilometres', () => {
    expect(formatDistanceKm(12.4)).toBe('12 km');
  });

  it('rejects invalid distances', () => {
    expect(formatDistanceKm(Number.NaN)).toBe('Distance unavailable');
    expect(formatDistanceKm(-1)).toBe('Distance unavailable');
  });
});
