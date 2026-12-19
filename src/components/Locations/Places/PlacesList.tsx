import { ReactElement, useCallback, useContext, useState } from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  runOnJS,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import {
  NavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';

import { Icons, PlaceToVisit, StackParamList } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { layoutTransition, Motion } from '../../../constants/motion';
import { PlaceContext } from '../../../store/place-context';
import { useAppData } from '../../../hooks/useAppData';
import { useIsOffline } from '../../../utils/offline/connectivity';
import { deletePlace } from '../../../utils/http/place_to_visit';
import { countPlaces, getPlaceList, PlaceFilter } from '../../../utils/places';
import IconButton from '../../UI/IconButton';
import PressableScale from '../../UI/PressableScale';
import EmptyState from '../../Stage/detail/EmptyState';
import PlaceRow from './PlaceRow';
import VisitedProgress from './VisitedProgress';

/** Dragging the sheet further down than this closes it. */
const DISMISS_DISTANCE = 100;

const FILTERS: { key: PlaceFilter; label: string; icon?: Icons }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'favorites', label: 'Favorites', icon: Icons.heartFilled },
  { key: 'notPlanned', label: 'Not planned' },
  { key: 'visited', label: 'Visited' },
];

interface PlacesListProps {
  onCancel: () => void;
  countryId: number;
}

