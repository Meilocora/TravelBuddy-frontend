import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { tripPlan, tripTurn } from '../test-utils/tripPlans';

const mockStart =
  jest.fn<
    (message: string, model?: string, journeyId?: number) => Promise<any>
  >();
const mockSend =
  jest.fn<(planId: number, message: string, model?: string) => Promise<any>>();
const mockFetchPlan = jest.fn<(planId: number) => Promise<any>>();
const mockImport = jest.fn<(planId: number) => Promise<any>>();
const mockApply = jest.fn<(planId: number) => Promise<any>>();
jest.mock('../utils/http/trip_planner', () => ({
  startTripPlan: (message: string, model?: string, journeyId?: number) =>
    mockStart(message, model, journeyId),
  sendTripPlanMessage: (planId: number, message: string, model?: string) =>
    mockSend(planId, message, model),
  fetchTripPlan: (planId: number) => mockFetchPlan(planId),
  importTripPlan: (planId: number) => mockImport(planId),
  applyTripPlan: (planId: number) => mockApply(planId),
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

import TripPlanChat, { formatElapsed, POLL_INTERVAL_MS } from './TripPlanChat';
import { renderWithProviders } from '../test-utils/render';

async function renderChat(planId?: number, journeyId?: number) {
  const navigation = {
    setOptions: jest.fn(),
    setParams: jest.fn(),
    navigate: jest.fn(),
  };
  renderWithProviders(
    <TripPlanChat
      navigation={navigation as any}
      route={
        {
          key: 'k',
          name: 'TripPlanChat',
          params: { planId, journeyId },
        } as any
      }
    />,
  );
  await act(async () => {});
  return navigation;
}

async function send(text: string) {
  fireEvent.changeText(screen.getByLabelText('Message to the planner'), text);
  await act(async () => fireEvent.press(screen.getByLabelText('Send')));
}

/** Lets the next poll run and its answer arrive. */
async function poll() {
  await act(async () => {
    jest.advanceTimersByTime(POLL_INTERVAL_MS);
  });
}

beforeEach(async () => {
  jest.useRealTimers();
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
  it('starts a chat, shows the steps while it works and then the answer', async () => {
    jest.useFakeTimers();
    const running = tripPlan({
      title: 'Two weeks in Portugal in May',
      chat: [],
      draft: null,
      costUsd: 0.11,
      turnStatus: 'running',
      turn: tripTurn({ message: 'Two weeks in Portugal in May' }),
    });
    mockStart.mockResolvedValue({ status: 202, plan: running });
    mockFetchPlan
      .mockResolvedValueOnce({
        status: 200,
        plan: {
          ...running,
          turn: tripTurn({
            message: 'Two weeks in Portugal in May',
            costUsd: 0.12,
            steps: [
              { kind: 'context', detail: null, at: '2026-12-23T10:00:01Z' },
              {
                kind: 'search',
                detail: 'train Lisbon Porto',
                at: '2026-12-23T10:00:05Z',
              },
            ],
          }),
        },
      })
      .mockResolvedValue({ status: 200, plan: tripPlan() });
    const navigation = await renderChat();

    expect(screen.getByText('Plan a trip with Claude')).toBeTruthy();
    await send('Two weeks in Portugal in May');

    expect(mockStart).toHaveBeenCalledWith(
      'Two weeks in Portugal in May',
      undefined,
      undefined,
    );
    expect(navigation.setParams).toHaveBeenCalledWith({ planId: 4 });
    expect(screen.getByText(/Claude Sonnet 5\.5 is working/)).toBeTruthy();
    expect(mockFetchPlan).not.toHaveBeenCalled();

    await poll();
    expect(mockFetchPlan).toHaveBeenCalledWith(4);
    expect(screen.getByText('Looked at your journeys')).toBeTruthy();
    expect(screen.getByText('Searched “train Lisbon Porto”')).toBeTruthy();
    expect(screen.getByText('$0.12 so far')).toBeTruthy();

    await poll();
    expect(screen.queryByText(/is working/)).toBeNull();
    expect(screen.getByText('draft')).toBeTruthy(); // bold part of the answer
    expect(screen.getByText('Portugal Coast')).toBeTruthy();
    expect(screen.getByText(/1\.5\.2027 – 14\.5\.2027 · 1 stage/)).toBeTruthy();
    expect(
      screen.getByText('This answer cost $0.31 · chat so far $0.42'),
    ).toBeTruthy();

    // Nothing is fetched anymore once the answer is there
    const calls = mockFetchPlan.mock.calls.length;
    await poll();
    expect(mockFetchPlan.mock.calls.length).toBe(calls);
  });

  it('picks up a turn that is still running when the chat is opened', async () => {
    jest.useFakeTimers();
    mockFetchPlan.mockResolvedValue({
      status: 200,
      plan: tripPlan({
        turnStatus: 'running',
        turn: tripTurn({
          model: 'claude-opus-5-5',
          steps: [
            {
              kind: 'draft_checked',
              detail: null,
              problems: 2,
              at: '2026-12-23T10:00:01Z',
            },
          ],
        }),
      }),
    });
    await renderChat(4);

    expect(screen.getByText('Cheaper hotels please')).toBeTruthy();
    expect(screen.getByText(/Claude Opus 5\.5 is working/)).toBeTruthy();
    expect(
      screen.getByText('Checked the draft: 2 problems to fix'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Send').props.accessibilityState).toEqual({
      disabled: true,
    });

    await poll();
    expect(mockFetchPlan).toHaveBeenCalledTimes(2);
  });

  it('says so when polling fails, and keeps polling', async () => {
    jest.useFakeTimers();
    mockFetchPlan
      .mockResolvedValueOnce({
        status: 200,
        plan: tripPlan({ turnStatus: 'running', turn: tripTurn() }),
      })
      .mockResolvedValue({ status: 500, error: 'Network Error' });
    await renderChat(4);

    await poll();
    expect(screen.queryByText(/No connection right now/)).toBeNull();
    await poll();
    expect(screen.getByText(/No connection right now/)).toBeTruthy();
    expect(mockFetchPlan).toHaveBeenCalledTimes(3);
  });

  it('shows a failed turn and sends its message again', async () => {
    mockFetchPlan.mockResolvedValue({
      status: 200,
      plan: tripPlan({
        turnStatus: 'failed',
        turn: tripTurn({
          status: 'failed',
          error: 'The AI declined this request.',
          costUsd: 0.12,
        }),
      }),
    });
    mockSend.mockResolvedValue({
      status: 202,
      plan: tripPlan({ turnStatus: 'running', turn: tripTurn() }),
    });
    await renderChat(4);

    expect(screen.getByText('The AI declined this request.')).toBeTruthy();
    expect(screen.getByText('This attempt cost $0.12.')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('Send again')));

    expect(mockSend).toHaveBeenCalledWith(
      4,
      'Cheaper hotels please',
      undefined,
    );
    expect(screen.getByText(/is working/)).toBeTruthy();
  });

  it('continues a saved chat with the chosen model', async () => {
    mockFetchPlan.mockResolvedValue({ status: 200, plan: tripPlan() });
    mockSend.mockResolvedValue({
      status: 202,
      plan: tripPlan({ turnStatus: 'running', turn: tripTurn() }),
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

  it('keeps the message when the planner cannot start', async () => {
    mockStart.mockResolvedValue({
      status: 503,
      error: 'The trip planner is not configured on this server.',
    });
    await renderChat();

    await send('Plan Iceland');

    expect(
      screen.getByText('The trip planner is not configured on this server.'),
    ).toBeTruthy();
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

  describe('editing a journey', () => {
    const editPlan = (overrides = {}) =>
      tripPlan({
        kind: 'edit',
        title: 'Edit: Portugal Coast',
        journeyId: 42,
        changes: [
          {
            action: 'changed',
            kind: 'stage',
            name: 'Lisbon',
            stage: 'Lisbon',
            fields: [{ field: 'budget', old: 800, new: 900 }],
          },
          {
            action: 'added',
            kind: 'activity',
            name: 'Fado evening',
            stage: 'Lisbon',
          },
        ],
        ...overrides,
      });

    it('starts a chat that changes the journey it was opened from', async () => {
      mockStart.mockResolvedValue({
        status: 202,
        plan: editPlan({ chat: [], draft: null, turn: tripTurn() }),
      });
      await renderChat(undefined, 42);

      expect(screen.getByText('Change your journey with Claude')).toBeTruthy();
      expect(
        screen.getByText('Add two days at the end, somewhere by the sea.'),
      ).toBeTruthy();
      await send('Add a day in Sintra');

      expect(mockStart).toHaveBeenCalledWith(
        'Add a day in Sintra',
        undefined,
        42,
      );
    });

    it('lists the changes and applies them to the journey', async () => {
      mockFetchPlan.mockResolvedValue({ status: 200, plan: editPlan() });
      mockApply.mockResolvedValue({ status: 200, journeyId: 42 });
      const navigation = await renderChat(4);

      expect(screen.getByText('2 changes to your journey')).toBeTruthy();
      fireEvent.press(screen.getByLabelText('View changes to Portugal Coast'));
      expect(screen.getByText('Stage changed')).toBeTruthy();
      expect(screen.getByText('Budget: 800 € → 900 €')).toBeTruthy();
      expect(screen.getByText('New activity · Lisbon')).toBeTruthy();
      expect(screen.getByText('Fado evening')).toBeTruthy();
      // An edit is applied, not imported as a new journey
      expect(screen.queryByText('Create journey')).toBeNull();
      await act(async () => fireEvent.press(screen.getByText('Apply changes')));

      expect(mockApply).toHaveBeenCalledWith(4);
      expect(mockImport).not.toHaveBeenCalled();
      expect(mockRefreshData).toHaveBeenCalled();
      expect(navigation.navigate).toHaveBeenCalledWith(
        'JourneyBottomTabsNavigator',
        { screen: 'Planning', params: { journeyId: 42 } },
      );
    });

    it('shows the whole changed journey from the changes', async () => {
      mockFetchPlan.mockResolvedValue({ status: 200, plan: editPlan() });
      await renderChat(4);

      fireEvent.press(screen.getByLabelText('View changes to Portugal Coast'));
      fireEvent.press(screen.getByText('View the whole changed journey'));

      expect(screen.getByText('Stay: Hotel Alfama')).toBeTruthy();
    });

    it('explains why changes could not be applied', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockFetchPlan.mockResolvedValue({ status: 200, plan: editPlan() });
      mockApply.mockResolvedValue({
        status: 409,
        error: 'The journey was changed in the app since the planner read it.',
      });
      await renderChat(4);

      fireEvent.press(screen.getByLabelText('View changes to Portugal Coast'));
      await act(async () => fireEvent.press(screen.getByText('Apply changes')));

      expect(alert).toHaveBeenCalledWith(
        'Could not apply the changes',
        'The journey was changed in the app since the planner read it.',
      );
      // The chat stays open, so the planner can read the journey again
      expect(screen.getByLabelText('Message to the planner')).toBeTruthy();
    });

    it('blocks applying while the draft has problems', async () => {
      mockFetchPlan.mockResolvedValue({
        status: 200,
        plan: editPlan({
          draftErrors: [
            {
              location: 'stages[0].budget',
              messages: ['Budget is too small.'],
            },
          ],
        }),
      });
      await renderChat(4);

      expect(screen.getByText('1 problem to fix before applying')).toBeTruthy();
      fireEvent.press(screen.getByLabelText('View changes to Portugal Coast'));
      await act(async () => fireEvent.press(screen.getByText('Apply changes')));
      expect(mockApply).not.toHaveBeenCalled();
    });

    it('offers the journey once the changes are applied', async () => {
      mockFetchPlan.mockResolvedValue({
        status: 200,
        plan: editPlan({ status: 'applied' }),
      });
      const navigation = await renderChat(4);

      expect(screen.getByText('The changes are in your journey.')).toBeTruthy();
      expect(screen.queryByLabelText('Message to the planner')).toBeNull();
      fireEvent.press(screen.getByText('Open journey'));
      expect(navigation.navigate).toHaveBeenCalledWith(
        'JourneyBottomTabsNavigator',
        { screen: 'Planning', params: { journeyId: 42 } },
      );
    });
  });
});
