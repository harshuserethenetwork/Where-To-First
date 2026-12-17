'use client';

import Link from 'next/link';
import { ArrowRight, CalendarDays, MapPin, Pencil, Trash2 } from 'lucide-react';
import {
  formatTripDateRange,
  TRIP_STATUS_LABELS,
} from '@/features/trips/lib/trip-format';
import type { TripDto } from '@/types/trip';
import './Trips.css';

type TripCardProps = {
  trip: TripDto;
  onEdit?: (trip: TripDto) => void;
  onDelete?: (trip: TripDto) => void;
  compact?: boolean;
};

export default function TripCard({ trip, onEdit, onDelete, compact = false }: TripCardProps) {
  return (
    <article className="trip-card">
      <div className="trip-card-header">
        <div className="trip-card-heading">
          <span className={`trip-status trip-status-${trip.status}`}>
            {TRIP_STATUS_LABELS[trip.status]}
          </span>
          <h3>
            <Link href={`/trips/${trip.id}`}>{trip.name}</Link>
          </h3>
          <p className="trip-destination">
            <MapPin aria-hidden="true" size={15} />
            {trip.destination}
          </p>
        </div>
        {onEdit && onDelete ? <div className="trip-card-actions">
          <button
            className="trip-icon-btn"
            type="button"
            onClick={() => onEdit(trip)}
            aria-label={`Edit ${trip.name}`}
            title="Edit trip"
          >
            <Pencil aria-hidden="true" size={16} />
          </button>
          <button
            className="trip-icon-btn trip-icon-btn-danger"
            type="button"
            onClick={() => onDelete(trip)}
            aria-label={`Delete ${trip.name}`}
            title="Delete trip"
          >
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </div> : null}
      </div>

      {!compact && trip.description ? (
        <p className="trip-description">{trip.description}</p>
      ) : null}

      <div className="trip-card-footer">
        <span className="trip-dates">
          <CalendarDays aria-hidden="true" size={15} />
          {formatTripDateRange(trip.startDate, trip.endDate)}
        </span>
        <Link className="trip-view-link" href={`/trips/${trip.id}`}>
          View trip
          <ArrowRight aria-hidden="true" size={15} />
        </Link>
      </div>
    </article>
  );
}
