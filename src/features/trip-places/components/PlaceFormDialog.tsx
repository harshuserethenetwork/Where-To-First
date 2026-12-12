'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle, Plus, Save } from 'lucide-react';
import Dialog from '@/components/shared/Dialog';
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
import {
  DAY_LABELS,
  ORDERED_WEEKDAYS,
  type PlaceDto,
} from '@/types/place';
import './TripPlaces.css';

type PlaceFormDialogProps = {
  open: boolean;
  mode: 'create' | 'edit';
  tripId: string;
  place?: PlaceDto | null;
  onClose: () => void;
  onSaved: (place: PlaceDto) => void;
};

type OpeningHoursFormValue = NonNullable<PlaceFormInput['openingHours']>[number];

function buildDefaultSchedule(): OpeningHoursFormValue[] {
  return ORDERED_WEEKDAYS.map((dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    openTime: '09:00',
    closeTime: '17:00',
  }));
}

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
    openingHours: buildDefaultSchedule(),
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
        openTime: existing?.openTime ?? '',
        closeTime: existing?.closeTime ?? '',
      };
    }),
  };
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

  const openingHours =
    useWatch({ control, name: 'openingHours' }) ?? [];
  const openingHoursErrors = errors.openingHours;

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
            Set times in 24-hour format. Mark a day closed when it does not open.
          </p>

          <div className="place-hours-list">
            {ORDERED_WEEKDAYS.map((dayOfWeek, index) => {
              const dayValues = openingHours[index];
              const isClosed = dayValues?.isClosed ?? false;
              const dayErrors = openingHoursErrors?.[index];

              return (
                <div className="place-hours-row" key={dayOfWeek}>
                  <span className="place-hours-day">
                    {DAY_LABELS[dayOfWeek]}
                  </span>

                  <label className="place-closed-toggle">
                    <input
                      type="checkbox"
                      {...register(`openingHours.${index}.isClosed`)}
                    />
                    Closed
                  </label>

                  <div className="place-hours-times">
                    <input
                      className="trip-input"
                      type="time"
                      aria-label={`${DAY_LABELS[dayOfWeek]} opening time`}
                      disabled={isClosed}
                      aria-invalid={dayErrors?.openTime ? 'true' : 'false'}
                      {...register(`openingHours.${index}.openTime`)}
                    />
                    <span aria-hidden="true">–</span>
                    <input
                      className="trip-input"
                      type="time"
                      aria-label={`${DAY_LABELS[dayOfWeek]} closing time`}
                      disabled={isClosed}
                      aria-invalid={dayErrors?.closeTime ? 'true' : 'false'}
                      {...register(`openingHours.${index}.closeTime`)}
                    />
                  </div>

                  <input
                    type="hidden"
                    {...register(`openingHours.${index}.dayOfWeek`, {
                      valueAsNumber: true,
                    })}
                  />

                  {dayErrors?.openTime || dayErrors?.closeTime ? (
                    <p className="trip-error place-hours-error">
                      {dayErrors.openTime?.message ?? dayErrors.closeTime?.message}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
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
