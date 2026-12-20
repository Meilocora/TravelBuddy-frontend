import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

const STAGE_ID = 7;

function place(id: number, name: string) {
  return {
    id,
    countryId: 3,
    name,
    description: '',
    visited: false,
    favorite: false,
    latitude: 35 + id,
    longitude: 135,
    link: '',
  };
}

const mockPlaces = [place(1, 'Kyoto'), place(2, 'Nara'), place(3, 'Osaka')];

const mockAddStageToPlace =
  jest.fn<(placeId: number, stageId: number) => Promise<any>>();
const mockRemoveStageFromPlace =
  jest.fn<(placeId: number, stageId: number) => Promise<any>>();
jest.mock('../utils/http', () => ({
  addStageToPlace: (placeId: number, stageId: number) =>
    mockAddStageToPlace(placeId, stageId),
  removeStageFromPlace: (placeId: number, stageId: number) =>
    mockRemoveStageFromPlace(placeId, stageId),
}));

jest.mock('../store/custom-country-context', () => ({
  CustomCountryContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ findCountriesPlaces: () => mockPlaces }),
}));

// Kyoto is already part of the stage. The journey also has an accommodation
// and its own marker for Kyoto, which the assign mode must leave out.
jest.mock('../store/stages-context', () => ({
  StagesContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({
      findStage: () => ({ id: 7, placesToVisit: [mockPlaces[0]] }),
      findStagesJourney: () => ({ id: 1 }),
    }),
}));

jest.mock('../utils/location', () => ({
  ...jest.requireActual<object>('../utils/location'),
  getRegionForLocations: async () => ({
    latitude: 35,
    longitude: 135,
    latitudeDelta: 1,
    longitudeDelta: 1,
  }),
  getMapLocationsFromStage: () => [],
  getMapLocationsFromJourney: () => [
    {
      locationType: 'accommodation',
      data: { name: 'Hotel', latitude: 36, longitude: 135 },
    },
    {
      locationType: 'placeToVisit',
      data: { name: 'Kyoto', latitude: 36, longitude: 135 },
    },
  ],
}));

const mockRefresh = jest.fn();
jest.mock('../hooks/useAppData', () => ({
  useAppData: () => ({ fetchStageCountryPlaceAndMediaData: mockRefresh }),
}));

jest.mock('../hooks/usePersistedState', () => ({
  usePersistedState: (_key: string, initial: unknown) =>
    jest.requireActual<typeof import('react')>('react').useState(initial),
}));

jest.mock('react-native-maps', () => {
  const { View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  const MapView = jest
    .requireActual<typeof import('react')>('react')
    .forwardRef((props: any, _ref) => <View>{props.children}</View>);
  return { __esModule: true, default: MapView, Marker: () => null };
});
jest.mock('react-native-maps-directions', () => () => null);
jest.mock('react-native-google-places-textinput', () => () => null);
jest.mock('react-native-get-random-values', () => ({}));

// Each marker becomes a button labelled with its name and color.
jest.mock('../components/Maps/MapsMarker', () => (props: any) => {
  const { Pressable } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return (
    <Pressable
      accessibilityLabel={`marker ${props.location.data.name} ${props.location.color}`}
      onPress={() => props.onPressMarker?.(props.location)}
    />
  );
});
jest.mock('../components/UI/IconButton', () => () => null);
jest.mock('../components/UI/HeaderTitle', () => () => null);

import LocationPickMap from './LocationPickMap';
import { GlobalStyles } from '../constants/styles';
import { renderWithProviders } from '../test-utils/render';

const IN_STAGE = GlobalStyles.colors.accent;
const NOT_IN_STAGE = GlobalStyles.colors.inkMuted;

function renderMap() {
  const navigation = {
    setOptions: jest.fn(),
    navigate: jest.fn(),
    goBack: jest.fn(),
  };
  return renderWithProviders(
    <LocationPickMap
      navigation={navigation as any}
      route={
        {
          key: 'k',
          name: 'LocationPickMap',
          params: {
            initialTitle: '',
            onPickLocation: () => {},
            hasLocation: false,
            customCountryIds: [3],
            stageId: STAGE_ID,
            assignPlacesToStage: true,
            noMapTouch: true,
          },
        } as any
      }
    />,
  );
}

describe('LocationPickMap in assign mode', () => {
  beforeEach(() => {
    mockAddStageToPlace.mockReset();
    mockRemoveStageFromPlace.mockReset();
    mockRefresh.mockReset();
  });

  it('colors the places of the stage and leaves out the duplicate marker', async () => {
    renderMap();
    await act(async () => {});

    expect(screen.getByLabelText(`marker Kyoto ${IN_STAGE}`)).toBeTruthy();
    expect(screen.getByLabelText(`marker Nara ${NOT_IN_STAGE}`)).toBeTruthy();
    expect(screen.getByLabelText(`marker Osaka ${NOT_IN_STAGE}`)).toBeTruthy();
    // Kyoto only once: the journey's own place marker is filtered out
    expect(screen.getAllByLabelText(/^marker Kyoto/)).toHaveLength(1);
    expect(screen.getByLabelText(/^marker Hotel/)).toBeTruthy();
    expect(screen.getByText('In this stage (1)')).toBeTruthy();
  });

  it('adds and removes places and refreshes the app data on close', async () => {
    mockAddStageToPlace.mockResolvedValue({ status: 200 });
    mockRemoveStageFromPlace.mockResolvedValue({ status: 200 });
    const { unmount } = renderMap();

    await act(async () =>
      fireEvent.press(screen.getByLabelText(`marker Nara ${NOT_IN_STAGE}`)),
    );
    expect(mockAddStageToPlace).toHaveBeenCalledWith(2, STAGE_ID);
    expect(screen.getByLabelText(`marker Nara ${IN_STAGE}`)).toBeTruthy();

    await act(async () =>
      fireEvent.press(screen.getByLabelText(`marker Kyoto ${IN_STAGE}`)),
    );
    expect(mockRemoveStageFromPlace).toHaveBeenCalledWith(1, STAGE_ID);
    expect(screen.getByLabelText(`marker Kyoto ${NOT_IN_STAGE}`)).toBeTruthy();
    expect(screen.getByText('In this stage (1)')).toBeTruthy();

    // The stage screen behind the map is only updated once the map closes
    expect(mockRefresh).not.toHaveBeenCalled();
    unmount();
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('undoes the change and shows the error when the request fails', async () => {
    mockAddStageToPlace.mockResolvedValue({
      status: 500,
      error: 'Could not add the place.',
    });
    const { unmount } = renderMap();

    await act(async () =>
      fireEvent.press(screen.getByLabelText(`marker Nara ${NOT_IN_STAGE}`)),
    );

    expect(screen.getByLabelText(`marker Nara ${NOT_IN_STAGE}`)).toBeTruthy();
    expect(screen.getByText('Could not add the place.')).toBeTruthy();
    unmount();
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});
