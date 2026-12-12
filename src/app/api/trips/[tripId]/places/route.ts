import { handleRouteError } from '@/lib/api/handle-route-error';
import { successResponse } from '@/lib/api/response';
import { requireApiAuth } from '@/lib/auth/session';
import { AppError, ValidationError } from '@/lib/errors/app-error';
import { objectIdSchema, parseOrThrow } from '@/lib/validations/common';
import { createPlaceSchema } from '@/features/trip-places/validations/place';
import { createPlace, listPlaces } from '@/services/place.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ tripId: string }>;
};

function tripNotFoundError(): AppError {
  return new AppError('TRIP_NOT_FOUND', 'Trip not found.', { statusCode: 404 });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireApiAuth();
    const { tripId } = await context.params;
    const id = parseOrThrow(objectIdSchema, tripId);
    const places = await listPlaces(user.id, id);

    if (!places) {
      throw tripNotFoundError();
    }

    return successResponse({ places });
  } catch (error) {
    return handleRouteError(error, 'GET /api/trips/[tripId]/places');
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireApiAuth();
    const { tripId } = await context.params;
    const id = parseOrThrow(objectIdSchema, tripId);

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON body.');
    }

    const input = parseOrThrow(createPlaceSchema, body);
    const place = await createPlace(user.id, id, input);

    return successResponse({ place }, 201);
  } catch (error) {
    return handleRouteError(error, 'POST /api/trips/[tripId]/places');
  }
}
