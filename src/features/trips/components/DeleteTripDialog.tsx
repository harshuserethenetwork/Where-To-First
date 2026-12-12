'use client';

import { useState } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import Dialog from '@/components/shared/Dialog';
import { deleteTripRequest } from '@/features/trips/lib/trip-api';
import type { TripDto } from '@/types/trip';
import './Trips.css';

type DeleteTripDialogProps = {
  open: boolean;
  trip: TripDto | null;
  onClose: () => void;
  onDeleted: (tripId: string) => void;
};

export default function DeleteTripDialog({
  open,
  trip,
  onClose,
  onDeleted,
}: DeleteTripDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function handleClose() {
    setError(null);
    onClose();
  }

  async function handleDelete() {
    if (!trip) {
      return;
    }

    setError(null);
    setIsDeleting(true);

    try {
      await deleteTripRequest(trip.id);
      onDeleted(trip.id);
      handleClose();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this trip. Please try again.'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (!trip) {
    return null;
  }

  return (
    <Dialog
      open={open}
      title="Delete trip?"
      description="This action cannot be undone."
      onClose={handleClose}
    >
      <div className="trip-delete-body">
        <p>
          Delete <strong>{trip.name}</strong>? The trip, its saved details, and all
          of its locations will be removed.
        </p>
        {error ? (
          <div className="trip-form-error" role="alert">
            {error}
          </div>
        ) : null}
        <div className="trip-form-actions">
          <button
            className="trip-btn trip-btn-ghost"
            type="button"
            onClick={handleClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            className="trip-btn trip-btn-danger"
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <LoaderCircle className="trip-spinner" size={17} />
            ) : (
              <Trash2 size={17} />
            )}
            {isDeleting ? 'Deleting...' : 'Delete trip'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
