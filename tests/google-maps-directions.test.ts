import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsDirectionsUrl,
  DEFAULT_TRAVEL_MODE,
  formatCoordinate,
  formatCoordinatePair,
  TRAVEL_MODE_OPTIONS,
  type TravelMode,
} from '@/features/trip-places/lib/google-maps-directions';

const DESTINATION = { latitude: 27.582, longitude: 77.7 };
const ORIGIN = { latitude: 28.6139, longitude: 77.209 };

function buildUrl(
  overrides: Partial<Parameters<typeof buildGoogleMapsDirectionsUrl>[0]> = {}
): URL {
  const result = buildGoogleMapsDirectionsUrl({
    destination: DESTINATION,
    ...overrides,
  });

  expect(result).not.toBeNull();

  return new URL(result as string);
}

describe('buildGoogleMapsDirectionsUrl', () => {
  it('builds a destination-only URL with driving as the default', () => {
    const url = buildUrl();

    expect(`${url.origin}${url.pathname}`).toBe(
      'https://www.google.com/maps/dir/'
    );
    expect(url.searchParams.get('api')).toBe('1');
    expect(url.searchParams.get('destination')).toBe('27.582,77.7');
    expect(url.searchParams.get('origin')).toBeNull();
    expect(url.searchParams.get('travelmode')).toBe(DEFAULT_TRAVEL_MODE);
    expect(url.searchParams.has('key')).toBe(false);
  });

  it('includes the origin when coordinates are available', () => {
    const url = buildUrl({ origin: ORIGIN });

    expect(url.searchParams.get('origin')).toBe('28.6139,77.209');
  });

  it.each(TRAVEL_MODE_OPTIONS.map((option) => option.value))(
    'includes the %s travel mode',
    (mode: TravelMode) => {
      expect(buildUrl({ travelMode: mode }).searchParams.get('travelmode')).toBe(
        mode
      );
    }
  );

  it('omits an invalid origin instead of blocking directions', () => {
    const url = buildUrl({ origin: { latitude: 100, longitude: 0 } });

    expect(url.searchParams.get('origin')).toBeNull();
    expect(url.searchParams.get('destination')).toBe('27.582,77.7');
  });

  it('omits a non-finite origin', () => {
    const url = buildUrl({ origin: { latitude: Number.NaN, longitude: 77.7 } });

    expect(url.searchParams.get('origin')).toBeNull();
  });

  it('returns null for an invalid destination', () => {
    expect(
      buildGoogleMapsDirectionsUrl({
        destination: { latitude: 91, longitude: 77.7 },
      })
    ).toBeNull();
    expect(
      buildGoogleMapsDirectionsUrl({
        destination: { latitude: 27.582, longitude: -181 },
      })
    ).toBeNull();
    expect(
      buildGoogleMapsDirectionsUrl({
        destination: { latitude: Number.NaN, longitude: 77.7 },
      })
    ).toBeNull();
  });

  it('rounds coordinates to six decimals', () => {
    const url = buildUrl({
      destination: { latitude: 27.582123456, longitude: 77.7000001 },
    });

    expect(url.searchParams.get('destination')).toBe('27.582123,77.7');
  });

  it('percent-encodes the coordinate separator in the raw URL', () => {
    const result = buildGoogleMapsDirectionsUrl({
      destination: DESTINATION,
    });

    expect(result).toContain('destination=27.582%2C77.7');
  });
});

describe('formatCoordinate', () => {
  it('trims trailing zeros and handles negative zero', () => {
    expect(formatCoordinate(27.582)).toBe('27.582');
    expect(formatCoordinate(27.582123456)).toBe('27.582123');
    expect(formatCoordinate(-0)).toBe('0');
  });

  it('formats a coordinate pair without spaces for URLs', () => {
    expect(formatCoordinatePair(DESTINATION)).toBe('27.582,77.7');
  });
});
