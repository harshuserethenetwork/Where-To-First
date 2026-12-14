'use client';

import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Plus, Save } from 'lucide-react';
import Dialog from '@/components/shared/Dialog';
import OpeningHoursEditor, {
  createDefaultSchedule,
} from '@/features/trip-places/components/OpeningHoursEditor';
import {
  createPlaceRequest,
  updatePlaceRequest,
} from '@/features/trip-places/lib/place-api';
import { getTimezoneSuggestions } from '@/features/trip-places/lib/timezone';
import {
  createPlaceSchema,
  type CreatePlaceInput,
  type PlaceFormInput,
} from '@/features/trip-places/validations/place';
import { ORDERED_WEEKDAYS, type PlaceDto } from '@/types/place';
import './TripPlaces.css';

type PlaceFormDialogProps = {
  open: boolean;
  mode: 'create' | 'edit';
  tripId: string;
  place?: PlaceDto | null;
  onClose: () => void;
  onSaved: (place: PlaceDto) => void;
};

function emptyValues(): PlaceFormInput {
  return {
    name: '',
    description: '',
    category: '',
    address: '',
    imageUrl: '',
    latitude: '',
    longitude: '',
    timezone: '',
    openingHours: createDefaultSchedule(),
  };
}

function toFormValues(place?: PlaceDto | null): PlaceFormInput {
  if (!place) {
    return emptyValues();
  }

  const hoursByDay = new Map(
    place.openingHours.map((day) => [day.dayOfWeek, day])
  );

  return {
    name: place.name,
    description: place.description ?? '',
    category: place.category ?? '',
    address: place.address ?? '',
    imageUrl: place.imageUrl ?? '',
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    timezone: place.timezone,
    openingHours: ORDERED_WEEKDAYS.map((dayOfWeek) => {
      const existing = hoursByDay.get(dayOfWeek);

      return {
        dayOfWeek,
        isClosed: existing ? existing.isClosed : true,
        is24Hours: existing?.is24Hours ?? false,
        periods: (existing?.periods ?? []).map((period) => ({ ...period })),
      };
    }),
  };
}

function firstErrorMessage(error: unknown): string | null {
  if (!error) {
    return null;
  }

  if (Array.isArray(error)) {
    for (const item of error) {
      const message = firstErrorMessage(item);

      if (message) {
        return message;
      }
    }

    return null;
  }

  if (typeof error === 'object') {
    const record = error as Record<string, unknown>;

    if (typeof record.message === 'string' && record.message) {
      return record.message;
    }

    for (const value of Object.values(record)) {
      const message = firstErrorMessage(value);

      if (message) {
        return message;
      }
    }
  }

  return null;
}

