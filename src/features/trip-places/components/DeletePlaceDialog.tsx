'use client';

import { useState } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import Dialog from '@/components/shared/Dialog';
import { deletePlaceRequest } from '@/features/trip-places/lib/place-api';
import type { PlaceDto } from '@/types/place';
import './TripPlaces.css';

type DeletePlaceDialogProps = {
  open: boolean;
  place: PlaceDto | null;
  onClose: () => void;
  onDeleted: (placeId: string) => void;
};

export default function DeletePlaceDialog({
  open,
  place,
  onClose,
  onDeleted,
}: DeletePlaceDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function handleClose() {
    setError(null);
    onClose();
  }

  async function handleDelete() {
    if (!place) {
      return;
    }

    setError(null);
    setIsDeleting(true);

    try {
      await deletePlaceRequest(place.id);
      onDeleted(place.id);
      handleClose();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete this location. Please try again.'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (!place) {
    return null;
  }

  return (
    <Dialog
      open={open}
      title="Delete location?"
      description="This action cannot be undone."
      onClose={handleClose}
    >
      <div className="trip-delete-body">
        <p>
          Delete <strong>{place.name}</strong> from this trip? It will be removed
          permanently.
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
            {isDeleting ? 'Deleting...' : 'Delete location'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
