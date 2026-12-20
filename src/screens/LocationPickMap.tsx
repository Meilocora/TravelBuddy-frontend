import 'react-native-get-random-values';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { RouteProp } from '@react-navigation/native';
import MapView, {
  LatLng,
  LongPressEvent,
  MapPressEvent,
  Marker,
  PoiClickEvent,
  Region,
} from 'react-native-maps';
import GooglePlacesTextInput from 'react-native-google-places-textinput';
import MapViewDirections, {
  MapViewDirectionsMode,
} from 'react-native-maps-directions';

import {
  ColorScheme,
  PlaceToVisit,
  StackParamList,
  Location,
  FormLimits,
  MapType,
  Icons,
  LocationType,
} from '../models';
import Modal from '../components/UI/Modal';
import { GlobalStyles, lightMapStyle } from '../constants/styles';
import Button from '../components/UI/Button';
import {
  formatPlaceToLocation,
  getMapLocationsFromJourney,
  getMapLocationsFromStage,
  getPlaceDetails,
  getRegionForLocations,
} from '../utils/location';
import { CustomCountryContext } from '../store/custom-country-context';
import MapsMarker from '../components/Maps/MapsMarker';
import HeaderTitle from '../components/UI/HeaderTitle';
import { StagesContext } from '../store/stages-context';
import { usePersistedState } from '../hooks/usePersistedState';
import MapSettings from '../components/Maps/MapSettings';
import RouteInfo, { RouteInfoType } from '../components/Maps/RouteInfo';
import OpenRouteInGoogleMapsButton from '../components/Maps/OpenRouteInGoogleMapsButton';
import IconButton from '../components/UI/IconButton';
import { CLOSE_DELTA, DELTA } from '../constants/maps';
import { addStageToPlace, removeStageFromPlace } from '../utils/http';
import { useAppData } from '../hooks/useAppData';

interface LocationPickMapProps {
  navigation: NativeStackNavigationProp<StackParamList, 'LocationPickMap'>;
  route: RouteProp<StackParamList, 'LocationPickMap'>;
}

