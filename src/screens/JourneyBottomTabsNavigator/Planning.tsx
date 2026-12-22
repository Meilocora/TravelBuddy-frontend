import {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { View, StyleSheet } from 'react-native';

import {
  ColorScheme,
  Icons,
  JourneyBottomTabsParamsList,
  StackParamList,
} from '../../models';
import StageList from '../../components/Stage/StageList';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import IconButton from '../../components/UI/IconButton';
import Popup from '../../components/UI/Popup';
import InfoText from '../../components/UI/InfoText';
import ErrorOverlay from '../../components/UI/ErrorOverlay';
import { StagesContext } from '../../store/stages-context';
import { stageStackParams } from '../../utils/stageNavigation';
import ShareMenu from '../../components/UI/ShareMenu';
import { journeyShareHtml, journeyShareText } from '../../utils/tripShare';

interface PlanningProps {
  navigation: NativeStackNavigationProp<
    JourneyBottomTabsParamsList,
    'Planning'
  >;
  route: RouteProp<JourneyBottomTabsParamsList, 'Planning'>;
}

const Planning: React.FC<PlanningProps> = ({
  route,
  navigation,
}): ReactElement => {
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [popupText, setPopupText] = useState<string | null>();
  const [showShareMenu, setShowShareMenu] = useState(false);
  let { journeyId } = route.params;
  const stagesCtx = useContext(StagesContext);
  const journey = stagesCtx.findJourney(journeyId);

  useEffect(() => {
    function activatePopup() {
      if (route.params?.popupText) {
        setPopupText(route.params?.popupText);
      }
    }

    activatePopup();
  }, [route.params]);

  function handleClosePopup() {
    setPopupText(null);
  }

  function handlePressReload() {
    setError(null);
    setRefresh((prev) => prev + 1);
  }

  function handleAddStage() {
    navigation.navigate(
      'StageStackNavigator',
      stageStackParams('ManageStage', { journeyId: journeyId }),
    );
  }

  function handleAnalyze() {
    // The check is a screen of the root stack, outside the journey's tabs
    navigation
      .getParent<NativeStackNavigationProp<StackParamList>>()
      ?.navigate('JourneyAnalysis', { journeyId });
  }

  const hasStages = (journey?.stages?.length ?? 0) > 0;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: journey?.name,
      headerRight: () => (
        <View style={styles.headerActions}>
          {journey && (
            <IconButton
              icon={Icons.share}
              onPress={() => setShowShareMenu(true)}
              size={26}
            />
          )}
          {hasStages && (
            <IconButton
              icon={Icons.sparkles}
              onPress={handleAnalyze}
              size={26}
              requiresConnection
            />
          )}
          <IconButton
            icon={Icons.add}
            onPress={handleAddStage}
            size={32}
            requiresConnection
          />
        </View>
      ),
    });
  }, [navigation, journey, hasStages]);

  let content;

  if (isFetching) {
    content = <InfoText content='Loading Stages...' />;
  } else if ((!journey?.stages || journey.stages.length === 0) && !error) {
    content = <InfoText content='No Stages found!' />;
  } else if (journey?.stages) {
    content = <StageList journey={journey} stages={journey.stages} />;
  }

  if (error) {
    return (
      <ErrorOverlay
        message={error}
        onPress={handlePressReload}
        buttonText='Reload'
      />
    );
  }

  return (
    <View style={styles.root}>
      {journey && (
        <ShareMenu
          visible={showShareMenu}
          title={journey.name}
          buildText={(options) => journeyShareText(journey, options)}
          buildHtml={(options) => journeyShareHtml(journey, options)}
          onClose={() => setShowShareMenu(false)}
        />
      )}
      {popupText && (
        <Popup
          content={popupText}
          onClose={handleClosePopup}
          colorScheme={ColorScheme.accent}
        />
      )}
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default Planning;
