import TripDetails from '@/features/trips/components/TripDetails';
import { requireAuth } from '@/lib/auth/session';
import { listPlaces } from '@/services/place.service';
import { getTripById } from '@/services/trip.service';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

type TripDetailsPageProps = {
  params: Promise<{ tripId: string }>;
};

export default async function TripDetailsPage({ params }: TripDetailsPageProps) {
  const user = await requireAuth();
  const { tripId } = await params;
  const trip = await getTripById(user.id, tripId);

  if (!trip) {
    notFound();
  }

  const places = (await listPlaces(user.id, trip.id)) ?? [];

  return <TripDetails trip={trip} initialPlaces={places} />;
}