export default function PlaceFormDialog({
  open,
  mode,
  tripId,
  place,
  onClose,
  onSaved,
}: PlaceFormDialogProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const timezoneSuggestions = useMemo(() => getTimezoneSuggestions(), []);
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PlaceFormInput, unknown, CreatePlaceInput>({
    resolver: zodResolver(createPlaceSchema),
    defaultValues: emptyValues(),
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    reset(toFormValues(place));
  }, [open, place, reset]);

  function handleClose() {
    setFormError(null);
    onClose();
  }

  async function onSubmit(values: CreatePlaceInput) {
    setFormError(null);

    try {
      const saved =
        mode === 'edit' && place
          ? await updatePlaceRequest(place.id, values)
          : await createPlaceRequest(tripId, values);

      onSaved(saved);
      handleClose();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Unable to save this location. Please try again.'
      );
    }
  }

  return (
    <Dialog
      open={open}
      title={mode === 'create' ? 'Add location' : 'Edit location'}
      description={
        mode === 'create'
          ? 'Save a place you want to visit on this trip.'
          : 'Update the details for this location.'
      }
      onClose={handleClose}
      panelClassName="place-dialog-panel"
    >
      <form className="trip-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {formError ? (
          <div className="trip-form-error" role="alert">
            {formError}
          </div>
        ) : null}

        <div className="trip-field">
          <label className="trip-label" htmlFor="place-name">
            Location name
          </label>
          <input
            className="trip-input"
            id="place-name"
            type="text"
            placeholder="Prem Mandir"
            aria-invalid={errors.name ? 'true' : 'false'}
            aria-describedby={errors.name ? 'place-name-error' : undefined}
            {...register('name')}
          />
          {errors.name ? (
            <p className="trip-error" id="place-name-error">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div className="trip-form-row">
          <div className="trip-field">
            <label className="trip-label" htmlFor="place-category">
              Category
            </label>
            <input
              className="trip-input"
              id="place-category"
              type="text"
              placeholder="Temple, museum, viewpoint..."
              {...register('category')}
            />
            {errors.category ? (
              <p className="trip-error">{errors.category.message}</p>
            ) : null}
          </div>

          <div className="trip-field">
            <label className="trip-label" htmlFor="place-address">
              Address
            </label>
            <input
              className="trip-input"
              id="place-address"
              type="text"
              placeholder="Street, city, region"
              {...register('address')}
            />
            {errors.address ? (
              <p className="trip-error">{errors.address.message}</p>
            ) : null}
          </div>
        </div>

        <div className="trip-field">
          <label className="trip-label" htmlFor="place-description">
            Description
          </label>
          <textarea
            className="trip-textarea"
            id="place-description"
            rows={3}
            placeholder="What makes this place worth visiting?"
            {...register('description')}
          />
          {errors.description ? (
            <p className="trip-error">{errors.description.message}</p>
          ) : null}
        </div>

        <div className="trip-field">
          <label className="trip-label" htmlFor="place-image-url">
            Image URL
          </label>
          <input
            className="trip-input"
            id="place-image-url"
            type="url"
            placeholder="https://example.com/photo.jpg"
            aria-invalid={errors.imageUrl ? 'true' : 'false'}
            aria-describedby={
              errors.imageUrl ? 'place-image-url-error' : undefined
            }
            {...register('imageUrl')}
          />
          {errors.imageUrl ? (
            <p className="trip-error" id="place-image-url-error">
              {errors.imageUrl.message}
            </p>
          ) : null}
        </div>

        <div className="trip-form-row">
          <div className="trip-field">
            <label className="trip-label" htmlFor="place-latitude">
              Latitude
            </label>
            <input
              className="trip-input"
              id="place-latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              placeholder="27.5820"
              aria-invalid={errors.latitude ? 'true' : 'false'}
              aria-describedby={
                errors.latitude ? 'place-latitude-error' : undefined
              }
              {...register('latitude')}
            />
            {errors.latitude ? (
              <p className="trip-error" id="place-latitude-error">
                {errors.latitude.message}
              </p>
            ) : null}
          </div>

          <div className="trip-field">
            <label className="trip-label" htmlFor="place-longitude">
              Longitude
            </label>
            <input
              className="trip-input"
              id="place-longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              placeholder="77.7000"
              aria-invalid={errors.longitude ? 'true' : 'false'}
              aria-describedby={
                errors.longitude ? 'place-longitude-error' : undefined
              }
              {...register('longitude')}
            />
            {errors.longitude ? (
              <p className="trip-error" id="place-longitude-error">
                {errors.longitude.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="trip-field">
          <label className="trip-label" htmlFor="place-timezone">
            Timezone
          </label>
          <input
            className="trip-input"
            id="place-timezone"
            type="text"
            list="place-timezone-options"
            placeholder="Asia/Kolkata"
            autoComplete="off"
            aria-invalid={errors.timezone ? 'true' : 'false'}
            aria-describedby="place-timezone-hint"
            {...register('timezone')}
          />
          <datalist id="place-timezone-options">
            {timezoneSuggestions.map((timezone) => (
              <option key={timezone} value={timezone} />
            ))}
          </datalist>
          {errors.timezone ? (
            <p className="trip-error">{errors.timezone.message}</p>
          ) : (
            <p className="place-hint" id="place-timezone-hint">
              Use the destination&apos;s IANA timezone, for example
              Asia/Kolkata.
            </p>
          )}
        </div>

        <fieldset className="place-hours">
          <legend className="trip-label">Opening hours</legend>
          <p className="place-hint">
            Set times in 24-hour format. Add multiple periods per day, mark a
            day 24 hours, or mark it closed.
          </p>

          <Controller
            control={control}
            name="openingHours"
            render={({ field, fieldState }) => (
              <OpeningHoursEditor
                value={field.value}
                onChange={field.onChange}
                errorMessage={firstErrorMessage(fieldState.error)}
              />
            )}
          />
        </fieldset>

        <div className="trip-form-actions">
          <button
            className="trip-btn trip-btn-ghost"
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            className="trip-btn trip-btn-primary"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle className="trip-spinner" size={17} />
            ) : mode === 'create' ? (
              <Plus size={17} />
            ) : (
              <Save size={17} />
            )}
            {isSubmitting
              ? 'Saving...'
              : mode === 'create'
                ? 'Add location'
                : 'Save changes'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
