import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import HeaderMenu from './HeaderMenu';
import { Icons } from '../../models';
import { markOffline, markOnline } from '../../utils/offline/connectivity';
import { renderWithProviders } from '../../test-utils/render';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

function renderMenu() {
  const onShare = jest.fn();
  const onAnalyze = jest.fn();
  renderWithProviders(
    <HeaderMenu
      items={[
        { icon: Icons.share, label: 'Share', onPress: onShare },
        {
          icon: Icons.sparkles,
          label: 'Check with AI',
          onPress: onAnalyze,
          requiresConnection: true,
        },
      ]}
    />,
  );
  return { onShare, onAnalyze };
}

// jest has no layout: measureInWindow never calls back by itself
function openMenu() {
  const button = screen.getByLabelText('More actions');
  jest
    .spyOn(require('react-native').View.prototype, 'measureInWindow')
    .mockImplementation((callback: unknown) =>
      (callback as (...v: number[]) => void)(300, 40, 40, 40),
    );
  fireEvent.press(button);
}

describe('HeaderMenu', () => {
  afterEach(() => {
    act(() => markOnline());
    jest.restoreAllMocks();
  });

  it('shows the actions only after the button is pressed', () => {
    renderMenu();
    expect(screen.queryByLabelText('Share')).toBeNull();

    openMenu();

    expect(screen.getByLabelText('Share')).toBeTruthy();
    expect(screen.getByLabelText('Check with AI')).toBeTruthy();
  });

  it('runs the chosen action and closes', () => {
    const { onShare } = renderMenu();
    openMenu();

    fireEvent.press(screen.getByLabelText('Share'));

    expect(onShare).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('Share')).toBeNull();
  });

  it('disables actions that need the backend while offline', () => {
    const { onAnalyze } = renderMenu();
    act(() => markOffline());
    openMenu();

    fireEvent.press(screen.getByLabelText('Check with AI'));

    expect(onAnalyze).not.toHaveBeenCalled();
    expect(screen.getByText('offline')).toBeTruthy();
  });

  it('renders nothing without actions', () => {
    renderWithProviders(<HeaderMenu items={[]} />);
    expect(screen.queryByLabelText('More actions')).toBeNull();
  });
});
