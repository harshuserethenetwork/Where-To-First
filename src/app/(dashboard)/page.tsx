import TripsDashboard from '@/features/trips/components/TripsDashboard';
import { requireAuth } from '@/lib/auth/session';
import { listTrips } from '@/services/trip.service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await requireAuth();
  const trips = await listTrips(user.id);

  return <TripsDashboard initialTrips={trips} />;
}
