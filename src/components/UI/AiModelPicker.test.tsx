import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from 'react-native';

import { AI_MODEL_CATALOG } from '../../test-utils/aiModels';

const mockFetchAiModels = jest.fn<() => Promise<any>>();
jest.mock('../../utils/http/user', () => ({
  fetchAiModels: () => mockFetchAiModels(),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import AiModelPicker, { estimateBasis, formatEstimate } from './AiModelPicker';
import { resetAiModelCatalog, useAiModel } from '../../hooks/useAiModel';
import { renderWithProviders } from '../../test-utils/render';

// Shows what a request would send, next to the picker
function Screen() {
  const choice = useAiModel('place_suggestions');
  return (
    <>
      <AiModelPicker
        feature='place_suggestions'
        choice={choice}
        requestName='search'
      />
      <Text>sends {choice.model ?? 'no model'}</Text>
    </>
  );
}

async function renderPicker() {
  renderWithProviders(<Screen />);
  // Catalog and stored choice are loaded asynchronously
  await act(async () => {});
}

beforeEach(async () => {
  jest.clearAllMocks();
  resetAiModelCatalog();
  await AsyncStorage.clear();
  mockFetchAiModels.mockResolvedValue({
    catalog: AI_MODEL_CATALOG,
    status: 200,
  });
});

describe('formatEstimate', () => {
  it('rounds to cents below a dollar and says so for tiny amounts', () => {
    expect(formatEstimate(0.004)).toBe('under 1 ¢');
    expect(formatEstimate(0.16)).toBe('about 16 ¢');
    expect(formatEstimate(1.18)).toBe('about $1.18');
  });
});

describe('estimateBasis', () => {
  it('names the real requests once there are enough of them', () => {
    expect(estimateBasis(42)).toBe('from the last 42 real requests');
    expect(estimateBasis(3)).toBe('from the last 3 real requests');
  });

  it('falls back to list prices with too few requests or an older backend', () => {
    expect(estimateBasis(2)).toMatch(/^from list prices/);
    expect(estimateBasis(0)).toMatch(/^from list prices/);
    expect(estimateBasis(undefined)).toMatch(/^from list prices/);
  });
});

describe('AiModelPicker', () => {
  it('says in the sheet what the estimates rest on', async () => {
    await renderPicker();

    fireEvent.press(screen.getByLabelText('Choose AI model'));

    expect(
      screen.getByText(/estimates per search, from the last 42 real requests/),
    ).toBeTruthy();
  });

  it('shows the default model and sends none until one is chosen', async () => {
    await renderPicker();

    expect(
      screen.getByText('Claude Haiku 5.5 · under 1 ¢ per search'),
    ).toBeTruthy();
    expect(screen.getByText('sends no model')).toBeTruthy();
  });

  it('lists the models in the given order with comment and cost', async () => {
    await renderPicker();

    fireEvent.press(screen.getByLabelText('Choose AI model'));

    const names = screen
      .getAllByRole('radio')
      .map((option) => option.props.accessibilityLabel);
    expect(names).toEqual([
      'Claude Opus 5.5',
      'Claude Sonnet 5.5',
      'Claude Haiku 5.5',
    ]);
    expect(screen.getByText('Very capable and thorough.')).toBeTruthy();
    expect(screen.getByText('about 32 ¢')).toBeTruthy();
    expect(screen.getByText('Default')).toBeTruthy();
  });

  it('sends the chosen model and keeps the choice', async () => {
    await renderPicker();

    fireEvent.press(screen.getByLabelText('Choose AI model'));
    await act(async () =>
      fireEvent.press(screen.getByLabelText('Claude Opus 5.5')),
    );

    expect(screen.getByText('sends claude-opus-5-5')).toBeTruthy();
    expect(await AsyncStorage.getItem('aiModel.place_suggestions')).toBe(
      JSON.stringify('claude-opus-5-5'),
    );
  });

  it('falls back to the default for a model no longer offered', async () => {
    await AsyncStorage.setItem(
      'aiModel.place_suggestions',
      JSON.stringify('claude-retired-1'),
    );

    await renderPicker();

    expect(screen.getByText('sends no model')).toBeTruthy();
    expect(
      screen.getByText('Claude Haiku 5.5 · under 1 ¢ per search'),
    ).toBeTruthy();
  });

  it('shows nothing if the models cannot be loaded, e.g. offline', async () => {
    mockFetchAiModels.mockResolvedValue({ status: 500, error: 'offline' });

    await renderPicker();

    expect(screen.queryByLabelText('Choose AI model')).toBeNull();
    expect(screen.getByText('sends no model')).toBeTruthy();
  });
});
