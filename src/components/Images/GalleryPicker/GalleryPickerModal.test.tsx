import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

const mockAssets = ['1', '2', '3'].map((id) => ({
  id,
  uri: `file:///DCIM/${id}.jpg`,
  mediaType: id === '3' ? 'video' : 'photo',
  duration: id === '3' ? 75 : 0,
}));

const mockRequestGalleryAccess = jest.fn<() => Promise<string>>();
jest.mock('../../../utils/gallery', () => ({
  requestGalleryAccess: () => mockRequestGalleryAccess(),
  changeLimitedSelection: async () => {},
  loadGalleryPage: async () => ({
    assets: mockAssets,
    endCursor: '3',
    hasNextPage: false,
  }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import GalleryPickerModal from './GalleryPickerModal';
import { renderWithProviders } from '../../../test-utils/render';

async function renderPicker(maxSelection = 30) {
  const onConfirm = jest.fn();
  renderWithProviders(
    <GalleryPickerModal
      visible
      onClose={() => {}}
      onConfirm={onConfirm}
      maxSelection={maxSelection}
    />,
  );
  await act(async () => {});
  return onConfirm;
}

function tiles() {
  return screen.getAllByRole('checkbox');
}

describe('GalleryPickerModal', () => {
  beforeEach(() => {
    mockRequestGalleryAccess.mockResolvedValue('all');
  });

  it('hands over the picked media in the order they were tapped', async () => {
    const onConfirm = await renderPicker();

    fireEvent.press(tiles()[2]);
    fireEvent.press(tiles()[0]);

    expect(screen.getByText('1:15')).toBeTruthy();
    fireEvent.press(screen.getByText('Add 2 media'));
    expect(onConfirm.mock.calls[0][0]).toEqual([mockAssets[2], mockAssets[0]]);
  });

  it('unselects on a second tap', async () => {
    await renderPicker();

    fireEvent.press(tiles()[0]);
    fireEvent.press(tiles()[0]);

    expect(screen.getByText('0/30')).toBeTruthy();
  });

  it('stops at the selection limit', async () => {
    const onConfirm = await renderPicker(2);

    fireEvent.press(tiles()[0]);
    fireEvent.press(tiles()[1]);
    fireEvent.press(tiles()[2]);

    expect(tiles()[2].props.accessibilityState).toMatchObject({
      checked: false,
      disabled: true,
    });
    fireEvent.press(screen.getByText('Add 2 media'));
    expect(onConfirm.mock.calls[0][0]).toHaveLength(2);
  });

  it('explains what is missing when access is denied', async () => {
    mockRequestGalleryAccess.mockResolvedValue('denied');

    await renderPicker();

    expect(screen.getByText(/needs access to your photos/)).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });
});
