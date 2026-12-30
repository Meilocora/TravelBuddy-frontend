import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import DailyBriefing, { longDate } from './DailyBriefing';
import { StagesContext } from '../store/stages-context';
import { renderWithProviders } from '../test-utils/render';
import { sampleJourney } from '../test-utils/journeys';

const mockNavigate = jest.fn();
const mockSetSelectedJourneyId = jest.fn();

function renderBriefing(journey = sampleJourney()) {
  const stagesValue = {
    findJourney: (id: number) => (id === journey.id ? journey : undefined),
    setSelectedJourneyId: mockSetSelectedJourneyId,
  } as any;
  renderWithProviders(
    <StagesContext.Provider value={stagesValue}>
      <DailyBriefing
        navigation={{ navigate: mockNavigate } as any}
        route={{ params: { journeyId: journey.id } } as any}
      />
    </StagesContext.Provider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('DailyBriefing', () => {
  it('formats the date of the day', () => {
    expect(longDate(new Date(2027, 4, 4))).toBe('Tuesday, 4 May');
  });

  it('shows the travel day with departure, new stay and reminders', () => {
    // 4 May, 8:00 local: the train to Lagos leaves at 10:00 (UTC+1)
    jest.useFakeTimers({ now: new Date(2027, 4, 4, 8) });
    renderBriefing();

    expect(screen.getByText('Travel day: Lisbon → Lagos')).toBeTruthy();
    expect(screen.getByText(/Day 4 of 7 · Portugal Coast/)).toBeTruthy();
    expect(screen.getByText('Lisbon → Lagos')).toBeTruthy();
    expect(screen.getByText('10:00')).toBeTruthy();
    expect(screen.getByText('Lagos Camping')).toBeTruthy();
    expect(screen.getByText('Not booked')).toBeTruthy();
    expect(
      screen.getByText('Tonight\'s stay "Lagos Camping" is not booked yet.'),
    ).toBeTruthy();
  });

  it('shows the money and what is still to do in the stage', () => {
    jest.useFakeTimers({ now: new Date(2027, 4, 2, 9) });
    renderBriefing();

    expect(screen.getByText('Lisbon · day 2 of 4')).toBeTruthy();
    expect(screen.getByText('16 €')).toBeTruthy();
    expect(screen.getByText('Left for 6 days')).toBeTruthy();
    expect(screen.getByText('About 117 € a day')).toBeTruthy();
    expect(screen.getByText('Tram 28 ride')).toBeTruthy();
    expect(screen.getByText(/1 of 3/)).toBeTruthy();
    expect(screen.getByText('LX Factory')).toBeTruthy();
    expect(screen.queryByText('Belem Tower')).toBeNull();
  });

  it('opens the journey and the planner', () => {
    jest.useFakeTimers({ now: new Date(2027, 4, 2, 9) });
    renderBriefing();

    fireEvent.press(screen.getByText('Open journey'));
    expect(mockSetSelectedJourneyId).toHaveBeenCalledWith(7);
    expect(mockNavigate).toHaveBeenCalledWith('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: { journeyId: 7 },
    });
  });

  it('says so on a day without the journey', () => {
    jest.useFakeTimers({ now: new Date(2027, 5, 1, 9) });
    renderBriefing();

    expect(
      screen.getByText('This journey does not take place today.'),
    ).toBeTruthy();
  });
});
