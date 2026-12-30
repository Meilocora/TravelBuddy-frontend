import {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';

import {
  ColorScheme,
  Icons,
  JourneyBottomTabsParamsList,
  StackParamList,
} from '../../models';
import StageList from '../../components/Stage/StageList';
import { RouteProp } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import IconButton from '../../components/UI/IconButton';
import HeaderMenu, { HeaderMenuItem } from '../../components/UI/HeaderMenu';
import Popup from '../../components/UI/Popup';
import InfoText from '../../components/UI/InfoText';
import ErrorOverlay from '../../components/UI/ErrorOverlay';
import { StagesContext } from '../../store/stages-context';
import { stageStackParams } from '../../utils/stageNavigation';
import ShareMenu from '../../components/UI/ShareMenu';
import { journeyShareHtml, journeyShareText } from '../../utils/tripShare';
import { canEditWithPlanner } from '../../utils/tripChanges';
import { isJourneyToday } from '../../utils/dailyBriefing';
import WrappingHeaderTitle from '../../components/UI/WrappingHeaderTitle';

/**
 * Width of the header's buttons: "+" (30 + padding 12 + margin 16) and the
 * menu (24 + 12 + 16). The centred title keeps that much room on both sides.
 */
const HEADER_ACTIONS_WIDTH = 112;

interface PlanningProps {
  // A tab of the journey's bottom tabs: their header has the tab options
  navigation: BottomTabNavigationProp<JourneyBottomTabsParamsList, 'Planning'>;
  route: RouteProp<JourneyBottomTabsParamsList, 'Planning'>;
}

const Planning: React.FC<PlanningProps> = ({
  route,
  navigation,
}): ReactElement => {
  const { width: windowWidth } = useWindowDimensions();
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

  function handleEditWithPlanner() {
    navigation
      .getParent<NativeStackNavigationProp<StackParamList>>()
      ?.navigate('TripPlanChat', { journeyId });
  }

  function handleOpenBriefing() {
    navigation
      .getParent<NativeStackNavigationProp<StackParamList>>()
      ?.navigate('DailyBriefing', { journeyId });
  }

  const hasStages = (journey?.stages?.length ?? 0) > 0;

  // Less frequent actions go into the menu, so the journey name has room
  const menuItems: HeaderMenuItem[] = [];
  if (journey) {
    menuItems.push({
      icon: Icons.share,
      label: 'Share',
      onPress: () => setShowShareMenu(true),
    });
  }
  if (journey && isJourneyToday(journey)) {
    menuItems.push({
      icon: Icons.today,
      label: 'Today',
      onPress: handleOpenBriefing,
    });
  }
  if (journey && canEditWithPlanner(journey.scheduled_end_time)) {
    menuItems.push({
      icon: Icons.edit,
      label: 'Change with AI',
      onPress: handleEditWithPlanner,
      requiresConnection: true,
    });
  }
  if (hasStages) {
    menuItems.push({
      icon: Icons.sparkles,
      label: 'Check with AI',
      onPress: handleAnalyze,
      requiresConnection: true,
    });
  }

  useLayoutEffect(() => {
    navigation.setOptions({
      title: journey?.name,
      // A long name wraps instead of running under "+"
      headerTitle: ({ children, tintColor }) => (
        <WrappingHeaderTitle tintColor={tintColor}>
          {children}
        </WrappingHeaderTitle>
      ),
      headerTitleContainerStyle: {
        maxWidth: windowWidth - 2 * HEADER_ACTIONS_WIDTH,
      },
      headerRight: () => (
        <View style={styles.headerActions}>
          <IconButton
            icon={Icons.add}
            onPress={handleAddStage}
            size={30}
            requiresConnection
            accessibilityLabel='Add stage'
          />
          <HeaderMenu items={menuItems} />
        </View>
      ),
    });
  }, [navigation, journey, hasStages, windowWidth]);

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
