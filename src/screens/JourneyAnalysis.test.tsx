import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockAnalyzeJourney = jest.fn<(journeyId: number) => Promise<any>>();
const mockFetchAnalyses = jest.fn<(journeyId: number) => Promise<any>>();
// The model each analysis request was sent with
const mockModels: (string | undefined)[] = [];
jest.mock('../utils/http/journey', () => ({
  analyzeJourney: (journeyId: number, model?: string) => {
    mockModels.push(model);
    return mockAnalyzeJourney(journeyId);
  },
  fetchAnalyses: (journeyId: number) => mockFetchAnalyses(journeyId),
}));

jest.mock('../utils/http/user', () => ({
  fetchAiModels: async () => ({
    catalog: jest.requireActual<typeof import('../test-utils/aiModels')>(
      '../test-utils/aiModels',
    ).AI_MODEL_CATALOG,
    status: 200,
  }),
}));

const mockOpenStageView = jest.fn();
jest.mock('../hooks/useOpenStageView', () => ({
  useOpenStageView: () => mockOpenStageView,
}));

jest.mock('../store/stages-context', () => ({
  StagesContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({
      findJourney: (id: number) =>
        id === 7 ? { id: 7, name: 'Japan' } : undefined,
      // Stage 13 (Nara) was deleted after the report
      findStage: (id: number) => (id === 13 ? undefined : { id }),
    }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: (props: any) => {
    const { Text } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{props.accessibilityLabel ?? null}</Text>;
  },
}));

import JourneyAnalysis from './JourneyAnalysis';
import { renderWithProviders } from '../test-utils/render';

async function renderScreen() {
  const navigation = { setOptions: jest.fn(), navigate: jest.fn() };
  renderWithProviders(
    <JourneyAnalysis
      navigation={navigation as any}
      route={
        {
          key: 'k',
          name: 'JourneyAnalysis',
          params: { journeyId: 7 },
        } as any
      }
    />,
  );
  // The saved reports are loaded first
  await act(async () => {});
  return navigation;
}

async function checkJourney(label = 'Check journey') {
  await act(async () => fireEvent.press(screen.getByText(label)));
}

const ANALYSIS = {
  summary: 'The route works, but Kyoto is rushed.',
  findings: [
    {
      severity: 'problem',
      title: 'Kyoto is too short',
      details: 'One day is not enough after a 3-hour train ride.',
      stages: ['Kyoto'],
      stageIds: [11],
    },
    {
      severity: 'suggestion',
      title: 'Visit Nara from Osaka',
      details: 'A day trip saves a hotel change.',
      stages: ['Osaka', 'Nara'],
      stageIds: [12, 13],
    },
  ],
};

// Without a time zone suffix the times are local, so the expected texts do
// not depend on where the tests run.
const SAVED = {
  ...ANALYSIS,
  id: 2,
  costUsd: 0.06,
  createdAt: '2026-12-21T10:15:00',
};
const OLDER = {
  summary: 'Osaka comes too early.',
  findings: [],
  id: 1,
  costUsd: 0.04,
  createdAt: '2026-12-20T09:05:00',
};

describe('JourneyAnalysis', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockModels.length = 0;
    mockAnalyzeJourney.mockReset();
    mockOpenStageView.mockReset();
    mockFetchAnalyses.mockReset();
    mockFetchAnalyses.mockResolvedValue({ status: 200, analyses: [] });
  });

  it('checks the journey and shows the report with its cost', async () => {
    mockAnalyzeJourney.mockResolvedValue({
      status: 200,
      analysis: { ...SAVED, costUsd: 0.0612 },
      costUsd: 0.0612,
    });
    await renderScreen();

    expect(screen.getByText('Check Japan')).toBeTruthy();
    await checkJourney();

    expect(mockAnalyzeJourney).toHaveBeenCalledWith(7);
    expect(
      screen.getByText('Checked: 21.12.2026 10:15 · cost $0.06'),
    ).toBeTruthy();
    expect(
      screen.getByText('The route works, but Kyoto is rushed.'),
    ).toBeTruthy();
    expect(screen.getByText('1 problem · 1 suggestion')).toBeTruthy();
    expect(screen.getByText('Kyoto is too short')).toBeTruthy();
    expect(screen.getByText('A day trip saves a hotel change.')).toBeTruthy();
    // Stages of a finding are shown as chips
    expect(screen.getByText('Nara')).toBeTruthy();
    // Problems and suggestions have different icons
    expect(screen.getByText('Problem')).toBeTruthy();
    expect(screen.getByText('Suggestion')).toBeTruthy();
  });

  it('shows the error and what the failed attempt cost', async () => {
    mockAnalyzeJourney.mockResolvedValue({
      status: 502,
      error: 'The AI declined this request.',
      costUsd: 0.012,
    });
    await renderScreen();

    await checkJourney();

    expect(screen.getByText('The AI declined this request.')).toBeTruthy();
    expect(screen.getByText('This attempt cost $0.01.')).toBeTruthy();
    expect(screen.getByText('Try again')).toBeTruthy();
  });

  it('checks with the chosen model, also from the report', async () => {
    mockAnalyzeJourney.mockResolvedValue({
      status: 200,
      analysis: { summary: 'All good.', findings: [] },
      costUsd: 0.03,
    });
    await renderScreen();

    expect(
      screen.getByText('Claude Sonnet 5.5 · about 8 ¢ per check'),
    ).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Choose AI model'));
    await act(async () =>
      fireEvent.press(screen.getByLabelText('Claude Opus 5.5')),
    );
    await checkJourney();
    await checkJourney('Check again');

    expect(mockModels).toEqual(['claude-opus-5-5', 'claude-opus-5-5']);
    // The picker is offered next to "Check again" as well
    expect(
      screen.getByText('Claude Opus 5.5 · about 16 ¢ per check'),
    ).toBeTruthy();
  });

  it('can check the journey again from the report', async () => {
    mockAnalyzeJourney.mockResolvedValue({
      status: 200,
      analysis: { summary: 'All good.', findings: [] },
      costUsd: 0.03,
    });
    await renderScreen();
    await checkJourney();

    expect(screen.getByText('0 problems · 0 suggestions')).toBeTruthy();
    await checkJourney('Check again');

    expect(mockAnalyzeJourney).toHaveBeenCalledTimes(2);
  });

  it('opens the latest saved report without a new check', async () => {
    mockFetchAnalyses.mockResolvedValue({
      status: 200,
      analyses: [SAVED, OLDER],
    });
    await renderScreen();

    expect(mockFetchAnalyses).toHaveBeenCalledWith(7);
    expect(screen.getByText('Kyoto is too short')).toBeTruthy();
    expect(mockAnalyzeJourney).not.toHaveBeenCalled();

    fireEvent.press(screen.getByLabelText('Report 20.12.2026 09:05'));

    expect(screen.getByText('Osaka comes too early.')).toBeTruthy();
    expect(screen.queryByText('Kyoto is too short')).toBeNull();
    expect(
      screen.getByText('Checked: 20.12.2026 09:05 · cost $0.04'),
    ).toBeTruthy();
  });

  it('shows a new check first and keeps the earlier report', async () => {
    mockFetchAnalyses.mockResolvedValue({ status: 200, analyses: [OLDER] });
    mockAnalyzeJourney.mockResolvedValue({ status: 200, analysis: SAVED });
    await renderScreen();

    await checkJourney('Check again');

    expect(screen.getByText('Kyoto is too short')).toBeTruthy();
    expect(screen.getByLabelText('Report 20.12.2026 09:05')).toBeTruthy();
  });

  it('keeps the saved report readable when a new check fails', async () => {
    mockFetchAnalyses.mockResolvedValue({ status: 200, analyses: [OLDER] });
    mockAnalyzeJourney.mockResolvedValue({
      status: 502,
      error: 'The AI declined this request.',
      costUsd: 0.012,
    });
    await renderScreen();

    await checkJourney('Check again');

    expect(screen.getByText('The AI declined this request.')).toBeTruthy();
    expect(screen.getByText('This attempt cost $0.01.')).toBeTruthy();
    expect(screen.getByText('Osaka comes too early.')).toBeTruthy();
  });

  it('says when the saved reports could not be loaded', async () => {
    mockFetchAnalyses.mockResolvedValue({
      status: 500,
      error: 'Could not load the saved reports!',
    });
    await renderScreen();

    expect(screen.getByText('Could not load the saved reports!')).toBeTruthy();
    expect(screen.getByText('Check journey')).toBeTruthy();
  });

  it('opens a stage from its chip, but not one that was deleted', async () => {
    mockFetchAnalyses.mockResolvedValue({ status: 200, analyses: [SAVED] });
    await renderScreen();

    fireEvent.press(screen.getByLabelText('Open stage Osaka'));

    expect(mockOpenStageView).toHaveBeenCalledWith(12);
    expect(screen.getByText('Nara')).toBeTruthy();
    expect(screen.queryByLabelText('Open stage Nara')).toBeNull();
  });
});
