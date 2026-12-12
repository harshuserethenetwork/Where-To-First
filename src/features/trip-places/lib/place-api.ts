import type { ApiResponse } from '@/types/api';
import type { PlaceDto } from '@/types/place';
import type {
  CreatePlaceInput,
  UpdatePlaceInput,
} from '@/features/trip-places/validations/place';

type PlacePayload = {
  place: PlaceDto;
};

type PlacesPayload = {
  places: PlaceDto[];
};

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  let payload: ApiResponse<T> | null = null;

  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || !payload.ok) {
    const message =
      payload && !payload.ok
        ? payload.error.message
        : 'Unable to complete the request. Please try again.';

    throw new Error(message);
  }

  return payload.data;
}

export async function listPlacesRequest(tripId: string): Promise<PlaceDto[]> {
  const data = await request<PlacesPayload>(`/api/trips/${tripId}/places`, {
    method: 'GET',
  });

  return data.places;
}

export async function createPlaceRequest(
  tripId: string,
  input: CreatePlaceInput
): Promise<PlaceDto> {
  const data = await request<PlacePayload>(`/api/trips/${tripId}/places`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  return data.place;
}

export async function updatePlaceRequest(
  placeId: string,
  input: UpdatePlaceInput
): Promise<PlaceDto> {
  const data = await request<PlacePayload>(`/api/places/${placeId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  return data.place;
}

export async function deletePlaceRequest(placeId: string): Promise<PlaceDto> {
  const data = await request<PlacePayload>(`/api/places/${placeId}`, {
    method: 'DELETE',
  });

  return data.place;
}
