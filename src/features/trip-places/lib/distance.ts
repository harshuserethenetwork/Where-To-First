export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type PlaceDistance<T extends Coordinates> = {
  place: T;
  distanceKm: number;
};

const EARTH_RADIUS_KM = 6371.0088;
const DEGREES_TO_RADIANS = Math.PI / 180;

function toRadians(degrees: number): number {
  return degrees * DEGREES_TO_RADIANS;
}

export function haversineDistanceKm(
  from: Coordinates,
  to: Coordinates
): number {
  const fromLatitude = toRadians(from.latitude);
  const toLatitude = toRadians(to.latitude);
  const latitudeDelta = toLatitude - fromLatitude;
  const longitudeDelta = toRadians(to.longitude - from.longitude);

  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitude) *
      Math.cos(toLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;

  const clamped = Math.min(1, Math.max(0, haversine));

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(clamped));
}

export function rankPlacesByDistance<T extends Coordinates>(
  places: readonly T[],
  origin: Coordinates
): PlaceDistance<T>[] {
  return places
    .map((place, index) => ({
      place,
      index,
      distanceKm: haversineDistanceKm(origin, place),
    }))
    .sort(
      (left, right) =>
        left.distanceKm - right.distanceKm || left.index - right.index
    )
    .map(({ place, distanceKm }) => ({ place, distanceKm }));
}

export function formatDistanceKm(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return 'Distance unavailable';
  }

  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }

  if (distanceKm < 10) {
    return `${distanceKm.toFixed(1)} km`;
  }

  return `${Math.round(distanceKm)} km`;
}
