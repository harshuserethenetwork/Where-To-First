// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TravelModeSelector from '@/features/trip-places/components/TravelModeSelector';

afterEach(cleanup);

describe('TravelModeSelector', () => {
  it('renders every supported mode and marks the active one', () => {
    render(<TravelModeSelector value="driving" onChange={() => undefined} />);

    for (const label of ['Driving', 'Walking', 'Bicycling', 'Transit']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }

    expect(
      screen.getByRole('button', { name: 'Driving' }).getAttribute('aria-pressed')
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Walking' }).getAttribute('aria-pressed')
    ).toBe('false');
  });

  it('reports the selected mode to the caller', () => {
    const onChange = vi.fn();

    render(<TravelModeSelector value="driving" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Transit' }));

    expect(onChange).toHaveBeenCalledWith('transit');
  });
});
