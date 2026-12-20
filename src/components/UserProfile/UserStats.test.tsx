import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';

const mockFetchAiCosts = jest.fn<() => Promise<any>>();
jest.mock('../../utils/http/user', () => ({
  fetchAiCosts: () => mockFetchAiCosts(),
}));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

import UserStats from './UserStats';
import { renderWithProviders } from '../../test-utils/render';

describe('UserStats', () => {
  beforeEach(() => {
    mockFetchAiCosts.mockReset();
  });

  it('shows the total AI costs and the number of requests', async () => {
    mockFetchAiCosts.mockResolvedValue({
      totalUsd: 0.4216,
      requests: 12,
      status: 200,
    });

    renderWithProviders(<UserStats journeys={[]} />);

    expect(await screen.findByText('$0.42')).toBeTruthy();
    expect(screen.getByText('AI · 12 requests')).toBeTruthy();
  });

  it('shows $0.00 before the first AI request', async () => {
    mockFetchAiCosts.mockResolvedValue({
      totalUsd: 0,
      requests: 0,
      status: 200,
    });

    renderWithProviders(<UserStats journeys={[]} />);

    expect(await screen.findByText('$0.00')).toBeTruthy();
  });

  it('leaves the AI tile out when the costs cannot be loaded', async () => {
    mockFetchAiCosts.mockResolvedValue({ status: 500, error: 'offline' });

    renderWithProviders(<UserStats journeys={[]} />);
    // Let the failed request finish before checking
    await act(async () => {});

    expect(mockFetchAiCosts).toHaveBeenCalled();
    expect(screen.getByText('Stats')).toBeTruthy();
    expect(screen.queryByText(/AI ·/)).toBeNull();
  });

  it('is always shown, without a button to hide it', async () => {
    mockFetchAiCosts.mockResolvedValue({ status: 500 });

    renderWithProviders(<UserStats journeys={[]} />);
    await act(async () => {});

    expect(screen.getByText('Stats')).toBeTruthy();
    expect(screen.queryByText('Hide Stats')).toBeNull();
    expect(screen.queryByText('Show Stats')).toBeNull();
  });
});
