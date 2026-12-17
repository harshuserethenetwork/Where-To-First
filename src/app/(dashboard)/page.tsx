import HomeOverview from '@/features/trips/components/HomeOverview';
import { requireAuth } from '@/lib/auth/session';
import { listTrips } from '@/services/trip.service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await requireAuth();
  const trips = await listTrips(user.id);

  return <HomeOverview initialTrips={trips} userName={user.name || user.email} userEmail={user.email} />;
}
