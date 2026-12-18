import { describe, expect, it, jest } from '@jest/globals';
import { ComponentProps } from 'react';
import { screen } from '@testing-library/react-native';

let mockIsFetching = false;

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../hooks/useAppData', () => ({
  useAppData: () => ({
    isFetching: mockIsFetching,
    errors: [],
    triggerRefresh: jest.fn(),
  }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('../../components/Journeys/JourneysList', () => () => {
  const { Text: MockText } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return <MockText>journeys list</MockText>;
});
jest.mock('../../components/Journeys/JourneysListSkeleton', () => () => {
  const { Text: MockText } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return <MockText>skeleton</MockText>;
});
jest.mock(
  '../../components/CurrentElements/CurrentElementList',
  () => () => null,
);
jest.mock(
  '../../components/CurrentElements/QuickSpendingButton',
  () => () => null,
);
jest.mock('../../components/UI/FloatingButton', () => () => null);
jest.mock('../../store/stages-context', () => ({
  StagesContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ journeys: [] }),
}));

import AllJourneys from './AllJourneys';
import { StagesContext } from '../../store/stages-context';
import { renderWithProviders } from '../../test-utils/render';

type StagesContextValue = ComponentProps<
  typeof StagesContext.Provider
>['value'];
type AllJourneysProps = ComponentProps<typeof AllJourneys>;

function renderScreen({
  isFetching,
  journeyCount,
}: {
  isFetching: boolean;
  journeyCount: number;
}) {
  mockIsFetching = isFetching;
  const props = {
    navigation: { setOptions: jest.fn(), navigate: jest.fn() },
    route: { params: undefined },
  } as unknown as AllJourneysProps;

  renderWithProviders(
    <StagesContext.Provider
      value={
        {
          journeys: Array.from({ length: journeyCount }, (_, id) => ({ id })),
        } as unknown as StagesContextValue
      }
    >
      <AllJourneys {...props} />
    </StagesContext.Provider>,
  );
}

describe('AllJourneys', () => {
  it('shows the skeleton while loading for the first time', () => {
    renderScreen({ isFetching: true, journeyCount: 0 });

    expect(screen.getByText('skeleton')).toBeTruthy();
  });

  it('keeps showing known journeys while reloading', () => {
    renderScreen({ isFetching: true, journeyCount: 2 });

    expect(screen.getByText('journeys list')).toBeTruthy();
    expect(screen.queryByText('skeleton')).toBeNull();
  });
});
