'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, CalendarDays, Compass, MapPin, Menu, Plus, X } from 'lucide-react';
import HomeSidebar from '@/features/trips/components/HomeSidebar';
import TripFormDialog from '@/features/trips/components/TripFormDialog';
import { formatTripDateRange, TRIP_STATUS_LABELS } from '@/features/trips/lib/trip-format';
import type { TripDto } from '@/types/trip';
import './Trips.css';
import './HomeDashboard.css';

type HomeOverviewProps = {
  initialTrips: TripDto[];
  userName: string;
  userEmail: string;
};

export default function HomeOverview({ initialTrips, userName, userEmail }: HomeOverviewProps) {
  const [trips, setTrips] = useState(initialTrips);
  const [formOpen, setFormOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function handleSaved(saved: TripDto) {
    setTrips((current) => {
      const exists = current.some((trip) => trip.id === saved.id);
      return exists
        ? current.map((trip) => (trip.id === saved.id ? saved : trip))
        : [saved, ...current];
    });
  }

  return (
    <div className="home-dashboard">
      <HomeSidebar
        userName={userName}
        userEmail={userEmail}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onCreateTrip={() => setFormOpen(true)}
      />
      {sidebarOpen ? (
        <button className="home-sidebar-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setSidebarOpen(false)} />
      ) : null}

      <div className="home-dashboard-content">
        <header className="home-mobile-header">
          <Link className="home-mobile-brand" href="/" aria-label="Where To First overview">
            <Compass aria-hidden="true" size={20} /> Where To First<span>.</span>
          </Link>
          <button
            className="home-mobile-menu"
            type="button"
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sidebarOpen}
            aria-controls="home-sidebar"
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
          </button>
        </header>

        <main className="home-page">
          <section className="home-welcome">
            <div>
              <p className="home-eyebrow">Your travel desk</p>
              <h1>Good to see you, {userName.split(' ')[0] || 'traveller'}.</h1>
              <p className="home-welcome-subtitle">A little planning makes room for a lot of discovery.</p>
            </div>
            <button className="home-new-trip" type="button" onClick={() => setFormOpen(true)}>
              <Plus aria-hidden="true" size={18} /> New Trip
            </button>
          </section>

          <section className="home-feature" aria-label="Travel inspiration in Vrindavan">
            <div className="home-feature-copy">
              <span className="home-feature-kicker"><Compass aria-hidden="true" size={15} /> A place to begin</span>
              <h2>Let the day lead you somewhere new.</h2>
              <p>Keep your plans close, and leave a little space for the unexpected.</p>
            </div>
            <div className="home-feature-caption"><MapPin aria-hidden="true" size={15} /> Vrindavan, India</div>
          </section>

          <section className="home-recent" aria-labelledby="recent-trips-title">
            <div className="home-section-heading">
              <div>
                <p className="home-eyebrow">Your plans</p>
                <h2 id="recent-trips-title">Recent trips</h2>
              </div>
              <Link className="home-all-trips" href="/trips">All trips <ArrowRight aria-hidden="true" size={16} /></Link>
            </div>
            {trips.length === 0 ? (
              <div className="home-empty">
                <div className="home-empty-mark"><MapPin aria-hidden="true" size={20} /></div>
                <div className="home-empty-copy"><h3>Your next journey starts here</h3><p>Create a trip to keep its dates, places, and notes together.</p></div>
                <button className="home-new-trip home-new-trip-secondary" type="button" onClick={() => setFormOpen(true)}><Plus aria-hidden="true" size={17} /> Create a trip</button>
              </div>
            ) : (
              <div className="home-trips-grid">
                {trips.slice(0, 3).map((trip) => (
                  <article className="home-trip-card" key={trip.id}>
                    <div className="home-trip-image">
                      <Image src="/vrindavan-evening.png" alt="" fill sizes="(max-width: 620px) 100vw, (max-width: 1100px) 50vw, 33vw" />
                      <span className={`home-trip-status home-trip-status-${trip.status}`}>{TRIP_STATUS_LABELS[trip.status]}</span>
                    </div>
                    <div className="home-trip-details">
                      <p className="home-trip-destination"><MapPin aria-hidden="true" size={14} /> {trip.destination}</p>
                      <h3><Link href={`/trips/${trip.id}`}>{trip.name}</Link></h3>
                      <p className="home-trip-dates"><CalendarDays aria-hidden="true" size={15} /> {formatTripDateRange(trip.startDate, trip.endDate)}</p>
                      <Link className="home-view-trip" href={`/trips/${trip.id}`}>View Trip <ArrowRight aria-hidden="true" size={15} /></Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      <TripFormDialog open={formOpen} mode="create" onClose={() => setFormOpen(false)} onSaved={handleSaved} />
    </div>
  );
}
