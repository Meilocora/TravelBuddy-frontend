import { ReactElement, useContext, useState } from 'react';
import { FlatList, StyleSheet, View, RefreshControlProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icons } from '../../models';
import JourneyListElement from './JourneysListElement';
import { validateIsOver } from '../../utils';
import IconButton from '../UI/IconButton';
import FilterSettings from '../UI/FilterSettings';
import { StagesContext } from '../../store/stages-context';
import { GlobalStyles } from '../../constants/styles';
import InfoText from '../UI/InfoText';
import { usePersistedState } from '../../hooks/usePersistedState';
import { listItemEntering, listItemExiting } from '../../constants/motion';

interface JourneysListProps {
  refreshControl?: React.ReactElement<RefreshControlProps>;
}

const JourneysList: React.FC<JourneysListProps> = ({
  refreshControl,
}): ReactElement => {
  const [filter, setFilter] = usePersistedState<'current' | 'all'>(
    'show_journeys',
    'current',
  );

  const [openModal, setOpenModal] = useState<boolean>(false);
  const stagesCtx = useContext(StagesContext);

  const shownJourneys = stagesCtx.journeys.filter((journey) => {
    if (filter === 'current') {
      return !validateIsOver(journey.scheduled_end_time); // Only include journeys that haven't ended
    }
    return true; // Include all journeys for other filters
  });

  function handleSetFilter(filter: 'current' | 'all') {
    setFilter(filter);
    setOpenModal(false);
  }

  return (
    <View style={styles.container}>
      <View style={styles.buttonContainer}>
        <IconButton
          icon={openModal ? Icons.settingsFilled : Icons.settingsOutline}
          onPress={() => setOpenModal(!openModal)}
          color={GlobalStyles.colors.ink}
        />
      </View>
      {openModal && (
        <FilterSettings filter={filter} setFilter={handleSetFilter} />
      )}
      {shownJourneys.length > 0 ? (
        <FlatList
          data={shownJourneys}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={refreshControl}
          renderItem={({ item, index }) => (
            <Animated.View
              entering={listItemEntering(index)}
              exiting={listItemExiting}
            >
              <JourneyListElement journey={item} />
              {index === shownJourneys.length - 1 && (
                <View style={{ height: 75 }}></View>
              )}
            </Animated.View>
          )}
        />
      ) : stagesCtx.journeys.length > 0 ? (
        <InfoText content='There are only completed journeys. Change filter settings above to see them.' />
      ) : (
        <InfoText content='There are no journeys yet. Tap on the "+" Button to create one.' />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default JourneysList;
