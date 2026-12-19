import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, screen, waitFor } from '@testing-library/react-native';

import type { Journey, Stage } from '../../models';

// The drag gesture itself needs native code, so the list is replaced by a
// plain one that keeps its props: the tests call onReorder like a drop would.
let mockListProps: {
  data: Stage[];
  onReorder: (event: { from: number; to: number }) => void;
};

jest.mock('react-native-reorderable-list', () => {
  const actual = jest.requireActual<
    typeof import('react-native-reorderable-list')
  >('react-native-reorderable-list');
  const { View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    reorderItems: actual.reorderItems,
    useReorderableDrag: () => () => {},
    useIsActive: () => false,
    default: (props: any) => {
      mockListProps = props;
      return (
        <View>
          {props.data.map((item: Stage, index: number) => (
            <View key={item.id}>{props.renderItem({ item, index })}</View>
          ))}
        </View>
      );
    },
  };
});

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('./StageListElement', () => (props: { stage: Stage }) => {
  const { Text: MockText } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return <MockText>{props.stage.title}</MockText>;
});

const mockSwapStages =
  jest.fn<(list: unknown) => Promise<{ error?: string }>>();
jest.mock('../../utils', () => ({
  ...jest.requireActual<typeof import('../../utils')>('../../utils'),
  swapStages: (list: unknown) => mockSwapStages(list),
}));

const mockFetchStagesData = jest.fn(async () => {});
jest.mock('../../store/stages-context', () => ({
  StagesContext: jest
    .requireActual<typeof import('react')>('react')
    .createContext({ fetchStagesData: () => mockFetchStagesData() }),
}));

import StageList from './StageList';
import { renderWithProviders } from '../../test-utils/render';

function makeStage(id: number, title: string, end: string): Stage {
  return {
    id,
    title,
    scheduled_end_time: end,
    country: { id: 1, name: 'Norway' },
  } as unknown as Stage;
}

// One stage is already over, so the default "current" filter hides it.
const past = makeStage(1, 'Past', '01.01.2000');
const a = makeStage(2, 'A', '01.01.2099');
const b = makeStage(3, 'B', '02.01.2099');
const c = makeStage(4, 'C', '03.01.2099');
const journey = { id: 7, scheduled_end_time: '31.12.2099' } as Journey;

function shownNames() {
  return mockListProps.data.map((stage) => stage.title);
}

describe('StageList reordering', () => {
  beforeEach(() => {
    mockSwapStages.mockReset();
    mockFetchStagesData.mockClear();
  });

  it('shows the new order at once and saves positions behind hidden stages', async () => {
    let finishSwap: (value: { error?: string }) => void = () => {};
    mockSwapStages.mockReturnValue(
      new Promise((resolve) => {
        finishSwap = resolve;
      }),
    );
    renderWithProviders(
      <StageList journey={journey} stages={[past, a, b, c]} />,
    );
    expect(shownNames()).toEqual(['A', 'B', 'C']);

    act(() => mockListProps.onReorder({ from: 0, to: 2 }));

    // Still waiting for the backend, the list already shows the drop.
    expect(shownNames()).toEqual(['B', 'C', 'A']);
    expect(mockSwapStages).toHaveBeenCalledWith([
      { id: 1, position: 1 },
      { id: 3, position: 2 },
      { id: 4, position: 3 },
      { id: 2, position: 4 },
    ]);

    await act(async () => finishSwap({}));
    await waitFor(() => expect(mockFetchStagesData).toHaveBeenCalledTimes(1));
  });

  it('goes back to the saved order when the backend refuses', async () => {
    mockSwapStages.mockResolvedValue({ error: 'Could not swap stages!' });
    renderWithProviders(
      <StageList journey={journey} stages={[past, a, b, c]} />,
    );

    await act(async () => mockListProps.onReorder({ from: 0, to: 2 }));

    expect(shownNames()).toEqual(['A', 'B', 'C']);
    expect(screen.getByText('Could not swap stages!')).toBeTruthy();
    expect(mockFetchStagesData).not.toHaveBeenCalled();
  });

  it('sends nothing when a stage is dropped where it was', async () => {
    renderWithProviders(
      <StageList journey={journey} stages={[past, a, b, c]} />,
    );

    await act(async () => mockListProps.onReorder({ from: 1, to: 1 }));

    expect(mockSwapStages).not.toHaveBeenCalled();
    expect(shownNames()).toEqual(['A', 'B', 'C']);
  });
});
