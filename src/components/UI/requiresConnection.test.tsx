import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Pressable } from 'react-native';

import Button from './Button';
import IconButton from './IconButton';
import { ColorScheme, Icons } from '../../models';
import { markOffline, markOnline } from '../../utils/offline/connectivity';
import { renderWithProviders } from '../../test-utils/render';

// the real icon set needs expo-font, which jest does not load
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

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
    const pressable = screen.UNSAFE_getByType(Pressable);

    act(() => markOffline());
    expect(pressable.props.disabled).toBe(true);

    act(() => markOnline());
    expect(pressable.props.disabled).toBe(false);
  });

  it('leave read-only buttons usable while offline', () => {
    const onPress = jest.fn();
    renderWithProviders(<IconButton icon={Icons.map} onPress={onPress} />);

    act(() => markOffline());

    expect(screen.UNSAFE_getByType(Pressable).props.disabled).toBe(false);
  });
});
