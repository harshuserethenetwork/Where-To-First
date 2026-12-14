'use client';

import { useState } from 'react';
import { MapPin, Navigation, Pencil, Trash2 } from 'lucide-react';
import { formatDistanceKm } from '@/features/trip-places/lib/distance';
import type { PlaceDto } from '@/types/place';
import './TripPlaces.css';

type PlaceCardProps = {
  place: PlaceDto;
  distanceKm?: number | null;
  onEdit: (place: PlaceDto) => void;
  onDelete: (place: PlaceDto) => void;
};

export default function PlaceCard({
  place,
  distanceKm = null,
  onEdit,
  onDelete,
}: PlaceCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(place.imageUrl) && !imageFailed;

  return (
    <article className="place-card">
      <div className="place-card-media">
        {showImage ? (
          // User-supplied remote URLs cannot be whitelisted ahead of time.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="place-card-image"
            src={place.imageUrl ?? ''}
            alt={place.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="place-image-fallback" aria-hidden="true">
            <MapPin size={30} />
          </div>
        )}
      </div>

      <div className="place-card-body">
        <div className="place-card-heading">
          <div className="place-card-title">
            <h3>{place.name}</h3>
            {place.category ? (
              <span className="place-category">{place.category}</span>
            ) : null}
          </div>
          <div className="place-card-actions">
            <button
              className="trip-icon-btn"
              type="button"
              onClick={() => onEdit(place)}
              aria-label={`Edit ${place.name}`}
              title="Edit location"
            >
              <Pencil size={16} />
            </button>
            <button
              className="trip-icon-btn trip-icon-btn-danger"
              type="button"
              onClick={() => onDelete(place)}
              aria-label={`Delete ${place.name}`}
              title="Delete location"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {place.address ? (
          <p className="place-address">
            <MapPin aria-hidden="true" size={14} />
            {place.address}
          </p>
        ) : null}

        {place.description ? (
          <p className="place-description">{place.description}</p>
        ) : null}

        <p className="place-coordinates">
          <span>
            {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
          </span>
          {typeof distanceKm === 'number' ? (
            <span
              className="place-distance"
              title="Straight-line distance from your current location"
            >
              <Navigation aria-hidden="true" size={12} />
              {formatDistanceKm(distanceKm)} away
            </span>
          ) : null}
          <span className="place-timezone">{place.timezone}</span>
        </p>
      </div>
    </article>
  );
}
