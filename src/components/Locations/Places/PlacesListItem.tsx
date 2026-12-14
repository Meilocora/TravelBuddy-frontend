import { ReactElement, useContext, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import {
  Icons,
  Location,
  LocationType,
  PlaceToVisit,
  StackParamList,
} from '../../../models';
import IconButton from '../../UI/IconButton';
import { GlobalStyles } from '../../../constants/styles';
import Link from '../../UI/Link';
import { PlaceContext } from '../../../store/place-context';
import {
  toggleFavoritePlace,
  toggleVisitedPlace,
} from '../../../utils/http/place_to_visit';
import { CustomCountryContext } from '../../../store/custom-country-context';
import { isImageLink } from '../../../utils';
import { useAppData } from '../../../hooks/useAppData';
import { MediumContext } from '../../../store/medium-context';
import LinkImageModal from '../../UI/LinkImageModal';
import LocalMediaList from '../../Images/LocalMediaList';

interface PlacesListItemProps {
  place: PlaceToVisit;
  onToggleFavorite: (placeId: number) => void;
  onToggleVisited: (placeId: number) => void;
  onRemovePlace?: (placeId: number) => void;
  stageId?: number;
}

const PlacesListItem: React.FC<PlacesListItemProps> = ({
  place,
  onToggleFavorite,
  onToggleVisited,
  onRemovePlace,
  stageId,
}): ReactElement => {
  const [isOpened, setIsOpened] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [showMedia, setShowMedia] = useState(false);

  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const placesCtx = useContext(PlaceContext);
  const mediumCtx = useContext(MediumContext);
  const countryCtx = useContext(CustomCountryContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();

  const hasMedia = mediumCtx.hasMedia('PlaceToVisit', place.id);

  async function handleToggleFavorite() {
    const response = await toggleFavoritePlace(place.id);
    if (!response.error) {
      placesCtx.toggleFavorite(place.id);
      onToggleFavorite(place.id);
      fetchStageCountryPlaceAndMediaData();
    }
  }

  async function handleToggleVisited() {
    const response = await toggleVisitedPlace(place.id);
    countryCtx.customCountries[0].visited;
    if (!response.error) {
      placesCtx.toggleVisited(place.id);
      onToggleVisited(place.id);
      fetchStageCountryPlaceAndMediaData();
    }
  }

  function handleEdit() {
    navigation.navigate('ManagePlaceToVisit', {
      placeId: place.id,
      countryId: place.countryId,
      stageId: stageId,
    });
  }

  function handleRemove() {
    onRemovePlace?.(place.id);
  }

  function handleShowLocation() {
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
      location: location,
      colorScheme: stageId ? 'complementary' : 'primary',
      customCountryIds: [place.countryId],
    });
  }

  return (
    <>
      <LocalMediaList
        visible={showMedia}
        handleClose={() => setShowMedia(false)}
        placeId={place.id}
      />
      <LinkImageModal
        link={place.link!}
        onClose={() => setShowImage(false)}
        visible={showImage}
      />
      <Animated.View
        entering={FadeInDown.delay(100).duration(500)}
        exiting={FadeOutDown}
        style={styles.container}
      >
        <Pressable onPress={() => setIsOpened(!isOpened)}>
          <View style={styles.row}>
            <Text style={styles.name} ellipsizeMode='tail' numberOfLines={3}>
              {place.name}
            </Text>
            <View style={styles.buttonsContainer}>
              <IconButton
                icon={place.favorite ? Icons.heartFilled : Icons.heartOutline}
                onPress={handleToggleFavorite}
                requiresConnection
                color={GlobalStyles.colors.favorite}
                containerStyle={styles.button}
              />
              <IconButton
                icon={
                  place.visited ? Icons.checkmarkFilled : Icons.checkmarkOutline
                }
                onPress={handleToggleVisited}
                requiresConnection
                color={GlobalStyles.colors.visited}
                containerStyle={styles.button}
              />
              <IconButton
                icon={Icons.editFilled}
                onPress={handleEdit}
                requiresConnection
                color={GlobalStyles.colors.edit}
                containerStyle={styles.button}
              />
              {onRemovePlace && (
                <IconButton
                  icon={Icons.remove}
                  onPress={handleRemove}
                  requiresConnection
                  color={GlobalStyles.colors.danger}
                  containerStyle={styles.button}
                />
              )}
            </View>
          </View>

          {isOpened && (
            <View style={styles.additionalContainer}>
              <Text style={styles.description}>{place.description}</Text>
              <View style={styles.row}>
                {place.link && isImageLink(place.link) ? (
                  <View style={styles.halfRow}>
                    <IconButton
                      icon={Icons.image}
                      onPress={() => setShowImage(true)}
                      color={GlobalStyles.colors.inkMuted}
                    />
                  </View>
                ) : (
                  place.link && (
                    <View style={styles.halfRow}>
                      <Text style={styles.detail}>Link: </Text>
                      <Link
                        link={place.link}
                        color={GlobalStyles.colors.visited}
                      />
                    </View>
                  )
                )}
                {place.latitude && place.longitude && (
                  <View style={styles.halfRow}>
                    <Text style={styles.detail}>Map: </Text>
                    <IconButton
                      icon={Icons.location}
                      onPress={handleShowLocation}
                      color={GlobalStyles.colors.visited}
                      containerStyle={{
                        marginHorizontal: 0,
                        paddingHorizontal: 0,
                      }}
                    />
                  </View>
                )}
                {hasMedia && (
                  <IconButton
                    icon={Icons.images}
                    onPress={() => setShowMedia(true)}
                    color={GlobalStyles.colors.inkMuted}
                  />
                )}
              </View>
            </View>
          )}
        </Pressable>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 2,
    paddingHorizontal: 4,
    marginVertical: 5,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    borderRadius: GlobalStyles.radius.md,
  },
  name: {
    color: GlobalStyles.colors.ink,
    fontSize: 14,
    maxWidth: '60%',
    flexGrow: 3,
    paddingLeft: 6,
  },
  description: {
    color: GlobalStyles.colors.ink,
    fontSize: 12,
    fontStyle: 'italic',
    marginLeft: 4,
  },
  detail: {
    color: GlobalStyles.colors.ink,
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: '100%',
  },
  halfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '50%',
  },
  buttonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    maxWidth: '40%',
  },
  button: {
    marginHorizontal: 0,
    paddingHorizontal: 0,
    marginVertical: 0,
    paddingVertical: 0,
  },
  additionalContainer: {
    marginHorizontal: 8,
    paddingBottom: 2,
  },
});

export default PlacesListItem;
