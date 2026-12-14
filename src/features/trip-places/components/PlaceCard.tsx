'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  HelpCircle,
  MapPin,
  Navigation,
  Navigation2,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  formatDistanceKm,
  type Coordinates,
} from '@/features/trip-places/lib/distance';
import {
  DEFAULT_TRAVEL_MODE,
  buildGoogleMapsDirectionsUrl,
  formatCoordinate,
  type TravelMode,
} from '@/features/trip-places/lib/google-maps-directions';
import {
  OPENING_STATUS_LABELS,
  formatOpeningStatusDetail,
  type OpeningStatus,
  type OpeningStatusKind,
} from '@/features/trip-places/lib/opening-status';
import type { PlaceDto } from '@/types/place';
import './TripPlaces.css';

const STATUS_ICONS: Record<OpeningStatusKind, typeof CheckCircle2> = {
  open: CheckCircle2,
  closed: XCircle,
  'closing-soon': Clock,
  'opening-soon': Clock,
  unavailable: HelpCircle,
};

type PlaceCardProps = {
  place: PlaceDto;
  distanceKm?: number | null;
  openingStatus?: OpeningStatus | null;
  origin?: Coordinates | null;
  travelMode?: TravelMode;
  onEdit: (place: PlaceDto) => void;
  onDelete: (place: PlaceDto) => void;
};

type CopyState = 'idle' | 'copied' | 'error';

export default function PlaceCard({
  place,
  distanceKm = null,
  openingStatus = null,
  origin = null,
  travelMode = DEFAULT_TRAVEL_MODE,
  onEdit,
  onDelete,
}: PlaceCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const showImage = Boolean(place.imageUrl) && !imageFailed;
  const StatusIcon = openingStatus ? STATUS_ICONS[openingStatus.kind] : null;
  const statusDetail = openingStatus
    ? formatOpeningStatusDetail(openingStatus)
    : null;
  const directionsUrl = buildGoogleMapsDirectionsUrl({
    destination: { latitude: place.latitude, longitude: place.longitude },
    origin,
    travelMode,
  });
  const destinationLabel = `${formatCoordinate(
    place.latitude
  )}, ${formatCoordinate(place.longitude)}`;

  async function handleCopyCoordinates() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }

      await navigator.clipboard.writeText(
        `${formatCoordinate(place.latitude)},${formatCoordinate(
          place.longitude
        )}`
      );
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  }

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

        {openingStatus && StatusIcon ? (
          <p
            className={`place-status place-status-${openingStatus.kind}`}
            title={`${OPENING_STATUS_LABELS[openingStatus.kind]} in ${place.timezone}`}
          >
            <StatusIcon aria-hidden="true" size={14} />
            <span>{OPENING_STATUS_LABELS[openingStatus.kind]}</span>
            {statusDetail ? (
              <span className="place-status-detail">{statusDetail}</span>
            ) : null}
          </p>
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

        <div className="place-directions">
          {directionsUrl ? (
            <a
              className="trip-btn trip-btn-secondary place-directions-btn"
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Get directions to ${place.name} (opens Google Maps in a new tab)`}
              title="Open Google Maps directions in a new tab"
            >
              <Navigation2 aria-hidden="true" size={16} />
              Get Directions
              <ExternalLink aria-hidden="true" size={13} />
            </a>
          ) : (
            <p className="place-directions-unavailable">
              Directions unavailable: this location is missing valid
              coordinates.
            </p>
          )}

          {directionsUrl && origin === null ? (
            <div className="place-directions-fallback">
              <span className="place-directions-destination">
                {place.address ? (
                  <span className="place-directions-address">
                    {place.address}
                  </span>
                ) : null}
                <span className="place-directions-coords">
                  <MapPin aria-hidden="true" size={12} />
                  {destinationLabel}
                </span>
              </span>
              <button
                className="trip-icon-btn"
                type="button"
                onClick={handleCopyCoordinates}
                aria-label={`Copy destination coordinates for ${place.name}`}
                title="Copy destination coordinates"
              >
                <Copy size={14} />
              </button>
            </div>
          ) : null}

          {copyState !== 'idle' ? (
            <p
              className={`place-copy-status${
                copyState === 'error' ? ' place-copy-status-error' : ''
              }`}
              role="status"
            >
              {copyState === 'copied'
                ? 'Destination coordinates copied.'
                : 'Could not copy automatically. Select the coordinates and copy them manually.'}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
