'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Plus } from 'lucide-react';
import DeletePlaceDialog from '@/features/trip-places/components/DeletePlaceDialog';
import PlaceCard from '@/features/trip-places/components/PlaceCard';
import PlaceFormDialog from '@/features/trip-places/components/PlaceFormDialog';
import type { PlaceDto } from '@/types/place';
import './TripPlaces.css';

type PlacesSectionProps = {
  tripId: string;
  initialPlaces: PlaceDto[];
};

export default function PlacesSection({
  tripId,
  initialPlaces,
}: PlacesSectionProps) {
  const router = useRouter();
  const [places, setPlaces] = useState(initialPlaces);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceDto | null>(null);
  const [deletingPlace, setDeletingPlace] = useState<PlaceDto | null>(null);

  function openCreate() {
    setEditingPlace(null);
    setFormOpen(true);
  }

  function openEdit(place: PlaceDto) {
    setEditingPlace(place);
    setFormOpen(true);
  }

  function handleSaved(saved: PlaceDto) {
    setPlaces((current) => {
      const exists = current.some((place) => place.id === saved.id);

      return exists
        ? current.map((place) => (place.id === saved.id ? saved : place))
        : [saved, ...current];
    });
    router.refresh();
  }

  function handleDeleted(placeId: string) {
    setPlaces((current) => current.filter((place) => place.id !== placeId));
    router.refresh();
  }

  return (
    <section className="place-section">
      <div className="place-section-heading">
        <div>
          <h3>Places &amp; itinerary</h3>
          <p>
            Keep the tourist spots you want to visit together in one list.
          </p>
        </div>
        <button
          className="trip-btn trip-btn-primary"
          type="button"
          onClick={openCreate}
        >
          <Plus size={17} />
          Add location
        </button>
      </div>

      {places.length === 0 ? (
        <div className="place-empty">
          <MapPin aria-hidden="true" size={38} />
          <h4>No locations yet</h4>
          <p>Add your first place to start building this trip&apos;s itinerary.</p>
          <button
            className="trip-btn trip-btn-primary"
            type="button"
            onClick={openCreate}
          >
            <Plus size={17} />
            Add your first location
          </button>
        </div>
      ) : (
        <div className="place-grid">
          {places.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              onEdit={openEdit}
              onDelete={setDeletingPlace}
            />
          ))}
        </div>
      )}

      <PlaceFormDialog
        open={formOpen}
        mode={editingPlace ? 'edit' : 'create'}
        tripId={tripId}
        place={editingPlace}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <DeletePlaceDialog
        open={Boolean(deletingPlace)}
        place={deletingPlace}
        onClose={() => setDeletingPlace(null)}
        onDeleted={handleDeleted}
      />
    </section>
  );
}
