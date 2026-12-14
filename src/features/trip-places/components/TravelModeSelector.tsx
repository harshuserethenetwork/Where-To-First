'use client';

import { Bike, Bus, Car, Footprints } from 'lucide-react';
import {
  TRAVEL_MODE_OPTIONS,
  type TravelMode,
} from '@/features/trip-places/lib/google-maps-directions';
import './TripPlaces.css';

const MODE_ICONS: Record<TravelMode, typeof Car> = {
  driving: Car,
  walking: Footprints,
  bicycling: Bike,
  transit: Bus,
};

type TravelModeSelectorProps = {
  value: TravelMode;
  onChange: (mode: TravelMode) => void;
};

export default function TravelModeSelector({
  value,
  onChange,
}: TravelModeSelectorProps) {
  return (
    <div className="place-sort" role="group" aria-label="Travel mode">
      {TRAVEL_MODE_OPTIONS.map(({ value: mode, label }) => {
        const Icon = MODE_ICONS[mode];
        const isActive = value === mode;

        return (
          <button
            key={mode}
            className={`place-sort-btn${isActive ? ' active' : ''}`}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(mode)}
          >
            <Icon aria-hidden="true" size={14} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
