import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';

import BookingSearchButton from './BookingSearchButton';
import { Stage } from '../../models';
import { renderWithProviders } from '../../test-utils/render';
import { markOffline, markOnline } from '../../utils/offline/connectivity';

const LABEL = 'Search on Booking.com';

// far in the future, so the test does not depend on today's date
function createStage(booked = false): Stage {
  return {
    title: 'Kyoto',
    country: null,
    scheduled_start_time: '10.10.2099',
    scheduled_end_time: '14.10.2099',
    accommodation: { place: '', booked },
  } as unknown as Stage;
}

describe('BookingSearchButton', () => {
  afterEach(() => {
    act(() => markOnline());
    // openURL is already a mock in jest, so restoring keeps its calls
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('opens the search in the browser or the Booking.com app', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    renderWithProviders(<BookingSearchButton stage={createStage()} />);

    await act(async () => {
      fireEvent.press(screen.getByText(LABEL));
    });

    expect(openURL).toHaveBeenCalledWith(
      'https://www.booking.com/searchresults.html?ss=Kyoto&checkin=2099-10-10&checkout=2099-10-14',
    );
  });

  it('tells the user if the link cannot be opened', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    renderWithProviders(<BookingSearchButton stage={createStage()} />);

    await act(async () => {
      fireEvent.press(screen.getByText(LABEL));
    });

    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('is hidden once the accommodation is booked', () => {
    renderWithProviders(<BookingSearchButton stage={createStage(true)} />);

    expect(screen.queryByText(LABEL)).toBeNull();
  });

  it('does nothing while offline', () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    renderWithProviders(<BookingSearchButton stage={createStage()} />);

    act(() => markOffline());
    fireEvent.press(screen.getByText(LABEL));

    expect(openURL).not.toHaveBeenCalled();
  });
});
