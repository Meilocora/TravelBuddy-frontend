import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { ComponentProps } from 'react';
import { Alert, Dimensions } from 'react-native';
import { State } from 'react-native-gesture-handler';
import {
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';

const mockOpenStageView = jest.fn();
const mockDeletePlace = jest.fn(async (_placeId: number) => ({ status: 200 }));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../../hooks/useAppData', () => ({
  useAppData: () => ({ fetchStageCountryPlaceAndMediaData: jest.fn() }),
}));
jest.mock('../../../hooks/useOpenStageView', () => ({
  useOpenStageView: () => mockOpenStageView,
}));
jest.mock('../../../utils/http/place_to_visit', () => ({
  deletePlace: (placeId: number) => mockDeletePlace(placeId),
  toggleFavoritePlace: jest.fn(),
  toggleVisitedPlace: jest.fn(),
}));
jest.mock('../../../utils', () => ({ isImageLink: () => false }));
jest.mock('../../../store/place-context', () => ({
  PlaceContext: jest.requireActual<typeof import('react')>('react')
    .createContext({}),
}));
jest.mock('../../../store/medium-context', () => ({
  MediumContext: jest.requireActual<typeof import('react')>('react')
    .createContext({ media: [] }),
}));
jest.mock('../../../store/stages-context', () => ({
  StagesContext: jest.requireActual<typeof import('react')>('react')
    .createContext({
      findStage: (id: number) =>
        id === 7 ? { id: 7, position: 2, title: 'Penang' } : undefined,
    }),
}));
jest.mock('../../UI/LinkImageModal', () => () => null);
jest.mock('../../Images/LocalMediaList', () => () => null);

import PlacesList from './PlacesList';
import { PlaceContext } from '../../../store/place-context';
import { PlaceToVisit } from '../../../models';
import { renderWithProviders } from '../../../test-utils/render';

function createPlace(
  id: number,
  name: string,
  overrides: Partial<PlaceToVisit> = {},
): PlaceToVisit {
  return {
    id,
    countryId: 1,
    name,
    description: `About ${name}`,
    visited: false,
    favorite: false,
    latitude: 1,
    longitude: 1,
    stageIds: [],
    ...overrides,
  };
}

const PLACES = [
  createPlace(1, 'Penang Hill', { stageIds: [7] }),
  createPlace(2, 'Cameron Highlands'),
  createPlace(3, 'Petronas Towers', { visited: true }),
];

type PlaceContextValue = ComponentProps<
  typeof PlaceContext.Provider
>['value'];

function renderList(places = PLACES) {
  const deletePlace = jest.fn();
  const onCancel = jest.fn();
  renderWithProviders(
    <NavigationContainer>
      <PlaceContext.Provider
        value={
          {
            getPlacesByCountry: () => places,
            deletePlace,
          } as unknown as PlaceContextValue
        }
      >
        <PlacesList countryId={1} onCancel={onCancel} />
      </PlaceContext.Provider>
    </NavigationContainer>,
  );
  return { deletePlace, onCancel };
}

function dragHeader(distance: number) {
  fireGestureHandler(getByGestureTestId('places-sheet-pan'), [
    { state: State.BEGAN, translationY: 0 },
    { state: State.ACTIVE, translationY: distance / 2 },
    { state: State.ACTIVE, translationY: distance },
    { state: State.END, translationY: distance },
  ]);
}

describe('PlacesList', () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('shows open places and folds the visited ones away', () => {
    renderList();

    expect(screen.getByText('1 of 3 visited')).toBeTruthy();
    expect(screen.getByText('Open · 2')).toBeTruthy();
    expect(screen.queryByText('Petronas Towers')).toBeNull();

    // the filter chip comes first, then the folded group
    fireEvent.press(screen.getAllByText('Visited')[1]);
    expect(screen.getByText('Petronas Towers')).toBeTruthy();
  });

  it('finds places that are in no stage yet', () => {
    renderList();

    fireEvent.press(screen.getByLabelText('Not planned, 1'));

    expect(screen.getByText('1 result')).toBeTruthy();
    expect(screen.getByText('Cameron Highlands')).toBeTruthy();
    expect(screen.queryByText('Penang Hill')).toBeNull();
  });

  it('searches visited places too', () => {
    renderList();

    fireEvent.changeText(screen.getByLabelText('Search places'), 'petro');

    expect(screen.getByText('Petronas Towers')).toBeTruthy();
    expect(screen.queryByText('Penang Hill')).toBeNull();
  });

  it('opens the stage of a place on its places tab', () => {
    renderList();

    fireEvent.press(screen.getByLabelText('Open stage Penang'));

    expect(mockOpenStageView).toHaveBeenCalledWith(7, 'places');
  });

  it('deletes a place only after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { deletePlace } = renderList();

    expect(screen.queryByText('Delete')).toBeNull();
    fireEvent.press(screen.getByLabelText('Penang Hill, show actions'));
    fireEvent.press(screen.getByText('Delete'));
    expect(mockDeletePlace).not.toHaveBeenCalled();

    const buttons = alert.mock.calls[0][2]!;
    await act(async () => {
      buttons.find((button) => button.text === 'Delete')!.onPress!();
    });

    expect(mockDeletePlace).toHaveBeenCalledWith(1);
    expect(deletePlace).toHaveBeenCalledWith(1);
  });

  it('offers to add a place when the country has none', () => {
    renderList([]);

    expect(screen.getByText('No places in this country yet.')).toBeTruthy();
    expect(screen.getByText('+ Add')).toBeTruthy();
  });

  it('closes when the header is dragged down far enough', () => {
    const { onCancel } = renderList();
    // The gesture callbacks run on the UI thread in the app, where calling a
    // regular JS function like Dimensions.get crashed it
    const getDimensions = jest.spyOn(Dimensions, 'get');

    dragHeader(300);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(getDimensions).not.toHaveBeenCalled();
  });

  it('stays open after a short drag', () => {
    const { onCancel } = renderList();

    dragHeader(40);

    expect(onCancel).not.toHaveBeenCalled();
  });
});
