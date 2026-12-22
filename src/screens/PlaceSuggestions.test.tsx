import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { PlaceSuggestion } from '../models';

function suggestion(name: string): PlaceSuggestion {
  return {
    name,
    description: `About ${name}`,
    latitude: 35,
    longitude: 135,
    link: `https://example.com/${name}`,
  };
}

const mockFetchSuggestions =
  jest.fn<(countryId: number, wishes: string) => Promise<any>>();
const mockCreatePlace = jest.fn<(values: any) => Promise<any>>();
// The model each suggestion request was sent with
const mockModels: (string | undefined)[] = [];
jest.mock('../utils/http/place_to_visit', () => ({
  fetchPlaceSuggestions: (
    countryId: number,
    wishes: string,
    model?: string,
  ) => {
    mockModels.push(model);
    return mockFetchSuggestions(countryId, wishes);
  },
  createPlace: (values: any) => mockCreatePlace(values),
}));

jest.mock('../utils/http/user', () => ({
  fetchAiModels: async () => ({
    catalog: jest.requireActual<typeof import('../test-utils/aiModels')>(
      '../test-utils/aiModels',
    ).AI_MODEL_CATALOG,
    status: 200,
  }),
}));

const mockAddPlace = jest.fn();
jest.mock('../store/place-context', () => ({
  PlaceContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ addPlace: (place: any) => mockAddPlace(place) }),
}));
jest.mock('../store/custom-country-context', () => ({
  CustomCountryContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ customCountries: [{ id: 3, name: 'Japan' }] }),
}));

