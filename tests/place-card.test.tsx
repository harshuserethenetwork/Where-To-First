// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import PlaceCard from '@/features/trip-places/components/PlaceCard';
import type { PlaceDto } from '@/types/place';

afterEach(cleanup);

function makePlace(): PlaceDto {
  return {
    id: 'dddddddddddddddddddddddd',
    tripId: 'cccccccccccccccccccccccc',
    name: 'Prem Mandir',
    description: null,
    latitude: 27.582,
    longitude: 77.7,
    address: 'Vrindavan',
    category: 'Temple',
    imageUrl: null,
    timezone: 'Asia/Kolkata',
    openingHours: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function renderCard(
  openingStatus: Parameters<typeof PlaceCard>[0]['openingStatus']
) {
  return render(
    <PlaceCard
      place={makePlace()}
      openingStatus={openingStatus}
      onEdit={() => undefined}
      onDelete={() => undefined}
    />
  );
}

describe('PlaceCard opening status', () => {
  it('renders the status label and remaining time', () => {
    renderCard({ kind: 'closing-soon', minutesUntilChange: 25 });

    expect(screen.getByText('Closing soon')).toBeTruthy();
    expect(screen.getByText('Closes in 25 min')).toBeTruthy();
  });

  it('renders an Open label without a detail line', () => {
    renderCard({ kind: 'open', minutesUntilChange: 180 });

    expect(screen.getByText('Open')).toBeTruthy();
    expect(screen.queryByText(/Closes in/)).toBeNull();
  });

  it('renders an unavailable status for missing hours', () => {
    renderCard({ kind: 'unavailable', minutesUntilChange: null });

    expect(screen.getByText('Hours unavailable')).toBeTruthy();
  });

  it('renders no status when none is supplied', () => {
    renderCard(null);

    expect(screen.queryByText('Open')).toBeNull();
    expect(screen.queryByText('Closed')).toBeNull();
  });
});
