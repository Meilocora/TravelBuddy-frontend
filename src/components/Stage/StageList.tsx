import { ReactElement, useContext, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
import DraggableFlatList from 'react-native-draggable-flatlist';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { GlobalStyles } from '../../constants/styles';
import ErrorOverlay from '../UI/ErrorOverlay';
import InfoModal from '../UI/InfoModal';
import { StagesContext } from '../../store/stages-context';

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
          color={GlobalStyles.colors.grayMedium}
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
      <DraggableFlatList
        data={shownStages}
        nestedScrollEnabled
        keyExtractor={(item) => item.id.toString()}
        removeClippedSubviews={false}
        style={styles.listContainer}
        renderItem={({ item, getIndex, drag, isActive }) => {
          const index = getIndex?.() ?? 0;
          // Consecutive stages in the same country are grouped under one header
          const previousStage = index > 0 ? shownStages[index - 1] : undefined;
          const showCountryHeader =
            !previousStage || previousStage.country?.id !== item.country?.id;
          return (
            <>
              {showCountryHeader && (
                <Text style={styles.countryHeader}>
                  {item.country?.name ?? 'Unknown country'}
                </Text>
              )}
              <Animated.View
                entering={FadeInDown.delay(index * 200).duration(500)}
              >
                <StageListElement
                  onLongPress={drag}
                  journeyId={journey.id}
                  stage={item}
                  isActive={isActive}
                />
              </Animated.View>
              {index !== shownStages.length - 1 && (
                <View style={styles.separatorContainer}>
                  <View style={styles.seperator}></View>
                  <View style={styles.arrowDown} />
                </View>
              )}
              {index === shownStages.length - 1 && (
                <View style={{ height: 75 }}></View>
              )}
            </>
          );
        }}
        onDragEnd={({ data }) => {
          handleSwitchElements(data);
        }}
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
  countryHeader: {
    marginTop: 8,
    marginBottom: 6,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
    fontStyle: 'italic',
    color: GlobalStyles.colors.amberText,
  },
  separatorContainer: {
    marginVertical: 4,
  },
  seperator: {
    width: '50.3%',
    height: 22,
    alignSelf: 'flex-start',
    borderRightWidth: 2,
    borderColor: GlobalStyles.colors.grayDark,
  },
  arrowDown: {
    alignSelf: 'center',
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: GlobalStyles.colors.grayDark,
  },
});

export default StageList;
