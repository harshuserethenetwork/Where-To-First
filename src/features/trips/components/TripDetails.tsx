'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CalendarDays, Clock, ListChecks, MapPin, MapPinned, Pencil, Trash2 } from 'lucide-react';
import DeleteTripDialog from '@/features/trips/components/DeleteTripDialog';
import TripFormDialog from '@/features/trips/components/TripFormDialog';
import PlacesSection from '@/features/trip-places/components/PlacesSection';
import { formatTripDate, formatTripDateRange, TRIP_STATUS_LABELS } from '@/features/trips/lib/trip-format';
import type { PlaceDto } from '@/types/place';
import type { TripDto } from '@/types/trip';
import './Trips.css';

type TripDetailsProps = { trip: TripDto; initialPlaces: PlaceDto[] };
type TripSection = 'places' | 'map' | 'planner';

export default function TripDetails({ trip, initialPlaces }: TripDetailsProps) {
  const router = useRouter();
  const [currentTrip, setCurrentTrip] = useState(trip);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [section, setSection] = useState<TripSection>('places');

  function handleSaved(saved: TripDto) {
    setCurrentTrip(saved);
    router.refresh();
  }

  function handleDeleted() {
    router.replace('/trips');
    router.refresh();
  }

  return (
    <main className="trip-detail-page">
      <Link className="trip-back-link" href="/trips"><ArrowLeft aria-hidden="true" size={16} /> All trips</Link>

      <section className="trip-detail-hero">
        <div className="trip-detail-heading">
          <span className={`trip-status trip-status-${currentTrip.status}`}>{TRIP_STATUS_LABELS[currentTrip.status]}</span>
          <h2>{currentTrip.name}</h2>
          <p className="trip-detail-destination"><MapPin aria-hidden="true" size={17} /> {currentTrip.destination}</p>
        </div>
        <div className="trip-detail-actions">
          <button className="trip-btn trip-btn-secondary" type="button" onClick={() => setFormOpen(true)}><Pencil aria-hidden="true" size={16} /> Edit trip</button>
          <button className="trip-btn trip-btn-secondary trip-btn-remove" type="button" onClick={() => setDeleteOpen(true)}><Trash2 aria-hidden="true" size={16} /> Delete</button>
        </div>
      </section>

      <div className="trip-detail-grid" aria-label="Trip summary">
        <div className="trip-detail-card"><span className="trip-detail-label"><CalendarDays aria-hidden="true" size={15} /> Travel dates</span><strong>{formatTripDateRange(currentTrip.startDate, currentTrip.endDate)}</strong></div>
        <div className="trip-detail-card"><span className="trip-detail-label">Status</span><strong>{TRIP_STATUS_LABELS[currentTrip.status]}</strong></div>
        <div className="trip-detail-card"><span className="trip-detail-label"><Clock aria-hidden="true" size={15} /> Created</span><strong>{formatTripDate(currentTrip.createdAt)}</strong></div>
      </div>

      <div className="trip-detail-card trip-detail-description-card">
        <h3>Trip notes</h3>
        {currentTrip.description ? <p>{currentTrip.description}</p> : <p className="trip-muted">No notes added yet.</p>}
      </div>

      <div className="trip-sections" role="tablist" aria-label="Trip sections">
        {(['places', 'map', 'planner'] as const).map((tab) => {
          const TabIcon = tab === 'places' ? MapPin : tab === 'map' ? MapPinned : ListChecks;
          const label = tab === 'planner' ? 'Trip planner' : tab === 'places' ? 'Places' : 'Map';
          return (
            <button
              key={tab}
              className={`trip-section-tab ${section === tab ? 'active' : ''}`}
              id={`${tab}-tab`}
              data-section={tab}
              type="button"
              role="tab"
              aria-selected={section === tab}
              aria-controls="trip-section-panel"
              tabIndex={section === tab ? 0 : -1}
              onClick={() => setSection(tab)}
              onKeyDown={(event) => {
                const tabs: TripSection[] = ['places', 'map', 'planner'];
                const currentIndex = tabs.indexOf(tab);
                const nextIndex = event.key === 'ArrowRight'
                  ? (currentIndex + 1) % tabs.length
                  : event.key === 'ArrowLeft'
                    ? (currentIndex - 1 + tabs.length) % tabs.length
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? tabs.length - 1
                        : -1;
                if (nextIndex >= 0) {
                  event.preventDefault();
                  const nextTab = tabs[nextIndex];
                  setSection(nextTab);
                  event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-section="${nextTab}"]`)?.focus();
                }
              }}
            >
              <TabIcon aria-hidden="true" size={16} /> {label}
            </button>
          );
        })}
      </div>

      <section id="trip-section-panel" className="trip-section-panel" role="tabpanel" aria-labelledby={`${section}-tab`}>
        {section === 'places' ? <PlacesSection tripId={currentTrip.id} initialPlaces={initialPlaces} /> : (
          <div className="trip-placeholder">
            {section === 'map' ? <MapPinned aria-hidden="true" size={24} /> : <ListChecks aria-hidden="true" size={24} />}
            <div><p className="trips-eyebrow">On the horizon</p><h3>{section === 'map' ? 'Map view' : 'Trip planner'}</h3><p>{section === 'map' ? 'A map view for your saved places is coming soon.' : 'A day-by-day itinerary builder is coming soon.'}</p></div>
            <span className="trip-coming-soon">Coming soon</span>
          </div>
        )}
      </section>

      <TripFormDialog open={formOpen} mode="edit" trip={currentTrip} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
      <DeleteTripDialog open={deleteOpen} trip={currentTrip} onClose={() => setDeleteOpen(false)} onDeleted={handleDeleted} />
    </main>
  );
}
