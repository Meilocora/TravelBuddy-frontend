import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { tripPlan } from '../test-utils/tripPlans';

const mockStart = jest.fn<(message: string, model?: string) => Promise<any>>();
const mockSend =
  jest.fn<(planId: number, message: string, model?: string) => Promise<any>>();
const mockFetchPlan = jest.fn<(planId: number) => Promise<any>>();
const mockImport = jest.fn<(planId: number) => Promise<any>>();
jest.mock('../utils/http/trip_planner', () => ({
  startTripPlan: (message: string, model?: string) => mockStart(message, model),
  sendTripPlanMessage: (planId: number, message: string, model?: string) =>
    mockSend(planId, message, model),
  fetchTripPlan: (planId: number) => mockFetchPlan(planId),
  importTripPlan: (planId: number) => mockImport(planId),
}));

jest.mock('../utils/http/user', () => ({
  fetchAiModels: async () => ({
    catalog: jest.requireActual<typeof import('../test-utils/aiModels')>(
      '../test-utils/aiModels',
    ).AI_MODEL_CATALOG,
    status: 200,
  }),
}));

const mockRefreshData = jest.fn(async () => {});
jest.mock('../hooks/useAppData', () => ({
  useAppData: () => ({ fetchStageCountryPlaceAndMediaData: mockRefreshData }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import TripPlanChat, { formatElapsed } from './TripPlanChat';
import { renderWithProviders } from '../test-utils/render';

async function renderChat(planId?: number) {
  const navigation = {
    setOptions: jest.fn(),
    setParams: jest.fn(),
    navigate: jest.fn(),
  };
  renderWithProviders(
    <TripPlanChat
      navigation={navigation as any}
      route={{ key: 'k', name: 'TripPlanChat', params: { planId } } as any}
    />,
  );
  await act(async () => {});
  return navigation;
}

async function send(text: string) {
  fireEvent.changeText(screen.getByLabelText('Message to the planner'), text);
  await act(async () => fireEvent.press(screen.getByLabelText('Send')));
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('formatElapsed', () => {
  it('shows minutes and seconds', () => {
    expect(formatElapsed(5)).toBe('0:05');
    expect(formatElapsed(125)).toBe('2:05');
  });
});

describe('TripPlanChat', () => {
  it('starts a new chat and shows the answer and the draft', async () => {
    mockStart.mockResolvedValue({
      status: 201,
      plan: tripPlan(),
      reply: 'Here is a draft for you.',
      costUsd: 0.31,
    });
    const navigation = await renderChat();

    expect(screen.getByText('Plan a trip with Claude')).toBeTruthy();
    await send('Two weeks in Portugal in May');

    expect(mockStart).toHaveBeenCalledWith(
      'Two weeks in Portugal in May',
      undefined,
    );
    expect(navigation.setParams).toHaveBeenCalledWith({ planId: 4 });
    expect(screen.getByText('draft')).toBeTruthy(); // bold part of the answer
    expect(screen.getByText('Portugal Coast')).toBeTruthy();
    expect(screen.getByText(/1\.5\.2027 – 14\.5\.2027 · 1 stage/)).toBeTruthy();
    expect(
      screen.getByText('This answer cost $0.31 · chat so far $0.42'),
    ).toBeTruthy();
  });

  it('continues a saved chat with the chosen model', async () => {
    mockFetchPlan.mockResolvedValue({ status: 200, plan: tripPlan() });
    mockSend.mockResolvedValue({
      status: 200,
      plan: tripPlan(),
      costUsd: 0.1,
    });
    await renderChat(4);

    expect(mockFetchPlan).toHaveBeenCalledWith(4);
    expect(screen.getByText('Two weeks in Portugal in May')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Choose AI model'));
    await act(async () =>
      fireEvent.press(screen.getByLabelText('Claude Opus 5.5')),
    );
    await send('Cheaper hotels please');

    expect(mockSend).toHaveBeenCalledWith(
      4,
      'Cheaper hotels please',
      'claude-opus-5-5',
    );
  });

  it('keeps the message and shows the cost when a turn fails', async () => {
    mockStart.mockResolvedValue({
      status: 500,
      error: 'The planner did not finish.',
      costUsd: 0.12,
    });
    await renderChat();

    await send('Plan Iceland');

    expect(screen.getByText('The planner did not finish.')).toBeTruthy();
    expect(screen.getByText('This attempt cost $0.12.')).toBeTruthy();
    expect(screen.getByLabelText('Message to the planner').props.value).toBe(
      'Plan Iceland',
    );
  });

  it('creates the journey from the draft and opens it', async () => {
    mockFetchPlan.mockResolvedValue({ status: 200, plan: tripPlan() });
    mockImport.mockResolvedValue({ status: 201, journeyId: 42 });
    const navigation = await renderChat(4);

    fireEvent.press(screen.getByLabelText('View draft Portugal Coast'));
    expect(screen.getByText('Stay: Hotel Alfama')).toBeTruthy();
    expect(screen.getByText('Train: Lisbon → Porto')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('Create journey')));

    expect(mockImport).toHaveBeenCalledWith(4);
    expect(mockRefreshData).toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith(
      'JourneyBottomTabsNavigator',
      { screen: 'Planning', params: { journeyId: 42 } },
    );
  });

  it('lists the problems of a draft and blocks the import', async () => {
    mockFetchPlan.mockResolvedValue({
      status: 200,
      plan: tripPlan({
        draftErrors: [
          { location: 'stages[0].budget', messages: ['Budget is too small.'] },
        ],
      }),
    });
    await renderChat(4);

    expect(screen.getByText('1 problem to fix before the import')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('View draft Portugal Coast'));
    expect(
      screen.getByText('Stage 1 (Lisbon) › budget: Budget is too small.'),
    ).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('Create journey')));
    expect(mockImport).not.toHaveBeenCalled();
  });

  it('shows problems the import found', async () => {
    mockFetchPlan.mockResolvedValue({ status: 200, plan: tripPlan() });
    mockImport.mockResolvedValue({
      status: 400,
      errors: [{ location: 'name', messages: ['Name is taken.'] }],
    });
    await renderChat(4);

    fireEvent.press(screen.getByLabelText('View draft Portugal Coast'));
    await act(async () => fireEvent.press(screen.getByText('Create journey')));

    expect(screen.getByText('name: Name is taken.')).toBeTruthy();
  });

  it('offers the journey instead of the input after the import', async () => {
    mockFetchPlan.mockResolvedValue({
      status: 200,
      plan: tripPlan({ status: 'imported', journeyId: 42 }),
    });
    const navigation = await renderChat(4);

    expect(screen.queryByLabelText('Message to the planner')).toBeNull();
    fireEvent.press(screen.getByText('Open journey'));
    expect(navigation.navigate).toHaveBeenCalledWith(
      'JourneyBottomTabsNavigator',
      { screen: 'Planning', params: { journeyId: 42 } },
    );
  });
});
