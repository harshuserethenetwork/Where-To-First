'use client';

import { useState } from 'react';
import { Map, Plus } from 'lucide-react';
import DeleteTripDialog from '@/features/trips/components/DeleteTripDialog';
import TripCard from '@/features/trips/components/TripCard';
import TripFormDialog from '@/features/trips/components/TripFormDialog';
import type { TripDto } from '@/types/trip';
import './Trips.css';

type TripsDashboardProps = {
  initialTrips: TripDto[];
};

export default function TripsDashboard({ initialTrips }: TripsDashboardProps) {
  const [trips, setTrips] = useState(initialTrips);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<TripDto | null>(null);
  const [deletingTrip, setDeletingTrip] = useState<TripDto | null>(null);

  function openCreate() {
    setEditingTrip(null);
    setFormOpen(true);
  }

  function openEdit(trip: TripDto) {
    setEditingTrip(trip);
    setFormOpen(true);
  }

  function handleSaved(saved: TripDto) {
    setTrips((current) => {
      const exists = current.some((trip) => trip.id === saved.id);

      return exists
        ? current.map((trip) => (trip.id === saved.id ? saved : trip))
        : [saved, ...current];
    });
  }

  function handleDeleted(tripId: string) {
    setTrips((current) => current.filter((trip) => trip.id !== tripId));
  }

  return (
    <main className="trips-page">
      <div className="trips-hero">
        <div>
          <p className="trips-eyebrow">Plan your next journey</p>
          <h2>My Trips</h2>
          <p className="trips-subtitle">
            Keep every itinerary, date, and idea organized in one place.
          </p>
        </div>
        <button className="trip-btn trip-btn-primary" type="button" onClick={openCreate}>
          <Plus size={18} />
          New trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="trip-empty">
          <Map aria-hidden="true" size={44} />
          <h3>No trips yet</h3>
          <p>Create your first trip and start shaping the journey.</p>
          <button className="trip-btn trip-btn-primary" type="button" onClick={openCreate}>
            <Plus size={18} />
            Create your first trip
          </button>
        </div>
      ) : (
        <div className="trips-grid">
          {trips.map((trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              onEdit={openEdit}
              onDelete={setDeletingTrip}
            />
          ))}
        </div>
      )}

      <TripFormDialog
        open={formOpen}
        mode={editingTrip ? 'edit' : 'create'}
        trip={editingTrip}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <DeleteTripDialog
        open={Boolean(deletingTrip)}
        trip={deletingTrip}
        onClose={() => setDeletingTrip(null)}
        onDeleted={handleDeleted}
      />
    </main>
  );
}
