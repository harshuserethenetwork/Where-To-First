'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, MapPin, Plus } from 'lucide-react';
import TripCard from '@/features/trips/components/TripCard';
import TripFormDialog from '@/features/trips/components/TripFormDialog';
import type { TripDto } from '@/types/trip';
import './Trips.css';

type HomeOverviewProps = {
  initialTrips: TripDto[];
  userName: string;
};

export default function HomeOverview({ initialTrips, userName }: HomeOverviewProps) {
  const [trips, setTrips] = useState(initialTrips);
  const [formOpen, setFormOpen] = useState(false);

  function handleSaved(saved: TripDto) {
    setTrips((current) => {
      const exists = current.some((trip) => trip.id === saved.id);
      return exists
        ? current.map((trip) => (trip.id === saved.id ? saved : trip))
        : [saved, ...current];
    });
  }

  return (
    <main className="home-page">
      <section className="home-welcome">
        <div>
          <p className="trips-eyebrow">Your travel desk</p>
          <h2>Good to see you, {userName.split(' ')[0]}.</h2>
          <p className="trips-subtitle">A little planning makes room for a lot of discovery.</p>
        </div>
        <button className="trip-btn trip-btn-primary" type="button" onClick={() => setFormOpen(true)}>
          <Plus aria-hidden="true" size={18} /> New trip
        </button>
      </section>

      <section className="home-feature" aria-label="Travel inspiration">
        <div className="home-feature-copy">
          <span className="home-feature-kicker"><Compass aria-hidden="true" size={15} /> A place to begin</span>
          <h3>Let the day lead you somewhere new.</h3>
          <p>Keep your plans close, and leave a little space for the unexpected.</p>
        </div>
        <div className="home-feature-caption"><MapPin aria-hidden="true" size={15} /> Vrindavan, India</div>
      </section>

      <section className="home-recent" aria-labelledby="recent-trips-title">
        <div className="section-heading">
          <div>
            <p className="trips-eyebrow">Your plans</p>
            <h3 id="recent-trips-title">Recent trips</h3>
          </div>
          <Link className="trip-view-link" href="/trips">All trips <ArrowRight aria-hidden="true" size={16} /></Link>
        </div>
        {trips.length === 0 ? (
          <div className="home-empty">
            <div className="home-empty-mark"><MapPin aria-hidden="true" size={20} /></div>
            <div><h4>Your next journey starts here</h4><p>Create a trip to keep its dates, places, and notes together.</p></div>
            <button className="trip-btn trip-btn-secondary" type="button" onClick={() => setFormOpen(true)}><Plus aria-hidden="true" size={17} /> Create a trip</button>
          </div>
        ) : (
          <div className="trips-grid">
            {trips.slice(0, 3).map((trip) => (
              <TripCard key={trip.id} trip={trip} compact />
            ))}
          </div>
        )}
      </section>
      <TripFormDialog open={formOpen} mode="create" onClose={() => setFormOpen(false)} onSaved={handleSaved} />
    </main>
  );
}
