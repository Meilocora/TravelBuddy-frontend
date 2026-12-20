import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

const mockAnalyzeJourney = jest.fn<(journeyId: number) => Promise<any>>();
jest.mock('../utils/http/journey', () => ({
  analyzeJourney: (journeyId: number) => mockAnalyzeJourney(journeyId),
}));

jest.mock('../store/stages-context', () => ({
  StagesContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({
      findJourney: (id: number) =>
        id === 7 ? { id: 7, name: 'Japan' } : undefined,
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

function renderScreen() {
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
    },
    {
      severity: 'suggestion',
      title: 'Visit Nara from Osaka',
      details: 'A day trip saves a hotel change.',
      stages: ['Osaka', 'Nara'],
    },
  ],
};

describe('JourneyAnalysis', () => {
  beforeEach(() => {
    mockAnalyzeJourney.mockReset();
  });

  it('checks the journey and shows the report with its cost', async () => {
    mockAnalyzeJourney.mockResolvedValue({
      status: 200,
      analysis: ANALYSIS,
      costUsd: 0.0612,
    });
    renderScreen();

    expect(screen.getByText('Check Japan')).toBeTruthy();
    await checkJourney();

    expect(mockAnalyzeJourney).toHaveBeenCalledWith(7);
    expect(screen.getByText('This check cost $0.06')).toBeTruthy();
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
    renderScreen();

    await checkJourney();

    expect(screen.getByText('The AI declined this request.')).toBeTruthy();
    expect(screen.getByText('This attempt cost $0.01.')).toBeTruthy();
    expect(screen.getByText('Try again')).toBeTruthy();
  });

  it('can check the journey again from the report', async () => {
    mockAnalyzeJourney.mockResolvedValue({
      status: 200,
      analysis: { summary: 'All good.', findings: [] },
      costUsd: 0.03,
    });
    renderScreen();
    await checkJourney();

    expect(screen.getByText('0 problems · 0 suggestions')).toBeTruthy();
    await checkJourney('Check again');

    expect(mockAnalyzeJourney).toHaveBeenCalledTimes(2);
  });
});
