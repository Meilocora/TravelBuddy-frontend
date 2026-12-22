import {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import Animated, {
  FadeIn,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
  ZoomIn,
} from 'react-native-reanimated';

import { Icons, StageStackParamList, StageTab } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { layoutTransition, Motion } from '../../../constants/motion';
import { StagesContext } from '../../../store/stages-context';
import { useAppData } from '../../../hooks/useAppData';
import { useIsOffline } from '../../../utils/offline/connectivity';
import { validateIsOver } from '../../../utils';
import {
  addStageToPlace,
  deleteActivity,
  fetchavailablePlacesByCountry,
  removeStageFromPlace,
} from '../../../utils/http';
import IconButton from '../../../components/UI/IconButton';
import InfoText from '../../../components/UI/InfoText';
import PressableScale from '../../../components/UI/PressableScale';
import PlacesSelection from '../../../components/Stage/ManageStage/PlacesSelection';
import BookingSearchButton from '../../../components/Stage/BookingSearchButton';
import StageSummary from '../../../components/Stage/detail/StageSummary';
import StageTabBar from '../../../components/Stage/detail/StageTabBar';
import TransportTab from '../../../components/Stage/detail/TransportTab';
import PlacesTab from '../../../components/Stage/detail/PlacesTab';
import ActivitiesTab from '../../../components/Stage/detail/ActivitiesTab';
import SpendingsTab from '../../../components/Stage/detail/SpendingsTab';
import ShareMenu from '../../../components/UI/ShareMenu';
import { stageShareHtml, stageShareText } from '../../../utils/tripShare';

interface StageDetailProps {
  navigation: NativeStackNavigationProp<StageStackParamList, 'StageDetail'>;
  route: RouteProp<StageStackParamList, 'StageDetail'>;
}

const TABS: { key: StageTab; label: string; addLabel: string }[] = [
  { key: 'transport', label: 'Transport', addLabel: 'Add transport' },
  { key: 'places', label: 'Places', addLabel: 'Add place' },
  { key: 'activities', label: 'Activities', addLabel: 'Add activity' },
  { key: 'spendings', label: 'Spendings', addLabel: 'Add spending' },
];

/**
 * One stage at a time: summary on top, then transport, places, activities
 * and spendings on pages you swipe between. The add button adds to the
 * open page.
 */
const StageDetail: React.FC<StageDetailProps> = ({
  navigation,
  route,
}): ReactElement => {
  const { stageId, tab } = route.params;
  const stagesCtx = useContext(StagesContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const isOffline = useIsOffline();
  const { width } = useWindowDimensions();

  const stage = stagesCtx.findStage(stageId);
  const journey = stagesCtx.findStagesJourney(stageId);

  const initialIndex = Math.max(
    0,
    TABS.findIndex((item) => item.key === tab),
  );
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [showPlaceSelection, setShowPlaceSelection] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const pagerRef = useAnimatedRef<Animated.ScrollView>();
  const scrollX = useSharedValue(initialIndex * width);
  const didScrollToInitial = useRef(false);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

  // Hide the journey's tab bar while the stage stack is open
  useEffect(() => {
    navigation.getParent()?.setOptions({
      tabBarStyle: { display: 'none' },
    });
  }, [navigation]);

  const stagesCount = journey?.stages?.length ?? 0;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitle}>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            Stage {stage?.position} of {stagesCount}
            {stage?.country ? ` · ${stage.country.name}` : ''}
          </Text>
          <Text style={styles.headerMain} numberOfLines={1}>
            {stage?.title ?? 'Stage'}
          </Text>
        </View>
      ),
      headerLeft: ({ tintColor }) => (
        <IconButton
          icon={Icons.arrowBack}
          color={tintColor}
          size={24}
          onPress={() => navigation.goBack()}
        />
      ),
      headerRight: ({ tintColor }) =>
        stage && journey ? (
          <View style={styles.headerActions}>
            <IconButton
              icon={Icons.share}
              color={tintColor}
              size={24}
              onPress={() => setShowShareMenu(true)}
            />
            <IconButton
              icon={Icons.edit}
              color={tintColor}
              size={24}
              requiresConnection
              onPress={() =>
                navigation.navigate('ManageStage', {
                  journeyId: journey.id,
                  stageId: stage.id,
                })
              }
            />
          </View>
        ) : null,
    });
  }, [navigation, stage, journey, stagesCount]);

  if (!stage) {
    return <InfoText content='This stage no longer exists.' />;
  }

  const isOver = validateIsOver(stage.scheduled_end_time);
  const counts = [
    stage.transportations?.length ?? 0,
    stage.placesToVisit?.length ?? 0,
    stage.activities?.length ?? 0,
    stage.costs.spendings?.length ?? 0,
  ];
  const activeTab = TABS[activeIndex].key;
  // Past stages get no new activities, as before
  const showAddButton = !(activeTab === 'activities' && isOver);

  function goToPage(index: number, animated = true) {
    pagerRef.current?.scrollTo({ x: index * width, animated });
    setActiveIndex(index);
  }

  function handlePagerLayout() {
    if (!didScrollToInitial.current && initialIndex > 0) {
      didScrollToInitial.current = true;
      pagerRef.current?.scrollTo({ x: initialIndex * width, animated: false });
    }
  }

  function handleMomentumEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    setActiveIndex(Math.min(Math.max(index, 0), TABS.length - 1));
  }

  async function handleRefresh() {
    setRefreshing(true);
    await fetchStageCountryPlaceAndMediaData();
    setRefreshing(false);
  }

  function handleManageTransportation(
    targetStageId: number,
    transportationId?: number,
  ) {
    navigation.navigate('ManageTransportation', {
      journeyId: journey!.id,
      stageId: targetStageId,
      transportationId,
    });
  }

  async function handleAddPlace(placeId: number) {
    stagesCtx.togglePlaceInStage(stage!.id, placeId);
    await addStageToPlace(placeId, stage!.id);
    fetchStageCountryPlaceAndMediaData();
  }

  async function handleRemovePlace(placeId: number) {
    stagesCtx.togglePlaceInStage(stage!.id, placeId);
    await removeStageFromPlace(placeId, stage!.id);
    fetchStageCountryPlaceAndMediaData();
  }

  async function handleDeleteActivity(activityId: number) {
    await deleteActivity(activityId);
    fetchStageCountryPlaceAndMediaData();
  }

  function handleAdd() {
    switch (activeTab) {
      case 'transport':
        handleManageTransportation(stage!.id);
        break;
      case 'places':
        setShowPlaceSelection(true);
        break;
      case 'activities':
        navigation.navigate('ManageActivity', { stageId: stage!.id });
        break;
      case 'spendings':
        navigation.navigate('ManageSpending', { stageId: stage!.id });
        break;
    }
  }

  const pages: ReactElement[] = [
    <TransportTab
      stage={stage}
      journey={journey}
      onManage={handleManageTransportation}
    />,
    <PlacesTab
      stage={stage}
      onAdd={() => setShowPlaceSelection(true)}
      onRemove={handleRemovePlace}
    />,
    <ActivitiesTab
      stage={stage}
      onAdd={() => navigation.navigate('ManageActivity', { stageId: stage.id })}
      onEdit={(activityId) =>
        navigation.navigate('ManageActivity', {
          stageId: stage.id,
          activityId,
        })
      }
      onDelete={handleDeleteActivity}
    />,
    <SpendingsTab
      stage={stage}
      onAdd={() => navigation.navigate('ManageSpending', { stageId: stage.id })}
      onEdit={(spendingId) =>
        navigation.navigate('ManageSpending', {
          stageId: stage.id,
          spendingId,
        })
      }
    />,
  ];

  const countryName = stage.country?.name ?? '';

  return (
    <View style={styles.root}>
      <ShareMenu
        visible={showShareMenu}
        title={stage.title}
        buildText={(options) => stageShareText(stage, journey, options)}
        buildHtml={(options) => stageShareHtml(stage, journey, options)}
        onClose={() => setShowShareMenu(false)}
      />
      {showPlaceSelection && (
        <Modal visible transparent>
          <PlacesSelection
            chosenPlaces={(stage.placesToVisit ?? []).map(
              (place) => place.name,
            )}
            countryName={countryName}
            onAddHandler={handleAddPlace}
            onCloseModal={() => setShowPlaceSelection(false)}
            onFetchRequest={() =>
              fetchavailablePlacesByCountry(stage.id, countryName)
            }
            stageId={stage.id}
          />
        </Modal>
      )}

      <View style={styles.top}>
        <StageSummary stage={stage} />
        <BookingSearchButton stage={stage} />
        <StageTabBar
          tabs={TABS.map((item, index) => ({
            label: item.label,
            count: counts[index],
          }))}
          activeIndex={activeIndex}
          scrollX={scrollX}
          pageWidth={width}
          onPress={(index) => goToPage(index)}
        />
      </View>

      <Animated.ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        onLayout={handlePagerLayout}
        contentOffset={{ x: initialIndex * width, y: 0 }}
        style={styles.pager}
      >
        {pages.map((page, index) => (
          <ScrollView
            key={TABS[index].key}
            style={{ width }}
            contentContainerStyle={styles.page}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[GlobalStyles.colors.primary]}
                tintColor={GlobalStyles.colors.primary}
              />
            }
          >
            {page}
          </ScrollView>
        ))}
      </Animated.ScrollView>

      {showAddButton && (
        <Animated.View
          entering={ZoomIn.springify()
            .damping(Motion.spring.damping)
            .stiffness(Motion.spring.stiffness)}
          layout={layoutTransition}
          style={styles.fabContainer}
        >
          <PressableScale
            onPress={handleAdd}
            disabled={isOffline}
            accessibilityRole='button'
            accessibilityState={{ disabled: isOffline }}
            style={[styles.fab, isOffline && styles.offline]}
          >
            <Ionicons
              name={Icons.add}
              size={22}
              color={GlobalStyles.colors.onAccent}
            />
            <Animated.Text
              key={activeTab}
              entering={FadeIn.duration(Motion.duration.base)}
              style={styles.fabLabel}
            >
              {TABS[activeIndex].addLabel}
            </Animated.Text>
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  root: {
    flex: 1,
    backgroundColor: GlobalStyles.colors.bg,
  },
  headerTitle: {
    alignItems: 'center',
    maxWidth: 240,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  headerMain: {
    fontSize: 18,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  top: {
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
  pager: {
    flex: 1,
  },
  page: {
    paddingHorizontal: 16,
    paddingTop: 4,
    // Room for the add button
    paddingBottom: 110,
  },
  fabContainer: {
    position: 'absolute',
    right: 20,
    bottom: 24,
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 52,
    paddingLeft: 18,
    paddingRight: 22,
    borderRadius: 26,
    backgroundColor: GlobalStyles.colors.accent,
    ...GlobalStyles.shadow.raised,
  },
  fabLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.onAccent,
  },
  offline: {
    opacity: 0.35,
  },
});

export default StageDetail;
