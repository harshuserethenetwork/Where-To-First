import type { Coordinates } from '@/features/trip-places/lib/distance';

export type TravelMode = 'driving' | 'walking' | 'bicycling' | 'transit';

export const DEFAULT_TRAVEL_MODE: TravelMode = 'driving';

export const TRAVEL_MODE_OPTIONS: ReadonlyArray<{
  value: TravelMode;
  label: string;
}> = [
  { value: 'driving', label: 'Driving' },
  { value: 'walking', label: 'Walking' },
  { value: 'bicycling', label: 'Bicycling' },
  { value: 'transit', label: 'Transit' },
];

const GOOGLE_MAPS_DIRECTIONS_BASE = 'https://www.google.com/maps/dir/';
const MAX_COORDINATE_DECIMALS = 6;

type DirectionsInput = {
  destination: Coordinates;
  origin?: Coordinates | null;
  travelMode?: TravelMode;
};

function isValidCoordinates(
  coordinates: Coordinates | null | undefined
): coordinates is Coordinates {
  if (!coordinates) {
    return false;
  }

  return (
    Number.isFinite(coordinates.latitude) &&
    coordinates.latitude >= -90 &&
    coordinates.latitude <= 90 &&
    Number.isFinite(coordinates.longitude) &&
    coordinates.longitude >= -180 &&
    coordinates.longitude <= 180
  );
}

export function formatCoordinate(value: number): string {
  const rounded = Number(value.toFixed(MAX_COORDINATE_DECIMALS));

  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export function formatCoordinatePair(coordinates: Coordinates): string {
  return `${formatCoordinate(coordinates.latitude)},${formatCoordinate(
    coordinates.longitude
  )}`;
}

/**
 * Builds a Google Maps directions URL. No API key or network request is
 * required. Returns null when the destination is missing or invalid.
 */
export function buildGoogleMapsDirectionsUrl({
  destination,
  origin,
  travelMode = DEFAULT_TRAVEL_MODE,
}: DirectionsInput): string | null {
  if (!isValidCoordinates(destination)) {
    return null;
  }

  const url = new URL(GOOGLE_MAPS_DIRECTIONS_BASE);

  url.searchParams.set('api', '1');
  url.searchParams.set('destination', formatCoordinatePair(destination));

  if (isValidCoordinates(origin)) {
    url.searchParams.set('origin', formatCoordinatePair(origin));
  }

  url.searchParams.set('travelmode', travelMode);

  return url.toString();
}
