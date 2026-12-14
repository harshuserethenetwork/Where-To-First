// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import PlaceCard from '@/features/trip-places/components/PlaceCard';
import type { Coordinates } from '@/features/trip-places/lib/distance';
import type { TravelMode } from '@/features/trip-places/lib/google-maps-directions';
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

function renderDirections({
  place = makePlace(),
  origin = null,
  travelMode,
}: {
  place?: PlaceDto;
  origin?: Coordinates | null;
  travelMode?: TravelMode;
} = {}) {
  return render(
    <PlaceCard
      place={place}
      origin={origin}
      travelMode={travelMode}
      onEdit={() => undefined}
      onDelete={() => undefined}
    />
  );
}

function directionsLink(): HTMLAnchorElement {
  const link = screen.getByRole('link', {
    name: /Get directions to Prem Mandir/i,
  });

  return link as HTMLAnchorElement;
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

describe('PlaceCard directions', () => {
  it('links to Google Maps with the destination when no origin is known', () => {
    renderDirections();

    const link = directionsLink();
    const url = new URL(link.getAttribute('href') as string);

    expect(url.origin).toBe('https://www.google.com');
    expect(url.pathname).toBe('/maps/dir/');
    expect(url.searchParams.get('api')).toBe('1');
    expect(url.searchParams.get('destination')).toBe('27.582,77.7');
    expect(url.searchParams.get('origin')).toBeNull();
    expect(url.searchParams.get('travelmode')).toBe('driving');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('includes the current location origin and selected travel mode', () => {
    renderDirections({
      origin: { latitude: 28.6139, longitude: 77.209 },
      travelMode: 'walking',
    });

    const url = new URL(directionsLink().getAttribute('href') as string);

    expect(url.searchParams.get('origin')).toBe('28.6139,77.209');
    expect(url.searchParams.get('destination')).toBe('27.582,77.7');
    expect(url.searchParams.get('travelmode')).toBe('walking');
  });

  it('shows a fallback instead of a link for invalid coordinates', () => {
    const place = { ...makePlace(), latitude: 120 };

    renderDirections({ place });

    expect(
      screen.queryByRole('link', { name: /Get directions/i })
    ).toBeNull();
    expect(screen.getByText(/Directions unavailable/i)).toBeTruthy();
  });
});

describe('PlaceCard destination copy', () => {
  const writeText = vi.fn();

  beforeEach(() => {
    writeText.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  it('copies the destination coordinates', async () => {
    writeText.mockResolvedValue(undefined);
    renderDirections();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Copy destination coordinates for Prem Mandir/i,
      })
    );

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('27.582,77.7'));
    expect(screen.getByRole('status').textContent).toMatch(
      /Destination coordinates copied/i
    );
  });

  it('reports when copying fails', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    renderDirections();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Copy destination coordinates for Prem Mandir/i,
      })
    );

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Could not copy/i)
    );
  });
});
