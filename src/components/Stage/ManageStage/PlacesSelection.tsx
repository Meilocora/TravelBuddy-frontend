import React, { ReactElement, useContext, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, Text } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { Region } from 'react-native-maps';
import OutsidePressHandler from 'react-native-outside-press';

import InfoText from '../../UI/InfoText';
import { GlobalStyles } from '../../../constants/styles';
import Button from '../../UI/Button';
import {
  ButtonMode,
  ColorScheme,
  Icons,
  PlaceToVisit,
  StackParamList,
} from '../../../models';
import { FetchPlacesProps } from '../../../utils/http';
import IconButton from '../../UI/IconButton';
import { CustomCountryContext } from '../../../store/custom-country-context';
import {
  formatPlaceToLocation,
  getRegionForLocations,
} from '../../../utils/location';
import { Location } from '../../../models';

interface PlacesSelectionProps {
  onFetchRequest: (countryName: string) => Promise<FetchPlacesProps>;
  onAddHandler: (placeId: number) => void;
  onCloseModal: () => void;
  chosenPlaces: string[];
  countryName: string;
  stageId: number;
}

const PlacesSelection = ({
  onFetchRequest,
  onAddHandler,
  onCloseModal,
  chosenPlaces,
  countryName,
  stageId,
}: PlacesSelectionProps): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const [fetchedData, setFetchedData] = useState<PlaceToVisit[]>([]);
  const [customCountryId, setCustomCountryId] = useState<number | null>(null);
  const [averageRegion, setAverageRegion] = useState<Region>();

  const customCountryCtx = useContext(CustomCountryContext);
  const country = customCountryCtx.customCountries.find(
    (country) => country.name === countryName,
  );

  let placeLocations: Location[] = [];
  if (country?.placesToVisit) {
    for (const place of country.placesToVisit) {
      placeLocations.push(formatPlaceToLocation(place));
    }
  }

  useEffect(() => {
    async function getAverageRegion() {
      const response: Region = await getRegionForLocations(placeLocations);
      setAverageRegion(response);
    }
    getAverageRegion();
  }, [countryName]);

  // Fetch data
  useEffect(() => {
    async function fetchData() {
      const { places, countryId } = await onFetchRequest(countryName);

      setCustomCountryId(countryId!);

      if (places) {
        // const names = places.map((item) => item.name);
        const placesNotChosen = places.filter(
          (place) => !chosenPlaces.includes(place.name),
        );
        setFetchedData(placesNotChosen);
      }
    }

    fetchData();
  }, [chosenPlaces]);

  // Timer to close Selection after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      onCloseModal();
    }, 10000);

    return () => clearTimeout(timer); // Clear the timer if component unmounts or fetchedData changes
  }, [fetchedData, onCloseModal]);

  function handlePressListElement(place: PlaceToVisit) {
    onAddHandler(place.id);
  }

  // The selection is a native modal: close it before opening another
  // screen, so it does not stay open (and later close) behind that screen.
  function handlePressAdd() {
    onCloseModal();
    navigation.navigate('ManagePlaceToVisit', {
      placeId: null,
      countryId: customCountryId,
    });
  }

  function handlePressMapButton() {
    if (averageRegion) {
      onCloseModal();
      // The map adds and removes places of the stage itself
      navigation.navigate('LocationPickMap', {
        initialTitle: '',
        onPickLocation: () => {},
        assignPlacesToStage: true,
        noMapTouch: true,
        hasLocation: false,
        colorScheme: ColorScheme.complementary,
        customCountryIds: [country!.id],
        stageId: stageId,
      });
    }
  }

  let content: ReactElement | null = null;

  if (fetchedData.length > 0) {
    content = (
      <>
        <View style={styles.mapButtonContainer}>
          <IconButton
            icon={Icons.map}
            onPress={handlePressMapButton}
            color={GlobalStyles.colors.surfaceMuted}
            containerStyle={styles.mapButton}
          />
          <Text style={styles.mapText}>Pick on map!</Text>
        </View>
        <ScrollView style={styles.list}>
          {fetchedData.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => handlePressListElement(item)}
              style={({ pressed }) => [
                styles.listElementContainer,
                ,
                pressed && styles.pressed,
              ]}
              android_ripple={{ color: GlobalStyles.colors.inkMuted }}
            >
              <Text style={[styles.listElementText]} numberOfLines={1}>
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <Button
          colorScheme={ColorScheme.neutral}
          mode={ButtonMode.flat}
          onPress={onCloseModal}
          style={styles.button}
        >
          Dismiss
        </Button>
      </>
    );
  } else {
    content = (
      <>
        <View style={styles.mapButtonContainer}></View>
        <IconButton
          icon={Icons.map}
          onPress={handlePressMapButton}
          color={GlobalStyles.colors.surfaceMuted}
          containerStyle={styles.mapButton}
        />
        <InfoText content='No items found...' style={styles.info} />
        <View style={{ flexDirection: 'row' }}>
          <Button
            colorScheme={ColorScheme.neutral}
            mode={ButtonMode.flat}
            onPress={onCloseModal}
            style={styles.button}
          >
            Dismiss
          </Button>
          <Button
            colorScheme={ColorScheme.complementary}
            onPress={handlePressAdd}
            style={styles.button}
          >
            Add Place!
          </Button>
        </View>
      </>
    );
  }

  return (
    <View style={styles.outerContainer}>
      <OutsidePressHandler
        onOutsidePress={onCloseModal}
        style={{ width: '100%', height: '100%' }}
      >
        <Animated.View
          // No exiting animation: the modal unmounts together with this
          // view, and Reanimated crashed animating it without a parent.
          entering={FadeInUp}
          style={styles.outerContainer}
        >
          <Pressable onPress={onCloseModal} style={styles.pressable}>
            {content}
          </Pressable>
        </Animated.View>
      </OutsidePressHandler>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    width: '85%',
    height: '100%',
    top: 150,
    left: '7.5%',
    position: 'absolute',
  },
  innerContainer: {
    marginVertical: 'auto',
    marginHorizontal: 'auto',
  },
  mapButtonContainer: { marginVertical: 5 },
  mapButton: {
    backgroundColor: GlobalStyles.colors.ink,
    alignSelf: 'center',
  },
  mapText: {
    color: GlobalStyles.colors.inkMuted,
    fontStyle: 'italic',
    fontSize: 10,
    textAlign: 'center',
  },
  pressable: {
    paddingVertical: 5,
    backgroundColor: GlobalStyles.colors.primarySoft,
    borderWidth: 2,
    borderColor: GlobalStyles.colors.inkMuted,
    borderRadius: 10,
    zIndex: 2,
    elevation: 5,
  },
  list: {
    marginHorizontal: 10,
    paddingHorizontal: 4,
    height: 'auto',
    maxHeight: 300,
    maxWidth: 290,
  },
  info: {
    marginVertical: 4,
    marginTop: 4,
  },
  button: {
    marginVertical: 8,
    marginHorizontal: 'auto',
    alignSelf: 'center',
  },
  listElementContainer: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.ink,
    marginVertical: 5,
  },
  pressed: {
    opacity: 0.5,
  },
  listElementText: {
    fontSize: 20,
    color: GlobalStyles.colors.ink,
    flexWrap: 'wrap',
  },
});

export default PlacesSelection;
