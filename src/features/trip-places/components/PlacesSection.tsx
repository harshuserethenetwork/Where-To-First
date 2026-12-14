'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, LoaderCircle, LocateFixed, MapPin, Plus } from 'lucide-react';
import DeletePlaceDialog from '@/features/trip-places/components/DeletePlaceDialog';
import PlaceCard from '@/features/trip-places/components/PlaceCard';
import PlaceFormDialog from '@/features/trip-places/components/PlaceFormDialog';
import TravelModeSelector from '@/features/trip-places/components/TravelModeSelector';
import {
  rankPlacesByDistance,
  type Coordinates,
} from '@/features/trip-places/lib/distance';
import {
  DEFAULT_TRAVEL_MODE,
  type TravelMode,
} from '@/features/trip-places/lib/google-maps-directions';
import { getOpeningStatus } from '@/features/trip-places/lib/opening-status';
import { useNow } from '@/features/trip-places/lib/use-now';
import type { PlaceDto } from '@/types/place';
import './TripPlaces.css';

type PlacesSectionProps = {
  tripId: string;
  initialPlaces: PlaceDto[];
};

type SortMode = 'recent' | 'distance';

function getLocationErrorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case 1:
      return 'Location access was denied. Places are still sorted newest first.';
    case 2:
      return 'Your current location is unavailable. Please try again.';
    case 3:
      return 'Getting your location took too long. Please try again.';
    default:
      return 'Unable to get your current location. Please try again.';
  }
}

export default function PlacesSection({
  tripId,
  initialPlaces,
}: PlacesSectionProps) {
  const router = useRouter();
  const { now, refresh: refreshNow } = useNow();
  const [places, setPlaces] = useState(initialPlaces);
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [travelMode, setTravelMode] = useState<TravelMode>(DEFAULT_TRAVEL_MODE);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<PlaceDto | null>(null);
  const [deletingPlace, setDeletingPlace] = useState<PlaceDto | null>(null);

  const rankedPlaces = useMemo(
    () => (userLocation ? rankPlacesByDistance(places, userLocation) : null),
    [places, userLocation]
  );

  const distanceByPlaceId = useMemo(() => {
    if (!rankedPlaces) {
      return null;
    }

    return new Map(
      rankedPlaces.map(({ place, distanceKm }) => [place.id, distanceKm])
    );
  }, [rankedPlaces]);

  const statusByPlaceId = useMemo(() => {
    if (!now) {
      return null;
    }

    return new Map(
      places.map((place) => [place.id, getOpeningStatus(place, now)])
    );
  }, [places, now]);

  const visiblePlaces =
    sortMode === 'distance' && rankedPlaces
      ? rankedPlaces.map(({ place }) => place)
      : places;

  function handleSortByRecent() {
    if (isLocating) {
      return;
    }

    setLocationError(null);
    setSortMode('recent');
  }

  function handleSortByDistance() {
    if (isLocating) {
      return;
    }

    setLocationError(null);

    if (!navigator.geolocation) {
      setSortMode('recent');
      setLocationError('Location access is not supported by this browser.');
      return;
    }

    if (userLocation) {
      setSortMode('distance');
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setSortMode('distance');
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        setSortMode('recent');
        setLocationError(getLocationErrorMessage(error));
      },
      {
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 5 * 60_000,
      }
    );
  }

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
    refreshNow();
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
        <>
          <div className="place-toolbar">
            <div className="place-controls">
              <div
                className="place-sort"
                role="group"
                aria-label="Sort locations"
              >
                <button
                  className={`place-sort-btn${sortMode === 'recent' ? ' active' : ''}`}
                  type="button"
                  aria-pressed={sortMode === 'recent'}
                  onClick={handleSortByRecent}
                  disabled={isLocating}
                >
                  <Clock aria-hidden="true" size={14} />
                  Newest first
                </button>
                <button
                  className={`place-sort-btn${sortMode === 'distance' ? ' active' : ''}`}
                  type="button"
                  aria-pressed={sortMode === 'distance'}
                  onClick={handleSortByDistance}
                  disabled={isLocating}
                >
                  {isLocating ? (
                    <LoaderCircle
                      className="trip-spinner"
                      aria-hidden="true"
                      size={14}
                    />
                  ) : (
                    <LocateFixed aria-hidden="true" size={14} />
                  )}
                  Nearest first
                </button>
              </div>

              <TravelModeSelector
                value={travelMode}
                onChange={setTravelMode}
              />
            </div>

            {locationError ? (
              <p className="place-sort-message place-sort-message-error" role="alert">
                {locationError}
              </p>
            ) : isLocating ? (
              <p className="place-sort-message" role="status">
                Getting your current location...
              </p>
            ) : userLocation ? (
              <p className="place-sort-message" role="status">
                Distances and directions use your current location for this
                view only.
              </p>
            ) : null}
          </div>

          <div className="place-grid">
            {visiblePlaces.map((place) => (
              <PlaceCard
                key={place.id}
                place={place}
                distanceKm={distanceByPlaceId?.get(place.id) ?? null}
                openingStatus={statusByPlaceId?.get(place.id) ?? null}
                origin={userLocation}
                travelMode={travelMode}
                onEdit={openEdit}
                onDelete={setDeletingPlace}
              />
            ))}
          </div>
        </>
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