const LocationPickMap: React.FC<LocationPickMapProps> = ({
  navigation,
  route,
}): ReactElement => {
  const customCountryCtx = useContext(CustomCountryContext);
  const stagesCtx = useContext(StagesContext);

  const mapRef = useRef<MapView>(null);

  const initialCoord =
    route.params?.initialLat && route.params?.initialLng
      ? {
          latitude: route.params.initialLat,
          longitude: route.params.initialLng,
        }
      : null;

  const [showSettings, setShowSettings] = useState(false);
  const [selectedCoord, setSelectedCoord] = useState<LatLng | null>(
    route.params.hasLocation ? initialCoord : null,
  );

  const noMapTouch = route.params.noMapTouch || false;
  const initialLocation = route.params && {
    lat: route.params.initialLat,
    lng: route.params.initialLng,
  };
  const GOOGLE_API_KEY =
    Constants.expoConfig?.extra?.googleApiKey ||
    process.env.REACT_APP_GOOGLE_API_KEY;

  const initialColorScheme = route.params.colorScheme || ColorScheme.primary;

  const customCountryIds = route.params.customCountryIds || undefined;
  const stageId = route.params.stageId;
  const assignToStage = !!stageId && !!route.params.assignPlacesToStage;

  // Assign mode: the places of the stage, kept here while the map is open.
  // The app-wide data is refreshed only when the map closes, so the stage
  // screen behind it does not re-render (and animate) while it is hidden.
  const [assignedPlaceIds, setAssignedPlaceIds] = useState<number[]>(() =>
    assignToStage
      ? (stagesCtx.findStage(stageId!)?.placesToVisit ?? []).map(
          (place) => place.id,
        )
      : [],
  );
  const [assignError, setAssignError] = useState<string | null>(null);
  const pendingPlaceIds = useRef(new Set<number>());
  const hasChangedAssignments = useRef(false);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const refreshAppData = useRef(fetchStageCountryPlaceAndMediaData);
  refreshAppData.current = fetchStageCountryPlaceAndMediaData;

  useEffect(() => {
    return () => {
      if (hasChangedAssignments.current) {
        refreshAppData.current();
      }
    };
  }, []);

  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [hasLocation, setHasLocation] = useState(route.params.hasLocation);
  const [region, setRegion] = useState<Region | undefined>(undefined);
  const [title, setTitle] = useState<string | undefined>(
    route.params.initialTitle,
  );
  const [showModal, setShowModal] = useState(false);
  const [routePoints, setRoutePoints] = useState<LatLng[] | undefined>();
  const [directionsMode, setDirectionsMode] =
    usePersistedState<MapViewDirectionsMode>('map_directions_mode', 'DRIVING');
  const [routeInfo, setRouteInfo] = useState<RouteInfoType | null>(null);
  const [mapType, setMapType] = usePersistedState<MapType>(
    'map_type',
    'standard',
  );

  let placesToVisit: undefined | PlaceToVisit[] = undefined;
  let journeysLocations: undefined | Location[];

  if (customCountryIds) {
    for (const id of customCountryIds) {
      const additionalPlaces = customCountryCtx.findCountriesPlaces(id);
      if (!additionalPlaces) continue;
      if (typeof placesToVisit === 'undefined') {
        placesToVisit = additionalPlaces;
      } else {
        placesToVisit = placesToVisit.concat(additionalPlaces);
      }
    }
  }

  if (stageId) {
    const journey = stagesCtx.findStagesJourney(stageId);
    if (journey) {
      const locations = getMapLocationsFromJourney(journey, true);
      // In assign mode the places get their own markers below; without this
      // filter, a second marker in the stage's color would cover them.
      journeysLocations = !assignToStage
        ? locations
        : locations?.filter(
            (location) => location.locationType !== LocationType.placeToVisit,
          );
    }
  }

  // Update the useEffect
  useEffect(() => {
    async function calculateAverageRegion() {
      // Only calculate average region on initial load
      if (!placesToVisit || placesToVisit.length === 0 || !isInitialLoad) {
        return;
      }

      stageLocations: if (stageId && !initialLocation.lat) {
        const stage = stagesCtx.findStage(stageId);
        if (!stage) {
          break stageLocations;
        }
        const regionLocs = getMapLocationsFromStage(stage, false);
        if (typeof regionLocs !== 'undefined' && regionLocs.length !== 0) {
          const stagesRegion = await getRegionForLocations(regionLocs);

          mapRef.current?.animateToRegion(stagesRegion, 250); // Move Camera
          setIsInitialLoad(false); // Mark initial load as complete
          return;
        } else {
          break stageLocations;
        }
      }

      if (initialLocation.lat) {
        const newRegion = {
          latitude: initialLocation.lat!,
          longitude: initialLocation.lng!,
          latitudeDelta: DELTA,
          longitudeDelta: DELTA,
        };
        mapRef.current?.animateToRegion(newRegion, 250); // Move Camera

        setIsInitialLoad(false); // Mark initial load as complete
        return;
      }

      const locationsToVisit = placesToVisit.map(formatPlaceToLocation);
      const newRegion = await getRegionForLocations(locationsToVisit);
      mapRef.current?.animateToRegion(newRegion, 250); // Move Camera
      setIsInitialLoad(false); // Mark initial load as complete
    }

    calculateAverageRegion();
  }, [placesToVisit, isInitialLoad]);

  function selectLocationHandler(e: MapPressEvent) {
    const lat = e.nativeEvent.coordinate.latitude;
    const lng = e.nativeEvent.coordinate.longitude;

    const nextRegion: Region = {
      latitude: lat,
      longitude: lng,
      latitudeDelta: DELTA,
      longitudeDelta: DELTA,
    };

    setSelectedCoord({ latitude: lat, longitude: lng }); // Marker-Source
    setRegion(nextRegion);
    mapRef.current?.animateToRegion(nextRegion, 250); // Move Camera
    setHasLocation(true);
    setIsInitialLoad(false);
    setShowModal(true);
  }

  function handlePoiClick(event: PoiClickEvent) {
    if (noMapTouch) return;
    const { coordinate, name } = event.nativeEvent;
    setRegion({
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
      latitudeDelta: 0.1,
      longitudeDelta: 0.04,
    });
    setTitle(name.substring(0, FormLimits.place));
    setHasLocation(true);
    setIsInitialLoad(false); // Prevent future auto-calculations
    setShowModal(true);
  }

  async function handleSearchResult(place: any) {
    if (place) {
      const latLng: LatLng = await getPlaceDetails(place);
      const nextRegion: Region = {
        latitude: latLng.latitude,
        longitude: latLng.longitude,
        latitudeDelta: CLOSE_DELTA,
        longitudeDelta: CLOSE_DELTA,
      };
      setSelectedCoord({
        latitude: latLng.latitude,
        longitude: latLng.longitude,
      }); // Marker-Source
      setRegion(nextRegion);
      mapRef.current?.animateToRegion(nextRegion, 250);
      setTitle(
        place.structuredFormat.mainText.text.substring(0, FormLimits.place),
      );
      setHasLocation(true);
      setIsInitialLoad(false); // Prevent future auto-calculations
      setShowModal(true);
    }
    return;
  }

  function handleSelectPlace() {
    route.params.onPickLocation({
      title: title,
      lat: selectedCoord!.latitude,
      lng: selectedCoord!.longitude,
    });
    navigation.goBack();
  }

  function handleResetPlace() {
    if (route.params.onResetLocation) {
      route.params.onResetLocation();
      navigation.goBack();
    }
  }

  async function togglePlaceInStage(placeId: number) {
    // Ignore taps while the request for this place is still running
    if (pendingPlaceIds.current.has(placeId)) return;
    pendingPlaceIds.current.add(placeId);

    const wasAssigned = assignedPlaceIds.includes(placeId);
    const toggle = (ids: number[]) =>
      ids.includes(placeId)
        ? ids.filter((id) => id !== placeId)
        : [...ids, placeId];

    setAssignError(null);
    setAssignedPlaceIds(toggle);
    const response = wasAssigned
      ? await removeStageFromPlace(placeId, stageId!)
      : await addStageToPlace(placeId, stageId!);
    pendingPlaceIds.current.delete(placeId);

    if (response.status >= 200 && response.status < 300) {
      hasChangedAssignments.current = true;
    } else {
      setAssignedPlaceIds(toggle); // undo
      setAssignError(response.error || 'Could not change the stage.');
    }
  }

  function handlePressMarker(location: Location) {
    if (assignToStage) {
      if (location.placeId !== undefined) {
        togglePlaceInStage(location.placeId);
      }
      return;
    }
    if (route.params.onPressMarker) {
      route.params.onPressMarker({
        title: location.data.name,
        lat: location.data.latitude,
        lng: location.data.longitude,
      });
      navigation.goBack();
    }
  }

  const mainColor = GlobalStyles.colors.bg;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => <HeaderTitle title={'Pick a Location'} />,
      headerRight: () => (
        <IconButton
          size={24}
          icon={showSettings ? Icons.settingsFilled : Icons.settingsOutline}
          onPress={() => setShowSettings((prevValue) => !prevValue)}
        />
      ),
      headerStyle: { backgroundColor: mainColor },
      headerTintColor: GlobalStyles.colors.ink,
    });
  }, []);

  function handleLongPress(e: LongPressEvent) {
    if (routePoints?.length === 25) return;
    const lat = e.nativeEvent.coordinate.latitude;
    const lng = e.nativeEvent.coordinate.longitude;
    const newPoint = { latitude: lat, longitude: lng };

    setRoutePoints((prevPoints) =>
      prevPoints ? [...prevPoints, newPoint] : [newPoint],
    );
  }

  function handleDeleteRoute() {
    setRoutePoints(undefined);
    setRouteInfo(null);
  }

  // TODO: Find out, why duplicate keys are being generated sometimes
  if (journeysLocations) {
    journeysLocations.forEach((element) => {
      if (element.data.name == 'Chiang Mai') {
        console.log('Name: ', element.data.name, '\nId: ', element.id, '\n');
      }
    });
  }

  return (
    <View style={styles.container}>
      {showSettings && (
        <MapSettings
          onClose={() => setShowSettings(false)}
          mode={directionsMode}
          setMode={(m: MapViewDirectionsMode) => setDirectionsMode(m)}
          setMapType={setMapType}
          mapType={mapType}
        />
      )}
      {showModal && (
        <Modal
          content='Do you want to add this place?'
          title='Add Place'
          confirmText='Confirm'
          onCancel={() => setShowModal(false)}
          onConfirm={handleSelectPlace}
          positiveConfirm
          containerStyle={styles.modal}
        />
      )}
      {route.params.onResetLocation && (
        <GooglePlacesTextInput
          apiKey={GOOGLE_API_KEY}
          onPlaceSelect={handleSearchResult}
          placeHolderText='Search for a location'
          minCharsToFetch={3}
          style={{
            container: styles.searchContainer,
            textInput: styles.searchInput,
          }}
        />
      )}
      <MapView
        ref={mapRef}
        initialRegion={region}
        onPress={noMapTouch ? undefined : selectLocationHandler}
        onLongPress={handleLongPress}
        onPoiClick={handlePoiClick}
        style={styles.map}
        showsUserLocation
        showsMyLocationButton
        mapType={mapType}
        userInterfaceStyle='light'
        customMapStyle={lightMapStyle}
      >
        {routePoints && routePoints.length > 1 && (
          <MapViewDirections
            apikey={GOOGLE_API_KEY}
            origin={routePoints[0]}
            destination={routePoints[routePoints.length - 1]}
            waypoints={
              routePoints.length > 1 ? routePoints.slice(0, -1) : undefined
            }
            strokeWidth={4}
            strokeColor='blue'
            precision='high'
            mode={directionsMode}
            onError={() => setRouteInfo({ display: true })}
            onReady={(result) => {
              setRouteInfo({
                distance: result.distance, // in kilometers
                duration: result.duration, // in minutes
                display: true,
              });
            }}
          />
        )}
        {routePoints &&
          routePoints.map((pt, index) => (
            <Marker
              key={`route-point-${index}`}
              coordinate={pt}
              draggable
              pinColor='blue'
              onDragEnd={(e) => {
                const { latitude, longitude } = e.nativeEvent.coordinate;
                setRoutePoints((prev) => {
                  if (!prev) return prev;
                  const updated = [...prev];
                  updated[index] = { latitude, longitude };
                  return updated;
                });
              }}
            />
          ))}
        {!stageId && (selectedCoord || initialCoord) && (
          <Marker
            title={title}
            coordinate={(selectedCoord || initialCoord)!}
            tracksViewChanges={false}
          />
        )}
        {placesToVisit &&
          placesToVisit.map((place) => {
            if (assignToStage) {
              const isAssigned = assignedPlaceIds.includes(place.id);
              return (
                <MapsMarker
                  location={{
                    ...formatPlaceToLocation(place),
                    color: isAssigned
                      ? GlobalStyles.colors.accent
                      : GlobalStyles.colors.inkMuted,
                  }}
                  key={place.id}
                  onPressMarker={handlePressMarker}
                />
              );
            }

            // Check if this place is part of the stage
            let isActive = false;
            if (stageId) {
              const stage = stagesCtx.findStage(stageId);
              if (stage && stage.placesToVisit) {
                isActive = stage.placesToVisit.some((p) => p.id === place.id);
              }
            }

            return (
              <MapsMarker
                location={formatPlaceToLocation(place)}
                key={`${place.id}_${isActive ? 'active' : 'inactive'}`}
                onPressMarker={handlePressMarker}
                active={isActive}
              />
            );
          })}
        {journeysLocations &&
          journeysLocations.map((loc) => (
            <MapsMarker
              location={loc}
              key={`${loc.data.name}_${loc.data.latitude}_${loc.data.longitude}_${loc.locationType}`}
              active={loc.done}
              onPressMarker={handlePressMarker}
            />
          ))}
      </MapView>
      {assignToStage && (
        <View style={styles.assignInfo} pointerEvents='none'>
          <View style={styles.legendRow}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: GlobalStyles.colors.accent },
              ]}
            />
            <Text style={styles.assignText}>
              In this stage ({assignedPlaceIds.length})
            </Text>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: GlobalStyles.colors.inkMuted },
              ]}
            />
            <Text style={styles.assignText}>Not in this stage</Text>
          </View>
          <Text style={styles.assignHint}>
            {assignError ?? 'Tap a place to add or remove it.'}
          </Text>
        </View>
      )}
      {routeInfo?.display && (
        <RouteInfo
          onClose={() => setRouteInfo(null)}
          onDeleteRoute={handleDeleteRoute}
          routeInfo={routeInfo}
          topDistance={70}
        />
      )}
      {routePoints && routePoints?.length > 1 && (
        <OpenRouteInGoogleMapsButton
          routePoints={routePoints}
          startPoint={routePoints[0]}
        />
      )}
      {route.params.onResetLocation && !routePoints && (
        <View style={styles.buttonContainer}>
          <Button colorScheme={initialColorScheme} onPress={handleResetPlace}>
            Reset Location
          </Button>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    position: 'absolute',
    top: 10,
    width: '70%',
    alignSelf: 'center',
    zIndex: 1,
  },
  searchInput: {
    height: 40,
    borderRadius: 5,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    paddingHorizontal: 10,
  },
  map: {
    flex: 1,
  },
  assignInfo: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    zIndex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: GlobalStyles.colors.surface,
    elevation: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  assignText: {
    marginRight: 12,
    fontSize: 13,
    color: GlobalStyles.colors.ink,
  },
  assignHint: {
    marginTop: 4,
    fontSize: 12,
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  modal: {
    marginTop: '25%',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    zIndex: 1,
  },
});

export default LocationPickMap;
