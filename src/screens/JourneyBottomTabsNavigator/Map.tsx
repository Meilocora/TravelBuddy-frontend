import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, {
  ReactElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { View, StyleSheet, Text, Pressable } from 'react-native';
import {
  NavigationProp,
  RouteProp,
  useNavigation,
} from '@react-navigation/native';
import Constants from 'expo-constants';
import MapView, {
  LatLng,
  LongPressEvent,
  Marker,
  PROVIDER_GOOGLE,
  Region,
} from 'react-native-maps';
import MapViewDirections, {
  MapViewDirectionsMode,
} from 'react-native-maps-directions';
import ClusteredMapView from 'react-native-map-clustering';

import {
  Icons,
  JourneyBottomTabsParamsList,
  Location,
  MapType,
  MediumLocation,
  StackParamList,
} from '../../models';
import MapsMarker from '../../components/Maps/MapsMarker';
import MapScopeSelector, {
  StageData,
} from '../../components/Maps/MapScopeSelector';
import {
  addColor,
  findDuplicateLocationMarkerKeys,
  formatMediumToLocation,
  getMapLocationsFromJourney,
  getFocusLocations,
  getMapLocationsFromStage,
  getRegionForLocations,
  getRemainingCountriesPlacesLocations,
  getUniqueLocationMarkerEntries,
} from '../../utils/location';
import MapLocationList from '../../components/Maps/MapLocationList/MapLocationList';
import { StagesContext } from '../../store/stages-context';
import MapLocationElement from '../../components/Maps/MapLocationElement/MapLocationElement';
import RoutePlanner from '../../components/Maps/RoutePlanner/RoutePlanner';
import { UserContext } from '../../store/user-context';
import IconButton from '../../components/UI/IconButton';
import MapSettings from '../../components/Maps/MapSettings';
import { CustomCountryContext } from '../../store/custom-country-context';
import { GlobalStyles, lightMapStyle } from '../../constants/styles';
import { usePersistedState } from '../../hooks/usePersistedState';
import RouteInfo, { RouteInfoType } from '../../components/Maps/RouteInfo';
import OpenRouteInGoogleMapsButton from '../../components/Maps/OpenRouteInGoogleMapsButton';
import {
  CLOSE_DELTA,
  DELTA,
  EDGE_PADDING,
  EXTENT,
  MAXZOOM,
  RADIUS,
} from '../../constants/maps';
import { MediumContext } from '../../store/medium-context';
import { Medium } from '../../models/media';
import MediaModal from '../../components/UI/MediaModal';
import MediumMarker from '../../components/Maps/MediumMarker';

interface MapProps {
  navigation: NativeStackNavigationProp<JourneyBottomTabsParamsList, 'Map'>;
  route: RouteProp<JourneyBottomTabsParamsList, 'Map'>;
}

const Map: React.FC<MapProps> = ({ navigation, route }): ReactElement => {
  const mediumCtx = useContext(MediumContext);
  const userCtx = useContext(UserContext);
  const stagesCtx = useContext(StagesContext);
  const customCountryCtx = useContext(CustomCountryContext);

  const mapRef = useRef<MapView>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [showPastLocations, setShowPastLocations] = usePersistedState(
    'map_show_past_locations',
    false,
  );
  const [showAllPlaces, setShowAllPlaces] = usePersistedState(
    'map_show_all_places',
    false,
  );
  const [showMedia, setShowMedia] = useState(false);
  const [directionsMode, setDirectionsMode] =
    usePersistedState<MapViewDirectionsMode>('map_directions_mode', 'DRIVING');

  const [mapType, setMapType] = usePersistedState<MapType>(
    'map_type',
    'standard',
  );
  const [region, setRegion] = useState<Region | null>(null);
  const [routeInfo, setRouteInfo] = useState<RouteInfoType | null>(null);
  const [pressedLocation, setPressedLocation] = useState<
    Location | undefined
  >();

  const [routePoints, setRoutePoints] = useState<LatLng[] | undefined>();
  const [showMediaModal, setShowMediaModal] = useState<Medium | undefined>();

  const [showContent, setShowContent] = useState([
    { button: true, list: false },
    { button: true, list: false },
  ]);

  const GOOGLE_API_KEY =
    Constants.expoConfig?.extra?.googleApiKey ||
    process.env.REACT_APP_GOOGLE_API_KEY;

  const journeyId = stagesCtx.selectedJourneyId!;
  const journey = stagesCtx.findJourney(journeyId);

  const stagesNavigation = useNavigation<NavigationProp<StackParamList>>();

  const stage = route.params?.stage;

  // get all media that are connected to the shown stage(s)
  const stageIds: number[] = stage
    ? [stage.id]
    : (journey?.stages ?? []).map((journeyStage) => journeyStage.id);

  let mediaLocations: MediumLocation[] = [];
  if (showMedia) {
    for (const m of mediumCtx.media) {
      if (m.stageId && stageIds.includes(m.stageId)) {
        const mLoc = formatMediumToLocation(m);
        mLoc && mediaLocations.push(mLoc);
      }
    }
  }

  // 1) Derive mapScope from RouteParams
  const mapScope = useMemo(() => {
    if (route.params?.stage) {
      const st = route.params.stage;
      return { stageType: 'Stage' as const, id: st.id, name: st.title };
    }
    return {
      stageType: 'Journey' as const,
      id: journeyId,
      name: journey!.name,
    };
  }, [route.params?.stage?.id, journeyId, journey?.name]);

  // 2) Change mapScope via RouteParams
  const handleChangeMapScope = useCallback(
    (next: StageData) => {
      // UI-/Routing-Zustände zurücksetzen
      setPressedLocation(undefined);
      setRoutePoints(undefined);
      setRouteInfo(null);

      if (next.stageType === 'Stage') {
        const st = stagesCtx.findStage(next.id)!;
        navigation.setParams({ stage: st });
      } else {
        navigation.setParams({ stage: undefined });
      }
    },
    [navigation, stagesCtx],
  );

  // 3) get Locations, that belong to the journey or the stage depending on RouteParam
  const baseLocations = useMemo(() => {
    if (route.params?.stage) {
      return getMapLocationsFromStage(route.params.stage, showPastLocations);
    }
    return getMapLocationsFromJourney(journey!, showPastLocations);
  }, [
    route.params?.stage?.id,
    journey, // falls sich Journey-Daten ändern
    showPastLocations,
  ]);

  // 3b) All locations including past ones: when every location is in the
  // past and hidden, the map still frames the journey instead of staying blank.
  const allLocations = useMemo(() => {
    if (route.params?.stage) {
      return getMapLocationsFromStage(route.params.stage, true);
    }
    return getMapLocationsFromJourney(journey!, true);
  }, [route.params?.stage?.id, journey]);

  const onlyPastLocationsHidden =
    !showPastLocations &&
    (baseLocations?.length ?? 0) === 0 &&
    (allLocations?.length ?? 0) > 0;

  // 4) get IDs of all involved countries
  const countryIds = useMemo(() => {
    if (route.params?.stage) {
      const countryId = route.params.stage.country?.id;
      return countryId ? [countryId] : [];
    }
    return journey?.countries ? journey.countries.map((c) => c.id) : [];
  }, [route.params?.stage?.id, journey]);

  // 5) get all Locations, that are linked to the countries
  const countryLocations = useMemo(() => {
    return getRemainingCountriesPlacesLocations(
      countryIds,
      baseLocations,
      customCountryCtx.findCountriesPlaces,
      showAllPlaces,
    );
  }, [
    countryIds,
    baseLocations,
    customCountryCtx.findCountriesPlaces,
    showAllPlaces,
  ]);

  // 6) give baseLocations a color and concat with countries locations
  const shownLocations = useMemo(() => {
    return addColor(baseLocations || [], mapScope.stageType).concat(
      countryLocations,
    );
  }, [baseLocations, countryLocations, mapScope.stageType]);

  const markerEntries = useMemo(
    () => getUniqueLocationMarkerEntries(shownLocations),
    [shownLocations],
  );

  useEffect(() => {
    if (!__DEV__) {
      return;
    }

    const duplicates = findDuplicateLocationMarkerKeys(shownLocations);

    if (duplicates.length > 0) {
      console.warn('[Journey Map] Duplicate marker base keys detected', {
        duplicates,
      });
    }
  }, [shownLocations]);

  // 7) Locations the map frames: the shown ones, else the hidden past ones,
  // else the country's places
  const focusLocations = useMemo(
    () => getFocusLocations(baseLocations, allLocations, shownLocations),
    [baseLocations, allLocations, shownLocations],
  );

  // 8) Calculate initial region
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (focusLocations.length === 0) return;
      const next = await getRegionForLocations(focusLocations);
      if (!cancelled) setRegion(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [focusLocations]);

  function handleGoBack() {
    stagesNavigation.navigate('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: {
        journeyId: journeyId,
      },
    });
  }

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: ({}) => (
        <IconButton size={24} icon={Icons.arrowBack} onPress={handleGoBack} />
      ),
      headerRight: ({}) => (
        <IconButton
          size={24}
          icon={showSettings ? Icons.settingsFilled : Icons.settingsOutline}
          onPress={() => setShowSettings((prevValue) => !prevValue)}
        />
      ),
    });
  }, [navigation, stage, showSettings]);

  function handlePressListElement(location: Location) {
    setPressedLocation(location);
  }

  const handleChangeDirectionsMode = useCallback(
    (m: MapViewDirectionsMode) => setDirectionsMode(m),
    [],
  );

  function handleHideButtons(identifier: 'locationList' | 'routePlanner') {
    if (identifier === 'locationList') {
      if (showContent[0].button === false) {
        setShowContent([
          { button: true, list: false },
          { button: true, list: false },
        ]);
      } else {
        setShowContent([
          { button: false, list: true },
          { button: false, list: false },
        ]);
        setRoutePoints(undefined);
        setRouteInfo(null);
      }
    } else if (identifier === 'routePlanner') {
      if (showContent[1].button === false) {
        setShowContent([
          { button: true, list: false },
          { button: true, list: false },
        ]);
      } else {
        setShowContent([
          { button: false, list: false },
          { button: false, list: true },
        ]);
        setRouteInfo(null);
      }
    }
  }

  const fitToItems = useCallback((pts: LatLng[]) => {
    if (!mapRef.current || pts.length === 0) return;

    if (pts.length === 1) {
      const c = pts[0];
      const tight: Region = {
        latitude: c.latitude,
        longitude: c.longitude,
        latitudeDelta: DELTA,
        longitudeDelta: DELTA,
      };
      mapRef.current.animateToRegion(tight, 250);
    } else {
      // Bounding-Box über alle Punkte
      (mapRef.current as any).fitToCoordinates(pts, {
        edgePadding: EDGE_PADDING,
        animated: true,
      });
    }
  }, []);

  const coords: LatLng[] = useMemo(
    () =>
      focusLocations.map((l) => ({
        latitude: l.data.latitude,
        longitude: l.data.longitude,
      })),
    [focusLocations],
  );

  useEffect(() => {
    // nichts zu tun, wenn weder coords noch routePoints da sind
    if (coords.length === 0 && !routePoints) return;

    let allCoords = [];

    if (routePoints && routePoints.length >= 2) {
      // Case 1: min. 2 routePoints -> only focus on them
      allCoords = [...routePoints];
    } else {
      // Case 2: less than 2 routePoints -> adjust screen to all locations
      allCoords = [...coords];
    }

    if (allCoords.length === 0) return;

    fitToItems(allCoords);
  }, [coords, routePoints, fitToItems]);

  const renderCluster = useCallback((cluster: any) => {
    const { id, geometry, onPress, properties } = cluster;
    const count = properties.point_count;
    const c = {
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    };

    return (
      <Marker
        key={`cluster-${id}`}
        coordinate={c}
        onPress={onPress}
        style={{ zIndex: 50 }}
        tracksViewChanges={false}
      >
        <View style={styles.cluster}>
          <Text style={styles.clusterText}>{count}</Text>
        </View>
      </Marker>
    );
  }, []);

  const handlePressMarker = useCallback((location: Location) => {
    setPressedLocation(location);

    // Map auf den Marker zentrieren
    if (mapRef.current) {
      const { latitude, longitude } = location.data;
      const region: Region = {
        latitude,
        longitude,
        latitudeDelta: CLOSE_DELTA,
        longitudeDelta: CLOSE_DELTA,
      };
      mapRef.current.animateToRegion(region, 250);
    }
  }, []);

  function handleCloseMapLocationElement() {
    setPressedLocation(undefined);
    fitToItems(coords);
  }

  function handlePressMediumMarker(location: MediumLocation) {
    const localMedium = mediumCtx.findMedium(location.id);
    setShowMediaModal(localMedium);
  }

  function handleLongPress(e: LongPressEvent) {
    if (routePoints?.length === 25) return;
    const lat = e.nativeEvent.coordinate.latitude;
    const lng = e.nativeEvent.coordinate.longitude;
    const newPoint = { latitude: lat, longitude: lng };

    setRoutePoints((prevPoints) =>
      prevPoints ? [...prevPoints, newPoint] : [newPoint],
    );
  }

  function handleAddRoutePoint(coord: LatLng) {
    if (routePoints?.length === 25) return;
    setRoutePoints((prevPoints) =>
      prevPoints ? [...prevPoints, coord] : [coord],
    );
  }

  function handleDeleteRoute() {
    setRoutePoints(undefined);
    setRouteInfo(null);
  }

  return (
    <View style={styles.root}>
      <MediaModal
        medium={showMediaModal}
        onClose={() => setShowMediaModal(undefined)}
        visible={typeof showMediaModal !== 'undefined'}
        onCalcRoute={(localCoords: LatLng) => setRoutePoints([localCoords])}
      />
      {showSettings && (
        <MapSettings
          onClose={() => setShowSettings(false)}
          toggleShowPastLocations={() =>
            setShowPastLocations((prevValue) => !prevValue)
          }
          showPastLocations={showPastLocations}
          toggleShowAllPlaces={() =>
            setShowAllPlaces((prevValue) => !prevValue)
          }
          showAllPlaces={showAllPlaces}
          mode={directionsMode}
          setMode={handleChangeDirectionsMode}
          setMapType={setMapType}
          mapType={mapType}
          toggleShowMedia={() => setShowMedia((prevValue) => !prevValue)}
          showMedia={showMedia}
        />
      )}
      <MapScopeSelector
        onChangeMapScope={handleChangeMapScope}
        journey={journey!}
        value={mapScope}
        mapType={mapType}
      />
      <MapLocationList
        locations={shownLocations || []}
        mapScope={mapScope.name}
        mode={directionsMode}
        onPress={handlePressListElement}
        toggleButtonVisibility={() => handleHideButtons('locationList')}
        showContent={showContent[0]}
        mapType={mapType}
      />
      <RoutePlanner
        locations={shownLocations || []}
        mapScope={mapScope}
        mode={directionsMode}
        toggleButtonVisibility={() => handleHideButtons('routePlanner')}
        showContent={showContent[1]}
        setRoutePoints={setRoutePoints}
        mapType={mapType}
      />
      {region && (
        <ClusteredMapView
          ref={mapRef}
          initialRegion={
            region || {
              latitude: userCtx.currentLocation?.latitude || 0,
              longitude: userCtx.currentLocation?.longitude || 0,
              latitudeDelta: DELTA,
              longitudeDelta: DELTA,
            }
          }
          onLongPress={handleLongPress}
          provider={PROVIDER_GOOGLE}
          style={{ flex: 1 }}
          mapType={mapType}
          userInterfaceStyle="light"
          customMapStyle={lightMapStyle}
          // Clustering-Feintuning: je nach Dichte kannst du radius/extents anpassen
          radius={RADIUS}
          extent={EXTENT}
          maxZoom={MAXZOOM}
          spiralEnabled
          renderCluster={renderCluster}
          clusteringEnabled={!routePoints || routePoints.length === 0}
        >
          {routePoints && routePoints.length > 1 && (
            <MapViewDirections
              apikey={GOOGLE_API_KEY}
              origin={routePoints[0]}
              destination={routePoints[routePoints.length - 1]}
              waypoints={
                routePoints.length > 2 ? routePoints.slice(1, -1) : undefined
              }
              strokeWidth={4}
              strokeColor="blue"
              precision="high"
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
                tracksViewChanges={false}
                pinColor="blue"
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
          {markerEntries.map(({ location, key }) => {
            const isActive = pressedLocation && location === pressedLocation;
            return (
              <MapsMarker
                key={key}
                location={location}
                active={isActive}
                onPressMarker={handlePressMarker}
              />
            );
          })}
          {mediaLocations &&
            mediaLocations.map((loc) => {
              return (
                <MediumMarker
                  mediumLocation={loc}
                  key={loc.url}
                  onPressMarker={handlePressMediumMarker}
                  coordinate={{
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                  }}
                />
              );
            })}
        </ClusteredMapView>
      )}
      {focusLocations.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            No locations with coordinates yet. Add an accommodation, activity or
            place with a location to see it on the map.
          </Text>
        </View>
      )}
      {onlyPastLocationsHidden && (
        <Pressable
          style={styles.pastHint}
          onPress={() => setShowPastLocations(true)}
        >
          <Text style={styles.pastHintText}>
            All locations are in the past. Tap to show them.
          </Text>
        </Pressable>
      )}
      {routeInfo?.display && (
        <RouteInfo
          onClose={() => setRouteInfo(null)}
          onDeleteRoute={handleDeleteRoute}
          routeInfo={routeInfo}
          topDistance={55}
        />
      )}
      {routePoints && routePoints?.length > 1 && (
        <OpenRouteInGoogleMapsButton
          routePoints={routePoints}
          startPoint={routePoints[0]}
        />
      )}
      {pressedLocation && (
        <MapLocationElement
          location={pressedLocation}
          unsetPressedLocation={() => setPressedLocation(undefined)}
          onClose={handleCloseMapLocationElement}
          addRoutePoint={handleAddRoutePoint}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  buttonContainer: {
    position: 'absolute',
    top: '90%',
    left: '80%',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyStateText: {
    color: GlobalStyles.colors.grayDark,
    fontSize: 16,
    textAlign: 'center',
  },
  pastHint: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    zIndex: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: GlobalStyles.colors.grayDark,
  },
  pastHintText: {
    color: GlobalStyles.colors.graySoft,
    fontSize: 14,
    textAlign: 'center',
  },
  cluster: {
    backgroundColor: GlobalStyles.colors.grayDark,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: GlobalStyles.colors.graySoft,
    minWidth: 44,
    height: 44,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clusterText: {
    color: GlobalStyles.colors.graySoft,
    fontWeight: '700',
    fontSize: 24,
  },
});

export default Map;
