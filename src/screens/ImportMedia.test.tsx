import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import type { ImportItem } from '../utils/galleryImport';

const day = new Date(2026, 6, 14, 12, 0);

function item(
  assetId: string,
  overrides: Partial<ImportItem> = {},
): ImportItem {
  return {
    assetId,
    uri: `file:///DCIM/${assetId}.jpg`,
    mediumType: 'image',
    timestamp: day,
    latitude: 59.91,
    longitude: 10.75,
    locationSource: 'gps',
    favorite: false,
    description: '',
    ...overrides,
  };
}

const mockLoadImportItems = jest.fn<() => Promise<ImportItem[]>>();
jest.mock('../utils/gallery', () => ({
  loadImportItems: () => mockLoadImportItems(),
}));

const mockAddMedium =
  jest.fn<(userId: number, values: any, picked: boolean) => Promise<any>>();
jest.mock('../utils/http/media', () => ({
  addMedium: (userId: number, values: any, picked: boolean) =>
    mockAddMedium(userId, values, picked),
}));

// The row has its own fields; here it only shows what the screen hands it.
jest.mock(
  '../components/Images/GalleryPicker/ImportMediaItem',
  () => (props: any) => {
    const { Text } =
      jest.requireActual<typeof import('react-native')>('react-native');
    const error =
      props.status.state === 'failed' ? ` ${props.status.error}` : '';
    return (
      <Text>{`${props.item.assetId} stage=${props.item.stageId} place=${props.item.placeToVisitId}${error}`}</Text>
    );
  },
);

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

jest.mock('../store/stages-context', () => ({
  StagesContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ findStageByDate: () => ({ id: 4 }) }),
}));
jest.mock('../store/place-context', () => ({
  PlaceContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ findNearestPlace: () => ({ id: 9 }) }),
}));
jest.mock('../store/user-context', () => ({
  UserContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ userId: 1, storageMode: 'local' }),
}));

import ImportMedia from './ImportMedia';
import { renderWithProviders } from '../test-utils/render';

function renderScreen() {
  const navigation = { setOptions: jest.fn(), popTo: jest.fn() };
  renderWithProviders(
    <ImportMedia
      navigation={navigation as any}
      route={{ key: 'k', name: 'ImportMedia', params: { assets: [] } } as any}
    />,
  );
  return navigation;
}

describe('ImportMedia', () => {
  beforeEach(() => {
    mockLoadImportItems.mockReset();
    mockAddMedium.mockReset();
  });

  it('fills in stage and nearest place for every picked medium', async () => {
    mockLoadImportItems.mockResolvedValue([item('a'), item('b')]);

    renderScreen();

    expect(await screen.findByText('a stage=4 place=9')).toBeTruthy();
    expect(screen.getByText('b stage=4 place=9')).toBeTruthy();
  });

  it('saves every medium as a gallery pick and returns to the gallery', async () => {
    mockLoadImportItems.mockResolvedValue([item('a'), item('b')]);
    mockAddMedium.mockResolvedValue({ status: 201 });
    const navigation = renderScreen();
    await screen.findByText('Save all (2)');

    await act(async () => fireEvent.press(screen.getByText('Save all (2)')));

    expect(mockAddMedium).toHaveBeenCalledTimes(2);
    const [userId, values, picked] = mockAddMedium.mock.calls[0];
    expect(userId).toBe(1);
    expect(picked).toBe(true);
    expect(values.assetId.value).toBe('a');
    expect(values.stageId.value).toBe(4);
    expect(navigation.popTo).toHaveBeenCalledWith('BottomTabsNavigator', {
      screen: 'Gallery',
      params: { popupText: '2 media added!', refresh: true },
    });
  });

  it('keeps failed media for a retry and drops the saved ones', async () => {
    mockLoadImportItems.mockResolvedValue([item('a'), item('b')]);
    mockAddMedium
      .mockResolvedValueOnce({ status: 201 })
      .mockResolvedValueOnce({ status: 500, error: 'Upload failed' });
    const navigation = renderScreen();
    await screen.findByText('Save all (2)');

    await act(async () => fireEvent.press(screen.getByText('Save all (2)')));

    await waitFor(() =>
      expect(screen.getByText('b stage=4 place=9 Upload failed')).toBeTruthy(),
    );
    expect(screen.queryByText(/^a stage/)).toBeNull();
    expect(screen.getByText('Retry 1')).toBeTruthy();
    expect(navigation.popTo).not.toHaveBeenCalled();

    mockAddMedium.mockResolvedValueOnce({ status: 201 });
    await act(async () => fireEvent.press(screen.getByText('Retry 1')));

    expect(mockAddMedium).toHaveBeenCalledTimes(3);
    expect(mockAddMedium.mock.calls[2][1].assetId.value).toBe('b');
    expect(navigation.popTo).toHaveBeenCalledWith('BottomTabsNavigator', {
      screen: 'Gallery',
      params: { popupText: '2 media added!', refresh: true },
    });
  });
});
