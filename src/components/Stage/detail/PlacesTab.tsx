import { ReactElement, useContext, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import {
  Icons,
  Location,
  LocationType,
  PlaceToVisit,
  Stage,
  StackParamList,
} from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { layoutTransition, Motion } from '../../../constants/motion';
import { PlaceContext } from '../../../store/place-context';
import { MediumContext } from '../../../store/medium-context';
import {
  toggleFavoritePlace,
  toggleVisitedPlace,
} from '../../../utils/http/place_to_visit';
import { isImageLink } from '../../../utils';
import { useAppData } from '../../../hooks/useAppData';
import { useIsOffline } from '../../../utils/offline/connectivity';
import IconButton from '../../UI/IconButton';
import LinkImageModal from '../../UI/LinkImageModal';
import LocalMediaList from '../../Images/LocalMediaList';
import ActionChip from './ActionChip';
import EmptyState from './EmptyState';

interface PlacesTabProps {
  stage: Stage;
  onAdd: () => void;
  onRemove: (placeId: number) => void;
}

/** Places of the stage as a checklist: tick off what you have seen. */
const PlacesTab: React.FC<PlacesTabProps> = ({
  stage,
  onAdd,
  onRemove,
}): ReactElement => {
  const isOffline = useIsOffline();
  const [openId, setOpenId] = useState<number | null>(null);
  const places = stage.placesToVisit ?? [];
  const visited = places.filter((place) => place.visited).length;

  if (places.length === 0) {
    return (
      <EmptyState
        text={`No places picked for ${stage.title} yet.`}
        actionLabel='+ Add'
        onAction={onAdd}
        disabled={isOffline}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.progressRow}>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${(visited / places.length) * 100}%` },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {visited} of {places.length} visited
        </Text>
      </View>
      <View style={styles.card}>
        {places.map((place, index) => (
          <PlaceRow
            key={place.id}
            place={place}
            stageId={stage.id}
            isFirst={index === 0}
            isOpen={openId === place.id}
            onToggleOpen={() =>
              setOpenId((current) => (current === place.id ? null : place.id))
            }
            onRemove={() => onRemove(place.id)}
          />
        ))}
      </View>
    </View>
  );
};

interface PlaceRowProps {
  place: PlaceToVisit;
  stageId: number;
  isFirst: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onRemove: () => void;
}

const PlaceRow: React.FC<PlaceRowProps> = ({
  place,
  stageId,
  isFirst,
  isOpen,
  onToggleOpen,
  onRemove,
}): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const placesCtx = useContext(PlaceContext);
  const mediumCtx = useContext(MediumContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const isOffline = useIsOffline();
  const [showImage, setShowImage] = useState(false);
  const [showMedia, setShowMedia] = useState(false);

  const hasMedia = mediumCtx.hasMedia('PlaceToVisit', place.id);
  const hasLocation = !!(place.latitude && place.longitude);

  async function handleToggleFavorite() {
    const response = await toggleFavoritePlace(place.id);
    if (!response.error) {
      placesCtx.toggleFavorite(place.id);
      fetchStageCountryPlaceAndMediaData();
    }
  }

  async function handleToggleVisited() {
    const response = await toggleVisitedPlace(place.id);
    if (!response.error) {
      placesCtx.toggleVisited(place.id);
      fetchStageCountryPlaceAndMediaData();
    }
  }

  function handleShowOnMap() {
    const location: Location = {
      belonging: 'Undefined',
      locationType: LocationType.placeToVisit,
      data: {
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
      },
      done: place.visited,
    };
    navigation.navigate('ShowMap', {
      location,
      colorScheme: 'complementary',
      customCountryIds: [place.countryId],
    });
  }

  function handleEdit() {
    navigation.navigate('ManagePlaceToVisit', {
      placeId: place.id,
      countryId: place.countryId,
      stageId,
    });
  }

  return (
    <Animated.View
      layout={layoutTransition}
      style={[styles.row, !isFirst && styles.rowDivider]}
    >
      {place.link && (
        <LinkImageModal
          link={place.link}
          onClose={() => setShowImage(false)}
          visible={showImage}
        />
      )}
      <LocalMediaList
        visible={showMedia}
        handleClose={() => setShowMedia(false)}
        placeId={place.id}
      />
      <View style={styles.rowMain}>
        <Pressable
          onPress={onToggleOpen}
          style={styles.rowPress}
          accessibilityRole='button'
          accessibilityState={{ expanded: isOpen }}
          accessibilityLabel={`${place.name}, show actions`}
        >
          <View style={[styles.thumb, place.visited && styles.thumbVisited]}>
            <Ionicons
              name={Icons.location}
              size={20}
              color={
                place.visited
                  ? GlobalStyles.colors.inkMuted
                  : GlobalStyles.colors.primary
              }
            />
          </View>
          <View style={styles.rowText}>
            <Text
              style={[styles.name, place.visited && styles.nameVisited]}
              numberOfLines={1}
            >
              {place.name}
            </Text>
            {!!place.description && (
              <Text style={styles.description} numberOfLines={isOpen ? 4 : 1}>
                {place.description}
              </Text>
            )}
          </View>
        </Pressable>
        <IconButton
          icon={place.favorite ? Icons.heartFilled : Icons.heartOutline}
          onPress={handleToggleFavorite}
          requiresConnection
          size={22}
          color={
            place.favorite
              ? GlobalStyles.colors.accent
              : GlobalStyles.colors.line
          }
          containerStyle={styles.iconButton}
        />
        <Pressable
          onPress={handleToggleVisited}
          disabled={isOffline}
          hitSlop={6}
          accessibilityRole='checkbox'
          accessibilityState={{ checked: place.visited, disabled: isOffline }}
          accessibilityLabel={`Visited ${place.name}`}
          style={[styles.checkTarget, isOffline && styles.disabled]}
        >
          <View style={[styles.check, place.visited && styles.checkOn]}>
            {place.visited && (
              <Ionicons
                name='checkmark'
                size={16}
                color={GlobalStyles.colors.onPrimary}
              />
            )}
          </View>
        </Pressable>
      </View>
      {isOpen && (
        <Animated.View
          entering={FadeIn.duration(Motion.duration.base)}
          style={styles.actions}
        >
          {hasLocation && (
            <ActionChip icon='map-outline' label='Map' onPress={handleShowOnMap} />
          )}
          {place.link &&
            (isImageLink(place.link) ? (
              <ActionChip
                icon='image-outline'
                label='Image'
                onPress={() => setShowImage(true)}
              />
            ) : (
              <ActionChip
                icon='link-outline'
                label='Link'
                onPress={() => Linking.openURL(place.link!)}
              />
            ))}
          {hasMedia && (
            <ActionChip
              icon='images-outline'
              label='Media'
              onPress={() => setShowMedia(true)}
            />
          )}
          <ActionChip
            icon='create-outline'
            label='Edit'
            onPress={handleEdit}
            requiresConnection
          />
          <ActionChip
            icon='remove-circle-outline'
            label='Remove'
            tone='danger'
            onPress={onRemove}
            requiresConnection
          />
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: GlobalStyles.colors.line,
  },
  fill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: GlobalStyles.colors.primary,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.inkMuted,
  },
  card: {
    paddingVertical: 4,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  row: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: GlobalStyles.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  thumbVisited: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  nameVisited: {
    color: GlobalStyles.colors.inkMuted,
    textDecorationLine: 'line-through',
  },
  description: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  iconButton: {
    margin: 0,
    padding: 8,
  },
  checkTarget: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: GlobalStyles.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    borderColor: GlobalStyles.colors.primary,
    backgroundColor: GlobalStyles.colors.primary,
  },
  disabled: {
    opacity: 0.35,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
    paddingBottom: 6,
    paddingLeft: 56,
  },
});

export default PlacesTab;