/** Sheet with all places of a country, to search, filter and tick off. */
const PlacesList: React.FC<PlacesListProps> = ({
  onCancel,
  countryId,
}): ReactElement => {
  const placesCtx = useContext(PlaceContext);
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const isOffline = useIsOffline();
  const { height: windowHeight } = useWindowDimensions();

  const [filter, setFilter] = useState<PlaceFilter>('all');
  const [sort, setSort] = useState<'asc' | 'desc'>('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [showVisited, setShowVisited] = useState(false);

  const places = placesCtx.getPlacesByCountry(countryId);
  const counts = countPlaces(places);
  const list = getPlaceList(places, { filter, searchTerm, sort });

  // Only the unfiltered list folds the visited places away
  const isGrouped = filter === 'all' && searchTerm.trim() === '';
  const mainList = isGrouped ? list.filter((place) => !place.visited) : list;
  const visitedList = isGrouped ? list.filter((place) => place.visited) : [];

  // The back button closes the sheet first, not the country
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          onCancel();
          return true;
        },
      );
      return () => subscription.remove();
    }, [onCancel]),
  );

  function handleAdd() {
    navigation.navigate('ManagePlaceToVisit', { placeId: null, countryId });
  }

  function handleSuggest() {
    navigation.navigate('PlaceSuggestions', { countryId });
  }

  function handleShowOnMap() {
    navigation.navigate('ShowMap', { customCountryIds: [countryId] });
  }

  async function handleDelete(placeId: number) {
    const response = await deletePlace(placeId);
    if (response.error) {
      Alert.alert('Could not delete the place', response.error);
      return;
    }
    placesCtx.deletePlace(placeId);
    fetchStageCountryPlaceAndMediaData();
  }

  function confirmDelete(place: PlaceToVisit) {
    Alert.alert(
      'Delete place?',
      `"${place.name}" will be deleted, also from its stages.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDelete(place.id),
        },
      ],
    );
  }

  // Drag the header down to close the sheet. The callbacks run as worklets on
  // the UI thread: they may only use plain values and shared values. Calling a
  // regular JS function there (e.g. Dimensions.get) crashes the app.
  const translateY = useSharedValue(0);
  const isDismissing = useSharedValue(false);
  const panGesture = Gesture.Pan()
    .withTestId('places-sheet-pan')
    .activeOffsetY([-10, 10])
    .onUpdate((event) => {
      if (!isDismissing.value) {
        translateY.value = Math.max(0, event.translationY);
      }
    })
    .onEnd((event) => {
      if (isDismissing.value) {
        return;
      }
      if (event.translationY > DISMISS_DISTANCE) {
        isDismissing.value = true;
        translateY.value = withTiming(
          windowHeight,
          { duration: Motion.duration.base },
          (isFinished) => {
            if (isFinished) {
              runOnJS(onCancel)();
            }
          },
        );
      } else {
        translateY.value = withSpring(0, Motion.spring);
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  function renderCard(items: PlaceToVisit[]) {
    return (
      <Animated.View layout={layoutTransition} style={styles.card}>
        {items.map((place, index) => (
          <PlaceRow
            key={place.id}
            place={place}
            isFirst={index === 0}
            isOpen={openId === place.id}
            onToggleOpen={() =>
              setOpenId((current) => (current === place.id ? null : place.id))
            }
            onDelete={() => confirmDelete(place)}
          />
        ))}
      </Animated.View>
    );
  }

  function getListLabel() {
    if (isGrouped) {
      return `Open · ${mainList.length}`;
    }
    return `${mainList.length} ${mainList.length === 1 ? 'result' : 'results'}`;
  }

  return (
    <View style={styles.overlay}>
      <Animated.View
        entering={FadeIn.duration(Motion.duration.base)}
        exiting={FadeOut.duration(Motion.duration.fast)}
        style={styles.backdrop}
      >
        <Pressable
          style={styles.backdropPress}
          onPress={onCancel}
          accessibilityRole='button'
          accessibilityLabel='Close places'
        />
      </Animated.View>

      <Animated.View
        entering={SlideInDown.duration(Motion.duration.slow)}
        exiting={SlideOutDown.duration(Motion.duration.base)}
        style={styles.sheetContainer}
      >
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <GestureDetector gesture={panGesture}>
            <View style={styles.header}>
              <View style={styles.grip} />
              <View style={styles.titleRow}>
                <Text style={styles.title} accessibilityRole='header'>
                  Places to visit
                </Text>
                <View style={styles.titleActions}>
                  <IconButton
                    icon={Icons.sparkles}
                    onPress={handleSuggest}
                    size={22}
                    color={GlobalStyles.colors.primary}
                    containerStyle={styles.mapButton}
                    requiresConnection
                  />
                  <IconButton
                    icon={Icons.map}
                    onPress={handleShowOnMap}
                    size={22}
                    color={GlobalStyles.colors.primary}
                    containerStyle={styles.mapButton}
                  />
                </View>
              </View>
              <VisitedProgress visited={counts.visited} total={counts.all} />
            </View>
          </GestureDetector>

          <View style={styles.search}>
            <Ionicons
              name={Icons.search}
              size={18}
              color={GlobalStyles.colors.inkMuted}
            />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder='Search places'
              placeholderTextColor={GlobalStyles.colors.inkMuted}
              accessibilityLabel='Search places'
              autoCorrect={false}
              returnKeyType='search'
              style={styles.searchInput}
            />
            {searchTerm !== '' && (
              <IconButton
                icon={Icons.close}
                onPress={() => setSearchTerm('')}
                size={18}
                color={GlobalStyles.colors.inkMuted}
                containerStyle={styles.clearButton}
              />
            )}
            <Pressable
              onPress={() => setSort(sort === 'asc' ? 'desc' : 'asc')}
              hitSlop={10}
              accessibilityRole='button'
              accessibilityLabel={
                sort === 'asc' ? 'Sorted A to Z' : 'Sorted Z to A'
              }
              style={styles.sort}
            >
              <Ionicons
                name='swap-vertical'
                size={16}
                color={GlobalStyles.colors.primaryText}
              />
              <Text style={styles.sortText}>
                {sort === 'asc' ? 'A–Z' : 'Z–A'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps='handled'
            style={styles.filters}
            contentContainerStyle={styles.filtersContent}
          >
            {FILTERS.map(({ key, label, icon }) => {
              const isActive = filter === key;
              return (
                <PressableScale
                  key={key}
                  onPress={() => setFilter(key)}
                  accessibilityRole='button'
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={`${label}, ${counts[key]}`}
                  style={[styles.filter, isActive && styles.filterActive]}
                >
                  {icon ? (
                    <Ionicons
                      name={icon}
                      size={14}
                      color={
                        isActive
                          ? GlobalStyles.colors.onPrimary
                          : GlobalStyles.colors.favorite
                      }
                    />
                  ) : (
                    <Text
                      style={[
                        styles.filterText,
                        isActive && styles.filterTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.filterCount,
                      isActive && styles.filterTextActive,
                    ]}
                  >
                    {counts[key]}
                  </Text>
                </PressableScale>
              );
            })}
          </ScrollView>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps='handled'
          >
            {places.length === 0 ? (
              <EmptyState
                text='No places in this country yet.'
                actionLabel='+ Add'
                onAction={handleAdd}
                disabled={isOffline}
              />
            ) : mainList.length > 0 ? (
              <>
                <Text style={styles.listLabel}>{getListLabel()}</Text>
                {renderCard(mainList)}
              </>
            ) : (
              <EmptyState
                text={
                  isGrouped
                    ? 'You have visited every place here.'
                    : 'No places match.'
                }
              />
            )}

            {visitedList.length > 0 && (
              <Animated.View
                layout={layoutTransition}
                style={styles.visitedGroup}
              >
                <PressableScale
                  onPress={() => setShowVisited((previous) => !previous)}
                  accessibilityRole='button'
                  accessibilityState={{ expanded: showVisited }}
                  style={styles.visitedToggle}
                >
                  <Ionicons
                    name={Icons.checkmarkFilled}
                    size={22}
                    color={GlobalStyles.colors.visited}
                  />
                  <Text style={styles.visitedText}>Visited</Text>
                  <Text style={styles.visitedCount}>{visitedList.length}</Text>
                  <Ionicons
                    name={showVisited ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={GlobalStyles.colors.inkMuted}
                    style={styles.visitedChevron}
                  />
                </PressableScale>
                {showVisited && renderCard(visitedList)}
              </Animated.View>
            )}
          </ScrollView>

          <PressableScale
            onPress={handleAdd}
            disabled={isOffline}
            accessibilityRole='button'
            accessibilityState={{ disabled: isOffline }}
            style={[styles.addButton, isOffline && styles.offline]}
          >
            <Ionicons
              name={Icons.add}
              size={22}
              color={GlobalStyles.colors.onAccent}
            />
            <Text style={styles.addLabel}>Add place</Text>
          </PressableScale>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(16, 32, 43, 0.4)',
  },
  backdropPress: {
    flex: 1,
  },
  sheetContainer: {
    flex: 1,
    marginTop: 24,
  },
  sheet: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: GlobalStyles.radius.lg,
    borderTopRightRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.bg,
  },
  header: {
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  grip: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: GlobalStyles.colors.line,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  titleActions: {
    flexDirection: 'row',
    gap: 8,
  },
  mapButton: {
    width: 44,
    height: 44,
    marginHorizontal: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.surface,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontSize: 14,
    color: GlobalStyles.colors.ink,
  },
  clearButton: {
    marginHorizontal: 0,
    padding: 4,
  },
  sort: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
  },
  filters: {
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 12,
  },
  filtersContent: {
    gap: 8,
    paddingHorizontal: 20,
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.surface,
  },
  filterActive: {
    borderColor: GlobalStyles.colors.primary,
    backgroundColor: GlobalStyles.colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  filterCount: {
    fontSize: 13,
    fontWeight: '800',
    color: GlobalStyles.colors.inkMuted,
  },
  filterTextActive: {
    color: GlobalStyles.colors.onPrimary,
  },
  list: {
    flex: 1,
    marginTop: 4,
  },
  listContent: {
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 10,
    // Room for the add button
    paddingBottom: 110,
  },
  listLabel: {
    paddingHorizontal: 4,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: GlobalStyles.colors.inkMuted,
  },
  card: {
    paddingVertical: 4,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  visitedGroup: {
    gap: 10,
  },
  visitedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.md + 4,
    backgroundColor: GlobalStyles.colors.surface,
  },
  visitedText: {
    fontSize: 14,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  visitedCount: {
    fontSize: 14,
    fontWeight: '700',
    color: GlobalStyles.colors.inkMuted,
  },
  visitedChevron: {
    marginLeft: 'auto',
  },
  addButton: {
    position: 'absolute',
    right: 20,
    bottom: 24,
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
  addLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.onAccent,
  },
  offline: {
    opacity: 0.35,
  },
});

export default PlacesList;
