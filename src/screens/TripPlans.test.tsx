import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { tripPlan } from '../test-utils/tripPlans';

const mockFetchPlans = jest.fn<() => Promise<any>>();
const mockDelete = jest.fn<(planId: number) => Promise<any>>();
jest.mock('../utils/http/trip_planner', () => ({
  fetchTripPlans: () => mockFetchPlans(),
  deleteTripPlan: (planId: number) => mockDelete(planId),
}));

// Run the focus effect once, as on opening the screen
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effect, []),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import TripPlans from './TripPlans';
import { renderWithProviders } from '../test-utils/render';

async function renderList() {
  const navigation = { navigate: jest.fn() };
  renderWithProviders(<TripPlans navigation={navigation as any} />);
  await act(async () => {});
  return navigation;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('TripPlans', () => {
  it('lists the chats with their state and opens one', async () => {
    mockFetchPlans.mockResolvedValue({
      status: 200,
      plans: [
        tripPlan(),
        tripPlan({
          id: 5,
          title: 'Japan',
          status: 'imported',
          journeyId: 42,
        }),
        tripPlan({ id: 6, title: 'Iceland', hasDraft: false }),
        tripPlan({ id: 7, title: 'Chile', turnStatus: 'running' }),
        tripPlan({ id: 8, title: 'Peru', turnStatus: 'failed' }),
        tripPlan({ id: 9, title: 'Edit: Norway', kind: 'edit' }),
        tripPlan({
          id: 10,
          title: 'Edit: Spain',
          kind: 'edit',
          status: 'applied',
        }),
      ],
    });
    const navigation = await renderList();

    expect(screen.getByText('Draft ready')).toBeTruthy();
    expect(screen.getByText('Created as a journey')).toBeTruthy();
    expect(screen.getByText('In planning')).toBeTruthy();
    expect(screen.getByText('Planner is working…')).toBeTruthy();
    expect(screen.getByText('Last message failed')).toBeTruthy();
    expect(screen.getByText('Changes ready')).toBeTruthy();
    expect(screen.getByText('Changes applied')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Japan'));
    expect(navigation.navigate).toHaveBeenCalledWith('TripPlanChat', {
      planId: 5,
    });
  });

  it('invites to the first plan when there is none', async () => {
    mockFetchPlans.mockResolvedValue({ status: 200, plans: [] });
    const navigation = await renderList();

    fireEvent.press(screen.getByText('Plan a trip'));
    expect(navigation.navigate).toHaveBeenCalledWith('TripPlanChat', {});
  });

  it('deletes a chat after confirming', async () => {
    mockFetchPlans.mockResolvedValue({ status: 200, plans: [tripPlan()] });
    mockDelete.mockResolvedValue({ status: 204 });
    const alert = jest
      .spyOn(Alert, 'alert')
      .mockImplementation((_title, _message, buttons) => {
        buttons?.find((button) => button.text === 'Delete')?.onPress?.();
      });
    await renderList();

    await act(async () =>
      fireEvent.press(screen.getByLabelText('Delete Portugal Coast')),
    );

    expect(alert).toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalledWith(4);
    expect(screen.queryByText('Portugal Coast')).toBeNull();
  });
});
