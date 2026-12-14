'use client';

import { Plus, Trash2 } from 'lucide-react';
import { DAY_LABELS, ORDERED_WEEKDAYS } from '@/types/place';
import './TripPlaces.css';

export type OpeningHoursFormPeriod = {
  openTime: string;
  closeTime: string;
};

export type OpeningHoursFormDay = {
  dayOfWeek: number;
  isClosed: boolean;
  is24Hours: boolean;
  periods: OpeningHoursFormPeriod[];
};

export type OpeningHoursFormDayInput = {
  dayOfWeek: number;
  isClosed?: boolean;
  is24Hours?: boolean;
  periods?: OpeningHoursFormPeriod[];
};

const DEFAULT_PERIOD: OpeningHoursFormPeriod = {
  openTime: '09:00',
  closeTime: '17:00',
};

const MAX_PERIODS_PER_DAY = 8;

export function createDefaultSchedule(): OpeningHoursFormDay[] {
  return ORDERED_WEEKDAYS.map((dayOfWeek) => ({
    dayOfWeek,
    isClosed: false,
    is24Hours: false,
    periods: [{ ...DEFAULT_PERIOD }],
  }));
}

function normalizeSchedule(
  value: OpeningHoursFormDayInput[] | undefined
): OpeningHoursFormDay[] {
  const byDay = new Map((value ?? []).map((day) => [day.dayOfWeek, day]));

  return ORDERED_WEEKDAYS.map((dayOfWeek) => {
    const day = byDay.get(dayOfWeek);

    if (!day) {
      return { dayOfWeek, isClosed: true, is24Hours: false, periods: [] };
    }

    return {
      dayOfWeek,
      isClosed: day.isClosed ?? false,
      is24Hours: day.is24Hours ?? false,
      periods: (day.periods ?? []).map((period) => ({
        openTime: period.openTime,
        closeTime: period.closeTime,
      })),
    };
  });
}

type OpeningHoursEditorProps = {
  value: OpeningHoursFormDayInput[] | undefined;
  onChange: (value: OpeningHoursFormDay[]) => void;
  errorMessage?: string | null;
};

export default function OpeningHoursEditor({
  value,
  onChange,
  errorMessage = null,
}: OpeningHoursEditorProps) {
  const schedule = normalizeSchedule(value);

  function updateDay(
    index: number,
    updater: (day: OpeningHoursFormDay) => OpeningHoursFormDay
  ) {
    onChange(schedule.map((day, dayIndex) => (dayIndex === index ? updater(day) : day)));
  }

  function toggleClosed(index: number, isClosed: boolean) {
    updateDay(index, (day) => {
      if (isClosed) {
        return { ...day, isClosed: true, is24Hours: false };
      }

      return {
        ...day,
        isClosed: false,
        periods:
          day.periods.length > 0 ? day.periods : [{ ...DEFAULT_PERIOD }],
      };
    });
  }

  function toggleAllDay(index: number, is24Hours: boolean) {
    updateDay(index, (day) => {
      if (is24Hours) {
        return { ...day, isClosed: false, is24Hours: true };
      }

      return {
        ...day,
        is24Hours: false,
        periods:
          day.periods.length > 0 ? day.periods : [{ ...DEFAULT_PERIOD }],
      };
    });
  }

  function updatePeriod(
    dayIndex: number,
    periodIndex: number,
    field: keyof OpeningHoursFormPeriod,
    fieldValue: string
  ) {
    updateDay(dayIndex, (day) => ({
      ...day,
      periods: day.periods.map((period, index) =>
        index === periodIndex ? { ...period, [field]: fieldValue } : period
      ),
    }));
  }

  function addPeriod(dayIndex: number) {
    updateDay(dayIndex, (day) => ({
      ...day,
      periods:
        day.periods.length >= MAX_PERIODS_PER_DAY
          ? day.periods
          : [...day.periods, { ...DEFAULT_PERIOD }],
    }));
  }

  function removePeriod(dayIndex: number, periodIndex: number) {
    updateDay(dayIndex, (day) => ({
      ...day,
      periods: day.periods.filter((_, index) => index !== periodIndex),
    }));
  }

  return (
    <div className="place-hours-list">
      {schedule.map((day, dayIndex) => {
        const dayLabel = DAY_LABELS[day.dayOfWeek];
        const showPeriods = !day.isClosed && !day.is24Hours;

        return (
          <div className="place-hours-row" key={day.dayOfWeek}>
            <span className="place-hours-day">{dayLabel}</span>

            <div className="place-hours-flags">
              <label className="place-closed-toggle">
                <input
                  type="checkbox"
                  checked={day.isClosed}
                  onChange={(event) =>
                    toggleClosed(dayIndex, event.target.checked)
                  }
                />
                Closed
              </label>
              <label className="place-closed-toggle">
                <input
                  type="checkbox"
                  checked={day.is24Hours}
                  disabled={day.isClosed}
                  onChange={(event) =>
                    toggleAllDay(dayIndex, event.target.checked)
                  }
                />
                24 hours
              </label>
            </div>

            {showPeriods ? (
              <div className="place-hours-periods">
                {day.periods.map((period, periodIndex) => (
                  <div
                    className="place-hours-period"
                    key={`${day.dayOfWeek}-${periodIndex}`}
                  >
                    <input
                      className="trip-input"
                      type="time"
                      aria-label={`${dayLabel} opening time ${periodIndex + 1}`}
                      value={period.openTime}
                      onChange={(event) =>
                        updatePeriod(
                          dayIndex,
                          periodIndex,
                          'openTime',
                          event.target.value
                        )
                      }
                    />
                    <span aria-hidden="true">–</span>
                    <input
                      className="trip-input"
                      type="time"
                      aria-label={`${dayLabel} closing time ${periodIndex + 1}`}
                      value={period.closeTime}
                      onChange={(event) =>
                        updatePeriod(
                          dayIndex,
                          periodIndex,
                          'closeTime',
                          event.target.value
                        )
                      }
                    />
                    <button
                      className="trip-icon-btn trip-icon-btn-danger"
                      type="button"
                      aria-label={`Remove ${dayLabel} hours ${periodIndex + 1}`}
                      title="Remove hours"
                      disabled={day.periods.length <= 1}
                      onClick={() => removePeriod(dayIndex, periodIndex)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                <button
                  className="trip-btn trip-btn-ghost place-hours-add"
                  type="button"
                  onClick={() => addPeriod(dayIndex)}
                  disabled={day.periods.length >= MAX_PERIODS_PER_DAY}
                >
                  <Plus size={14} />
                  Add hours
                </button>
              </div>
            ) : (
              <span className="place-hours-summary">
                {day.isClosed ? 'Closed all day' : 'Open 24 hours'}
              </span>
            )}
          </div>
        );
      })}

      {errorMessage ? (
        <p className="trip-error place-hours-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
