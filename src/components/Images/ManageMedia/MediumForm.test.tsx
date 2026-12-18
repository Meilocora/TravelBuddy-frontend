import { describe, expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';

// The picker is replaced by a stub that keeps its callback, so the tests can
// hand the form a medium the way a gallery pick or a camera shot would.
let mockAddMedium: (...args: any[]) => void;
let mockSetPickedMedium: (picked: boolean) => void;
jest.mock('../../UI/form/MediumPicker', () => (props: any) => {
  mockAddMedium = props.addMedium;
  mockSetPickedMedium = props.setPickedMedium;
  return null;
});
jest.mock('./StageSelector', () => (props: any) => {
  const { Text } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return <Text>{`stage=${props.defaultValue}`}</Text>;
});
jest.mock('./PlaceToVisitSelectorList', () => () => null);
jest.mock('../../UI/form/LocationPicker', () => () => null);
jest.mock('../../UI/form/ExpoDateTimePicker', () => () => null);
jest.mock('../../../utils/http/media', () => ({}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn() }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import MediumForm from './MediumForm';
import { StagesContext } from '../../../store/stages-context';
import { PlaceContext } from '../../../store/place-context';
import { UserContext } from '../../../store/user-context';
import { renderWithProviders } from '../../../test-utils/render';

const device = { latitude: 52.52, longitude: 13.4 };
const photoSpot = { latitude: 48.86, longitude: 2.35 };
const places = [
  { id: 1, name: 'Hotel', ...device },
  { id: 2, name: 'Museum', ...photoSpot },
];
const oldPhotoDate = new Date(2025, 4, 3, 15, 30);

const stagesValue = {
  // Today belongs to stage 10, the old photo's day to stage 20.
  findStageByDate: (date: Date) =>
    date.getFullYear() === 2025 ? { id: 20 } : { id: 10 },
} as any;
const placesValue = {
  placesToVisit: places,
  findNearestPlace: (at: { latitude: number; longitude: number }) =>
    places.find(
      (p) => p.latitude === at.latitude && p.longitude === at.longitude,
    ),
} as any;
const userValue = {
  userId: 1,
  storageMode: 'local',
  currentLocation: device,
} as any;

function renderForm() {
  renderWithProviders(
    <StagesContext.Provider value={stagesValue}>
      <PlaceContext.Provider value={placesValue}>
        <UserContext.Provider value={userValue}>
          <MediumForm
            onCancel={() => {}}
            onSubmit={() => {}}
            submitButtonLabel='Add'
          />
        </UserContext.Provider>
      </PlaceContext.Provider>
    </StagesContext.Provider>,
  );
}

function pickFromGallery(lat?: number, lng?: number) {
  act(() => {
    mockSetPickedMedium(true);
    mockAddMedium(
      'file:///DCIM/old.jpg',
      'image',
      undefined,
      lat,
      lng,
      oldPhotoDate,
      '77',
    );
  });
}

describe('MediumForm suggestions', () => {
  it('suggests today and the place near the device when opened', () => {
    renderForm();

    expect(screen.getByText('stage=10')).toBeTruthy();
    expect(screen.getByDisplayValue('Hotel')).toBeTruthy();
  });

  it('replaces them with the stage and place of a picked gallery photo', () => {
    renderForm();

    pickFromGallery(photoSpot.latitude, photoSpot.longitude);

    expect(screen.getByText('stage=20')).toBeTruthy();
    expect(screen.getByDisplayValue('Museum')).toBeTruthy();
  });

  it('suggests no place for a gallery photo without a position', () => {
    renderForm();

    pickFromGallery(undefined, undefined);

    expect(screen.getByText('stage=20')).toBeTruthy();
    expect(screen.queryByDisplayValue('Hotel')).toBeNull();
  });

  it('keeps the place near the device for a photo taken now', () => {
    renderForm();

    act(() => {
      mockSetPickedMedium(false);
      mockAddMedium(
        'file:///cache/shot.jpg',
        'image',
        undefined,
        device.latitude,
        device.longitude,
      );
    });

    expect(screen.getByText('stage=10')).toBeTruthy();
    expect(screen.getByDisplayValue('Hotel')).toBeTruthy();
  });
});
