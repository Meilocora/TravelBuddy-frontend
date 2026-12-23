import React, {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { View, RefreshControl } from 'react-native';
import { RouteProp, useNavigation } from '@react-navigation/native';
import { StyleSheet } from 'react-native';

import JourneysList from '../../components/Journeys/JourneysList';
import ErrorOverlay from '../../components/UI/ErrorOverlay';
import { BottomTabsParamList, Icons, StackParamList } from '../../models';
import Popup from '../../components/UI/Popup';
import CurrentElementList from '../../components/CurrentElements/CurrentElementList';
import { GlobalStyles } from '../../constants/styles';
import { useAppData } from '../../hooks/useAppData';
import FloatingButton from '../../components/UI/FloatingButton';
import IconButton from '../../components/UI/IconButton';
import JourneysListSkeleton from '../../components/Journeys/JourneysListSkeleton';
import QuickSpendingButton from '../../components/CurrentElements/QuickSpendingButton';
import { StagesContext } from '../../store/stages-context';

interface AllJourneysProps {
  navigation: NativeStackNavigationProp<BottomTabsParamList, 'AllJourneys'>;
  route: RouteProp<BottomTabsParamList, 'AllJourneys'>;
}

const AllJourneys: React.FC<AllJourneysProps> = ({
  navigation,
  route,
}): ReactElement => {
  const [popupText, setPopupText] = useState<string | null>();
  const { isFetching, errors, triggerRefresh } = useAppData({
    autoFetch: true,
  });
  const stagesCtx = useContext(StagesContext);
  // With journeys from the last session or the cache on screen, reload in the
  // background: the skeleton is only for a first start without any data
  const showSkeleton = isFetching && stagesCtx.journeys.length === 0;

  const manageJourneyNavigation =
    useNavigation<NativeStackNavigationProp<StackParamList>>();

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
    triggerRefresh();
  }

  function handleAddJourney() {
    manageJourneyNavigation.navigate('ManageJourney', { journeyId: undefined });
  }

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row' }}>
          <IconButton
            color={GlobalStyles.colors.primary}
            size={24}
            icon={Icons.sparkles}
            onPress={() => manageJourneyNavigation.navigate('TripPlans')}
            accessibilityLabel='Plan a trip with AI'
          />
          <IconButton
            color={GlobalStyles.colors.ink}
            size={24}
            icon={Icons.person}
            onPress={() => {
              navigation.navigate('UserProfile');
            }}
          />
        </View>
      ),
    });
  }, [navigation, manageJourneyNavigation]);

  let content;
  if (showSkeleton) {
    content = <JourneysListSkeleton />;
  } else {
    content = (
      <JourneysList
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={triggerRefresh}
            colors={[GlobalStyles.colors.primary]}
            tintColor={GlobalStyles.colors.primary}
          />
        }
      />
    );
  }

  if (errors.length > 0) {
    return (
      <ErrorOverlay
        message={errors.join('\n')}
        onPress={handlePressReload}
        buttonText='Reload'
      />
    );
  }

  return (
    <View style={styles.root}>
      <CurrentElementList />
      {popupText && <Popup content={popupText} onClose={handleClosePopup} />}
      {content}
      {!showSkeleton && <QuickSpendingButton />}
      <FloatingButton
        onPress={handleAddJourney}
        icon={Icons.add}
        requiresConnection
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

export default AllJourneys;
