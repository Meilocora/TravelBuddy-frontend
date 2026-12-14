import { useContext } from 'react';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import { StackParamList, StageTab } from '../models';
import { StagesContext } from '../store/stages-context';
import { journeyStageParams } from '../utils/stageNavigation';

/**
 * Opens the stage view of a stage, optionally on one tab. Works from any
 * screen: inside the journey's tabs as well as from root stack screens.
 */
export function useOpenStageView() {
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const stagesCtx = useContext(StagesContext);

  return function openStageView(stageId: number, tab?: StageTab) {
    const journey = stagesCtx.findStagesJourney(stageId);
    if (journey) {
      stagesCtx.setSelectedJourneyId(journey.id);
    }
    navigation.navigate(
      'JourneyBottomTabsNavigator',
      journeyStageParams('StageDetail', { stageId, tab }),
    );
  };
}
