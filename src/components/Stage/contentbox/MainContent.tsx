import { ReactElement, useContext } from 'react';
import { View, StyleSheet } from 'react-native';

import { JourneyBottomTabsParamsList, Stage } from '../../../models';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import TransportationElement from './TransportationElement';
import PlacesElement from './PlacesElement';
import {
  addStageToPlace,
  deleteActivity,
  removeStageFromPlace,
} from '../../../utils/http';
import ActivityElement from './ActivityElement';
import SpendingElement from './SpendingElement';
import { validateIsOver } from '../../../utils';
import { StagesContext } from '../../../store/stages-context';
import { useAppData } from '../../../hooks/useAppData';

interface MainContentProps {
  journeyId: number;
  stage: Stage;
}

interface ContentElementProps {
  handleAdd?: (name?: string) => void;
  handleEdit?: (id: number) => void;
  handleDelete?: (id?: number, name?: string) => void;
}

interface Content {
  title: string;
  element: ReactElement<ContentElementProps>;
}

const MainContent: React.FC<MainContentProps> = ({
  journeyId,
  stage,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();

  const customCountryId = stage.country?.id;
  // The stage list lives in the Planning tab, so the manage screens are
  // reached through the nested StageStackNavigator
  const navigation =
    useNavigation<NativeStackNavigationProp<JourneyBottomTabsParamsList>>();

  const isOver = validateIsOver(stage.scheduled_end_time);

  function handleAddTransportation() {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageTransportation',
      params: {
        journeyId: journeyId,
        stageId: stage.id,
      },
    });
  }

  function handleEditTransportation(id: number) {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageTransportation',
      params: {
        journeyId: journeyId,
        stageId: stage.id,
        transportationId: id,
      },
    });
  }

  async function handleAddPlace(placeId: number) {
    stagesCtx.togglePlaceInStage(stage.id, placeId);
    await addStageToPlace(placeId, stage.id);
    fetchStageCountryPlaceAndMediaData();
  }

  async function handleRemovePlace(placeId: number) {
    stagesCtx.togglePlaceInStage(stage.id, placeId);
    await removeStageFromPlace(placeId, stage.id);
    fetchStageCountryPlaceAndMediaData();
  }

  function handleAddActivity() {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageActivity',
      params: {
        stageId: stage.id,
      },
    });
  }

  function handleEditActivity(id: number) {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageActivity',
      params: {
        stageId: stage.id,
        activityId: id,
      },
    });
  }

  async function handleDeleteActivity(id: number) {
    deleteActivity(id);
    fetchStageCountryPlaceAndMediaData();
  }

  function handleAddSpending() {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageSpending',
      params: {
        stageId: stage.id,
      },
    });
  }

  function handleEditSpending(id: number) {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageSpending',
      params: {
        stageId: stage.id,
        spendingId: id,
      },
    });
  }

  let content: Content[] = [
    {
      title: 'transport',
      element: (
        <TransportationElement
          transportations={stage.transportations ?? []}
          handleAdd={handleAddTransportation}
          handleEdit={handleEditTransportation}
          stageIsOver={isOver}
          customCountryId={customCountryId}
        />
      ),
    },
    {
      title: 'places',
      element: (
        <PlacesElement
          stage={stage}
          handleAdd={handleAddPlace}
          handleDelete={handleRemovePlace}
        />
      ),
    },
    {
      title: 'activities',
      element: (
        <ActivityElement
          stage={stage}
          handleAdd={handleAddActivity}
          handleEdit={handleEditActivity}
          handleDelete={handleDeleteActivity}
          customCountryId={customCountryId}
        />
      ),
    },
    {
      title: 'spendings',
      element: (
        <SpendingElement
          stage={stage}
          handleAdd={handleAddSpending}
          handleEdit={handleEditSpending}
        />
      ),
    },
  ];

  let displayedContent: Content | undefined;
  if (stage.id === stagesCtx.activeHeader.stageId) {
    displayedContent = content.find(
      (content) => content.title === stagesCtx.activeHeader.header,
    );
  }

  return (
    <View>
      <View style={styles.container}>{displayedContent?.element}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 10,
  },
});

export default MainContent;
