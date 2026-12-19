import { ReactElement, useContext, useEffect, useState } from 'react';
import { ListRenderItemInfo, StyleSheet, Text, View } from 'react-native';

import StageListElement from './StageListElement';
import InfoCurtain from '../UI/InfoCurtain';
import {
  ColorScheme,
  Icons,
  Journey,
  Stage,
  StagesPositionDict,
} from '../../models';
import { swapStages, validateIsOver, validateOrders } from '../../utils';
import IconButton from '../UI/IconButton';
import FilterSettings from '../UI/FilterSettings';
import ReorderableList, {
  ReorderableListReorderEvent,
  reorderItems,
  useIsActive,
  useReorderableDrag,
} from 'react-native-reorderable-list';
import Animated from 'react-native-reanimated';
import { GlobalStyles } from '../../constants/styles';
import ErrorOverlay from '../UI/ErrorOverlay';
import InfoModal from '../UI/InfoModal';
import { StagesContext } from '../../store/stages-context';
import { listItemEntering } from '../../constants/motion';

interface StageRowProps {
  stage: Stage;
  journeyId: number;
  index: number;
  isLast: boolean;
  showCountryHeader: boolean;
}

// The drag hooks only work inside a list cell, so each row is its own component.
const StageRow: React.FC<StageRowProps> = ({
  stage,
  journeyId,
  index,
  isLast,
  showCountryHeader,
}): ReactElement => {
  const drag = useReorderableDrag();
  const isActive = useIsActive();
  return (
    <>
      {showCountryHeader && (
        <View style={styles.countryRow}>
          <View style={styles.countryRail}>
            {index > 0 && <View style={styles.countryLine} />}
          </View>
          <Text style={styles.countryHeader}>
            {stage.country?.name ?? 'Unknown country'}
          </Text>
        </View>
      )}
      <Animated.View entering={listItemEntering(index)}>
        <StageListElement
          onLongPress={drag}
          journeyId={journeyId}
          stage={stage}
          isActive={isActive}
          isLast={isLast}
        />
      </Animated.View>
      {isLast && <View style={{ height: 75 }}></View>}
    </>
  );
};

interface StageListProps {
  journey: Journey;
  stages: Stage[];
}

const StageList: React.FC<StageListProps> = ({
  journey,
  stages,
}): ReactElement => {
  const [error, setError] = useState<string | null>(null);
  const [isFetching, SetIsFetching] = useState(false);
  const stagesCtx = useContext(StagesContext);

  const journeyIsOver = validateIsOver(journey.scheduled_end_time);

  const [filter, setFilter] = useState<'current' | 'all'>(
    journeyIsOver ? 'all' : 'current',
  );

  const [openModal, setOpenModal] = useState<boolean>(false);

  const shownStages = stages.filter((stage) => {
    if (filter === 'current') {
      return !validateIsOver(stage.scheduled_end_time); // Only include stages that haven't ended
    }
    return true; // Include all stages for other filters
  });

  // The list resets its drag offsets right after a drop, so it needs the new
  // order at once. It is kept here until the reloaded stages arrive.
  const [orderedStages, setOrderedStages] = useState<Stage[]>(shownStages);
  useEffect(() => {
    setOrderedStages(shownStages);
    // shownStages is derived from stages and filter.
  }, [stages, filter]);

  function handleReorder({ from, to }: ReorderableListReorderEvent) {
    const reordered = reorderItems(orderedStages, from, to);
    setOrderedStages(reordered);
    handleSwitchElements(reordered);
  }

  function renderStage({ item, index }: ListRenderItemInfo<Stage>) {
    // Consecutive stages in the same country are grouped under one header
    const previousStage = index > 0 ? orderedStages[index - 1] : undefined;
    return (
      <StageRow
        stage={item}
        journeyId={journey.id}
        index={index}
        isLast={index === orderedStages.length - 1}
        showCountryHeader={
          !previousStage || previousStage.country?.id !== item.country?.id
        }
      />
    );
  }

  function handleSetFilter(filter: 'current' | 'all') {
    setFilter(filter);
    setOpenModal(false);
  }

  async function handleSwitchElements(data: Stage[]) {
    // Positions are counted across the whole journey: stages hidden by the
    // filter (already over) stay in front of the reordered ones.
    const hiddenStages = stages.filter(
      (stage) => !shownStages.some((shown) => shown.id === stage.id),
    );
    const stagesPositionList: StagesPositionDict[] = [
      ...hiddenStages,
      ...data,
    ].map((stage, index) => ({ id: stage.id, position: index + 1 }));
    const currentStagesPositionList: StagesPositionDict[] = stages.map(
      (stage, index) => ({ id: stage.id, position: index + 1 }),
    );

    // When positions don't change, return ... otherwise every press will lead to a request for swap
    if (validateOrders(stagesPositionList, currentStagesPositionList)) {
      return;
    }

    const { error } = await swapStages(stagesPositionList);
    if (error) {
      setOrderedStages(shownStages);
      return setError(error);
    } else {
      SetIsFetching(true);
      await stagesCtx.fetchStagesData();
      SetIsFetching(false);
    }
  }

  return (
    <View style={styles.container}>
      {error && <ErrorOverlay message={error} onPress={() => setError(null)} />}
      <View style={styles.buttonContainer}>
        <IconButton
          icon={openModal ? Icons.settingsFilled : Icons.settingsOutline}
          onPress={() => setOpenModal((prevValue) => !prevValue)}
          color={GlobalStyles.colors.inkMuted}
        />
      </View>
      {openModal && (
        <FilterSettings
          filter={filter}
          setFilter={handleSetFilter}
          colorScheme={ColorScheme.accent}
        />
      )}
      {journey?.description && (
        <InfoCurtain
          info={journey?.description}
          colorScheme={ColorScheme.accent}
        />
      )}
      {isFetching && <InfoModal />}
      <ReorderableList
        data={orderedStages}
        nestedScrollEnabled
        keyExtractor={(item) => item.id.toString()}
        style={styles.listContainer}
        renderItem={renderStage}
        onReorder={handleReorder}
        shouldUpdateActiveItem
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    width: '100%',
    marginHorizontal: 'auto',
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    minHeight: 40,
  },
  countryRail: {
    width: 28,
    alignSelf: 'stretch',
    alignItems: 'center',
    marginRight: 12,
  },
  countryLine: {
    flex: 1,
    width: 2,
    backgroundColor: GlobalStyles.colors.line,
  },
  countryHeader: {
    paddingTop: 8,
    paddingBottom: 4,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: GlobalStyles.colors.primaryText,
  },
});

export default StageList;
