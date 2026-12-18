import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import Button from './Button';
import IconButton from './IconButton';
import { ColorScheme, Icons } from '../../models';
import { markOffline, markOnline } from '../../utils/offline/connectivity';
import { renderWithProviders } from '../../test-utils/render';

// the real icon set needs expo-font, which jest does not load
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

// What a screen reader announces; does not depend on React internals.
function isDisabled() {
  return !!screen.getByRole('button').props.accessibilityState?.disabled;
}

describe('buttons that require a connection', () => {
  afterEach(() => {
    act(() => markOnline());
  });

  it('work as usual while online', () => {
    const onPress = jest.fn();
    renderWithProviders(
      <Button
        onPress={onPress}
        colorScheme={ColorScheme.primary}
        requiresConnection
      >
        Save
      </Button>,
    );

    fireEvent.press(screen.getByText('Save'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('ignore presses while offline', () => {
    const onPress = jest.fn();
    renderWithProviders(
      <Button
        onPress={onPress}
        colorScheme={ColorScheme.primary}
        requiresConnection
      >
        Save
      </Button>,
    );

    act(() => markOffline());
    fireEvent.press(screen.getByText('Save'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('come back once the backend is reachable again', () => {
    const onPress = jest.fn();
    renderWithProviders(
      <IconButton icon={Icons.edit} onPress={onPress} requiresConnection />,
    );
    act(() => markOffline());
    expect(isDisabled()).toBe(true);

    act(() => markOnline());
    expect(isDisabled()).toBe(false);
  });

  it('leave read-only buttons usable while offline', () => {
    const onPress = jest.fn();
    renderWithProviders(<IconButton icon={Icons.map} onPress={onPress} />);

    act(() => markOffline());

    expect(isDisabled()).toBe(false);
  });
});