const mockRefresh = jest.fn();
jest.mock('../hooks/useAppData', () => ({
  useAppData: () => ({ fetchStageCountryPlaceAndMediaData: mockRefresh }),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

// Icon buttons have no label; here they get their icon name as one.
jest.mock('../components/UI/IconButton', () => (props: any) => {
  const { Pressable } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return (
    <Pressable
      accessibilityLabel={`icon ${props.icon}`}
      onPress={props.onPress}
    />
  );
});

import PlaceSuggestions from './PlaceSuggestions';
import { renderWithProviders } from '../test-utils/render';

function renderScreen() {
  const navigation = {
    setOptions: jest.fn(),
    navigate: jest.fn(),
    goBack: jest.fn(),
  };
  renderWithProviders(
    <PlaceSuggestions
      navigation={navigation as any}
      route={
        {
          key: 'k',
          name: 'PlaceSuggestions',
          params: { countryId: 3 },
        } as any
      }
    />,
  );
  return navigation;
}

async function askForSuggestions(wishes = '') {
  if (wishes) {
    fireEvent.changeText(screen.getByLabelText('Your wishes'), wishes);
  }
  await act(async () => fireEvent.press(screen.getByText('Suggest places')));
}

describe('PlaceSuggestions', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockModels.length = 0;
    mockFetchSuggestions.mockReset();
    mockCreatePlace.mockReset();
    mockAddPlace.mockReset();
    mockRefresh.mockReset();
  });

  it('asks for suggestions for the country with the wishes', async () => {
    mockFetchSuggestions.mockResolvedValue({
      status: 200,
      suggestions: [suggestion('Kyoto'), suggestion('Nara')],
      costUsd: 0.0431,
    });
    const navigation = renderScreen();

    expect(navigation.setOptions).toHaveBeenCalledWith({
      title: 'Suggestions for Japan',
    });
    await askForSuggestions('temples');

    expect(mockFetchSuggestions).toHaveBeenCalledWith(3, 'temples');
    expect(screen.getByText('Kyoto')).toBeTruthy();
    expect(screen.getByText('About Nara')).toBeTruthy();
    // All suggestions start ticked
    expect(screen.getByText('Add 2 places')).toBeTruthy();
    expect(screen.getByText('This search cost $0.04')).toBeTruthy();
  });

  it('sends the default model until another is chosen', async () => {
    mockFetchSuggestions.mockResolvedValue({ status: 200, suggestions: [] });
    renderScreen();
    await act(async () => {});

    expect(
      screen.getByText('Claude Haiku 5.5 · under 1 ¢ per search'),
    ).toBeTruthy();
    await askForSuggestions();
    expect(mockModels).toEqual([undefined]);
  });

  it('sends the chosen model', async () => {
    mockFetchSuggestions.mockResolvedValue({ status: 200, suggestions: [] });
    renderScreen();
    await act(async () => {});

    fireEvent.press(screen.getByLabelText('Choose AI model'));
    await act(async () =>
      fireEvent.press(screen.getByLabelText('Claude Opus 5.5')),
    );
    await askForSuggestions();

    expect(mockModels).toEqual(['claude-opus-5-5']);
  });

  it('shows the error and lets the user try again', async () => {
    mockFetchSuggestions.mockResolvedValue({
      status: 502,
      error: 'The AI did not find new places for this country.',
      costUsd: 0.021,
    });
    renderScreen();

    await askForSuggestions();

    expect(
      screen.getByText('The AI did not find new places for this country.'),
    ).toBeTruthy();
    // A failed search costs money too
    expect(screen.getByText('This attempt cost $0.02.')).toBeTruthy();
    expect(screen.getByText('Try again')).toBeTruthy();
  });

  it('saves only the ticked places and goes back', async () => {
    mockFetchSuggestions.mockResolvedValue({
      status: 200,
      suggestions: [suggestion('Kyoto'), suggestion('Nara')],
    });
    mockCreatePlace.mockImplementation(async (values: any) => ({
      status: 201,
      place: { id: 10, name: values.name.value },
    }));
    const navigation = renderScreen();
    await askForSuggestions();

    fireEvent.press(screen.getByLabelText('Nara'));
    expect(screen.getByText('Add 1 place')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('Add 1 place')));

    expect(mockCreatePlace).toHaveBeenCalledTimes(1);
    const values = mockCreatePlace.mock.calls[0][0];
    expect(values.name.value).toBe('Kyoto');
    expect(values.countryId.value).toBe(3);
    expect(mockAddPlace).toHaveBeenCalledWith({ id: 10, name: 'Kyoto' });
    expect(mockRefresh).toHaveBeenCalled();
    expect(navigation.goBack).toHaveBeenCalled();
  });

  it('keeps a failed place for a retry and stays on the screen', async () => {
    mockFetchSuggestions.mockResolvedValue({
      status: 200,
      suggestions: [suggestion('Kyoto'), suggestion('Nara')],
    });
    mockCreatePlace
      .mockResolvedValueOnce({ status: 201, place: { id: 10, name: 'Kyoto' } })
      .mockResolvedValueOnce({ status: 400, error: 'Name too long' });
    const navigation = renderScreen();
    await askForSuggestions();

    await act(async () => fireEvent.press(screen.getByText('Add 2 places')));

    expect(screen.queryByText('Kyoto')).toBeNull();
    expect(screen.getByText('Name too long')).toBeTruthy();
    expect(screen.getByText(/1 saved, 1 failed/)).toBeTruthy();
    expect(screen.getByText('Add 1 place')).toBeTruthy();
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it('shows a suggestion on the map and opens its source', async () => {
    mockFetchSuggestions.mockResolvedValue({
      status: 200,
      suggestions: [suggestion('Kyoto')],
    });
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const navigation = renderScreen();
    await askForSuggestions();

    fireEvent.press(screen.getByLabelText('icon map-outline'));
    fireEvent.press(screen.getByLabelText('icon link-outline'));

    expect(navigation.navigate).toHaveBeenCalledWith('ShowMap', {
      location: expect.objectContaining({
        data: { name: 'Kyoto', latitude: 35, longitude: 135 },
      }),
      customCountryIds: [3],
    });
    expect(openURL).toHaveBeenCalledWith('https://example.com/Kyoto');
    // Pressing a button does not untick the row
    expect(screen.getByText('Add 1 place')).toBeTruthy();
    openURL.mockRestore();
  });

  it('credits OpenStreetMap and links to its license', async () => {
    mockFetchSuggestions.mockResolvedValue({
      status: 200,
      suggestions: [suggestion('Kyoto')],
    });
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    renderScreen();
    await askForSuggestions();

    fireEvent.press(
      screen.getByText('Places from © OpenStreetMap contributors'),
    );

    expect(openURL).toHaveBeenCalledWith(
      'https://www.openstreetmap.org/copyright',
    );
    openURL.mockRestore();
  });
});
