import { ReactElement, useContext, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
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
import { Medium } from '../../../models/media';
import { GlobalStyles } from '../../../constants/styles';
import { layoutTransition, Motion } from '../../../constants/motion';
import { PlaceContext } from '../../../store/place-context';
import { MediumContext } from '../../../store/medium-context';
import { StagesContext } from '../../../store/stages-context';
import {
  toggleFavoritePlace,
  toggleVisitedPlace,
} from '../../../utils/http/place_to_visit';
import { isImageLink } from '../../../utils';
import { isNotPlanned } from '../../../utils/places';
import { useAppData } from '../../../hooks/useAppData';
import { useOpenStageView } from '../../../hooks/useOpenStageView';
import { useIsOffline } from '../../../utils/offline/connectivity';
import IconButton from '../../UI/IconButton';
import LinkImageModal from '../../UI/LinkImageModal';
import LocalMediaList from '../../Images/LocalMediaList';
import ActionChip from '../../Stage/detail/ActionChip';
import PlaceThumb from './PlaceThumb';

const MAX_PHOTOS = 3;

interface PlaceRowProps {
  place: PlaceToVisit;
  isFirst: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  /** The stage the row is shown in; without it, the place's stages are shown. */
  stageId?: number;
  /** Takes the place out of the stage. */
  onRemove?: () => void;
  /** Deletes the place itself. */
  onDelete?: () => void;
}

/** Still image of a medium, undefined for a video without a thumbnail. */
function getPreviewUrl(medium: Medium): string | undefined {
  return medium.mediumType === 'video' ? medium.thumbnailUrl : medium.url;
}

/** A place in a checklist: tap it for photos, description and actions. */
const PlaceRow: React.FC<PlaceRowProps> = ({
  place,
  isFirst,
  isOpen,
  onToggleOpen,
  stageId,
  onRemove,
  onDelete,
}): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const placesCtx = useContext(PlaceContext);
  const mediumCtx = useContext(MediumContext);
  const stagesCtx = useContext(StagesContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const openStageView = useOpenStageView();
  const isOffline = useIsOffline();
  const [showImage, setShowImage] = useState(false);
  const [showMedia, setShowMedia] = useState(false);

  const media = mediumCtx.media.filter(
    (medium) => medium.placeToVisitId === place.id,
  );
  const photos = media
    .filter((medium) => !!getPreviewUrl(medium))
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const hiddenMedia = media.length - MAX_PHOTOS;
  const hasImageLink = !!place.link && isImageLink(place.link);
  const thumbUrl =
    photos.length > 0
      ? getPreviewUrl(photos[0])
      : hasImageLink
        ? place.link
        : undefined;

  const hasLocation = !!(place.latitude && place.longitude);
  const stages = stageId
    ? []
    : (place.stageIds ?? [])
        .map((id) => stagesCtx.findStage(id))
        .filter((stage): stage is Stage => !!stage);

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
      colorScheme: stageId ? 'complementary' : 'primary',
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
      {isOpen && hasImageLink && (
        <LinkImageModal
          link={place.link!}
          onClose={() => setShowImage(false)}
          visible={showImage}
        />
      )}
      {isOpen && (
        <LocalMediaList
          visible={showMedia}
          handleClose={() => setShowMedia(false)}
          placeId={place.id}
        />
      )}
      <View style={styles.rowMain}>
        <Pressable
          onPress={onToggleOpen}
          style={styles.rowPress}
          accessibilityRole='button'
          accessibilityState={{ expanded: isOpen }}
          accessibilityLabel={`${place.name}, show actions`}
        >
          <PlaceThumb imageUrl={thumbUrl} visited={place.visited} />
          <View style={styles.rowText}>
            <Text
              style={[styles.name, place.visited && styles.nameVisited]}
              numberOfLines={isOpen ? 3 : 1}
            >
              {place.name}
            </Text>
            {!isOpen && !!place.description && (
              <Text style={styles.description} numberOfLines={1}>
                {place.description}
              </Text>
            )}
            {!stageId && isNotPlanned(place) && (
              <View style={[styles.badge, styles.badgeMuted]}>
                <Text style={[styles.badgeText, styles.badgeTextMuted]}>
                  Not planned
                </Text>
              </View>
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
      {stages.length > 0 && (
        <View style={styles.stages}>
          {(isOpen ? stages : stages.slice(0, 1)).map((stage) => (
            <Pressable
              key={stage.id}
              onPress={() => openStageView(stage.id, 'places')}
              hitSlop={{ top: 4, bottom: 8 }}
              accessibilityRole='button'
              accessibilityLabel={`Open stage ${stage.title}`}
              style={styles.badge}
            >
              <Text style={styles.badgeText} numberOfLines={1}>
                Stage {stage.position} · {stage.title}
              </Text>
            </Pressable>
          ))}
          {!isOpen && stages.length > 1 && (
            <Text style={styles.moreStages}>+{stages.length - 1}</Text>
          )}
        </View>
      )}
      {isOpen && (
        <Animated.View
          entering={FadeIn.duration(Motion.duration.base)}
          style={styles.details}
        >
          {photos.length > 0 && (
            <Pressable
              onPress={() => setShowMedia(true)}
              accessibilityRole='button'
              accessibilityLabel={`Show media of ${place.name}`}
              style={styles.photos}
            >
              {photos.slice(0, MAX_PHOTOS).map((medium, index) => (
                <View key={medium.id} style={styles.photo}>
                  <Image
                    source={{ uri: getPreviewUrl(medium) }}
                    contentFit='cover'
                    style={styles.photoImage}
                  />
                  {index === MAX_PHOTOS - 1 && hiddenMedia > 0 && (
                    <View style={styles.photoOverlay}>
                      <Text style={styles.photoOverlayText}>
                        +{hiddenMedia}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </Pressable>
          )}
          {!!place.description && (
            <Text style={styles.fullDescription}>{place.description}</Text>
          )}
          <View style={styles.actions}>
            {hasLocation && (
              <ActionChip
                icon='map-outline'
                label='Map'
                onPress={handleShowOnMap}
              />
            )}
            {!!place.link &&
              (hasImageLink ? (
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
            {media.length > 0 && (
              <ActionChip
                icon='images-outline'
                label={`Media · ${media.length}`}
                onPress={() => setShowMedia(true)}
              />
            )}
            <ActionChip
              icon='create-outline'
              label='Edit'
              onPress={handleEdit}
              requiresConnection
            />
            {onRemove && (
              <ActionChip
                icon='remove-circle-outline'
                label='Remove'
                tone='danger'
                onPress={onRemove}
                requiresConnection
              />
            )}
            {onDelete && (
              <ActionChip
                icon='trash-outline'
                label='Delete'
                tone='danger'
                onPress={onDelete}
                requiresConnection
              />
            )}
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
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
    minHeight: 56,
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
  // Lines up with the name: thumb (48) + gap (12)
  stages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 60,
    paddingBottom: 4,
  },
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '85%',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.primarySoft,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  badgeMuted: {
    marginTop: 4,
    borderStyle: 'dashed',
    borderColor: GlobalStyles.colors.line,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
  },
  badgeTextMuted: {
    color: GlobalStyles.colors.inkMuted,
  },
  moreStages: {
    fontSize: 11,
    fontWeight: '700',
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
  details: {
    gap: 10,
    paddingTop: 6,
    paddingBottom: 8,
  },
  photos: {
    flexDirection: 'row',
    gap: 6,
  },
  photo: {
    flex: 1,
    height: 84,
    borderRadius: GlobalStyles.radius.md,
    overflow: 'hidden',
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16, 32, 43, 0.5)',
  },
  photoOverlayText: {
    fontSize: 15,
    fontWeight: '800',
    color: GlobalStyles.colors.surface,
  },
  fullDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: GlobalStyles.colors.ink,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default PlaceRow;
