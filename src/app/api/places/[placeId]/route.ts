import { handleRouteError } from '@/lib/api/handle-route-error';
import { successResponse } from '@/lib/api/response';
import { requireApiAuth } from '@/lib/auth/session';
import { AppError, ValidationError } from '@/lib/errors/app-error';
import { objectIdSchema, parseOrThrow } from '@/lib/validations/common';
import { updatePlaceSchema } from '@/features/trip-places/validations/place';
import {
  deletePlace,
  getPlace,
  updatePlace,
} from '@/services/place.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ placeId: string }>;
};

function placeNotFoundError(): AppError {
  return new AppError('PLACE_NOT_FOUND', 'Place not found.', { statusCode: 404 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireApiAuth();
    const { placeId } = await context.params;
    const id = parseOrThrow(objectIdSchema, placeId);
    const place = await getPlace(user.id, id);

    if (!place) {
      throw placeNotFoundError();
    }

    return successResponse({ place });
  } catch (error) {
    return handleRouteError(error, 'GET /api/places/[placeId]');
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireApiAuth();
    const { placeId } = await context.params;
    const id = parseOrThrow(objectIdSchema, placeId);

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON body.');
    }

    const input = parseOrThrow(updatePlaceSchema, body);
    const place = await updatePlace(user.id, id, input);

    if (!place) {
      throw placeNotFoundError();
    }

    return successResponse({ place });
  } catch (error) {
    return handleRouteError(error, 'PATCH /api/places/[placeId]');
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireApiAuth();
    const { placeId } = await context.params;
    const id = parseOrThrow(objectIdSchema, placeId);
    const place = await deletePlace(user.id, id);

    if (!place) {
      throw placeNotFoundError();
    }

    return successResponse({ place });
  } catch (error) {
    return handleRouteError(error, 'DELETE /api/places/[placeId]');
  }
}
