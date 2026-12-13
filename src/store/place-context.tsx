import { createContext, useState } from 'react';

import { MapLocation, PlaceToVisit } from '../models';
import { fetchPlaces } from '../utils/http';
import { loadCachedDataIfOffline, saveToCache } from '../utils/offline/cache';
import { calculateDistance } from '../utils/location';
import { LatLng } from 'react-native-maps';

interface PlaceContextType {
  placesToVisit: PlaceToVisit[];
  fetchPlacesToVisit: () => Promise<void | string>;
  addPlace: (placeToVisit: PlaceToVisit) => void;
  toggleFavorite: (placeToVisitId: number) => void;
  toggleVisited: (placeToVisitId: number) => void;
  deletePlace: (placesToVisitId: number) => void;
  updatePlace: (placeToVisit: PlaceToVisit) => void;
  getPlacesByCountry: (countryId: number) => PlaceToVisit[];
  findNearestPlace: (currentLocation: LatLng) => PlaceToVisit | undefined;
  findPlaceByMapLocation: (location: MapLocation) => PlaceToVisit | undefined;
}

export const PlaceContext = createContext<PlaceContextType>({
  placesToVisit: [],
  fetchPlacesToVisit: async () => {},
  addPlace: () => {},
  toggleFavorite: () => {},
  toggleVisited: () => {},
  deletePlace: () => {},
  updatePlace: () => {},
  getPlacesByCountry: () => [],
  findNearestPlace: () => undefined,
  findPlaceByMapLocation: () => undefined,
});

export default function PlaceContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [placesToVisit, setPlacesToVisit] = useState<PlaceToVisit[]>([]);

  async function fetchPlacesToVisit(): Promise<void | string> {
    const response = await fetchPlaces();

    if (!response.error) {
      setPlacesToVisit(response.places || []);
      saveToCache('placesToVisit', response.places || []);
      return;
    }

    const cached = await loadCachedDataIfOffline<PlaceToVisit[]>(
      'placesToVisit',
      response.status,
    );
    if (cached) {
      setPlacesToVisit(cached);
      return;
    }
    return response.error;
  }

  function addPlace(place: PlaceToVisit) {
    setPlacesToVisit((prevPlaces) => [...prevPlaces, place]);
  }

  function toggleFavorite(placeId: number) {
    setPlacesToVisit((prevPlaces) =>
      prevPlaces.map((place) =>
        place.id === placeId ? { ...place, favorite: !place.favorite } : place,
      ),
    );
  }

  function toggleVisited(placeId: number) {
    setPlacesToVisit((prevPlaces) =>
      prevPlaces.map((place) =>
        place.id === placeId ? { ...place, visited: !place.visited } : place,
      ),
    );
  }

  function deletePlace(placesToVisitId: number) {
    setPlacesToVisit((prevPlaces) =>
      prevPlaces.filter((place) => place.id !== placesToVisitId),
    );
  }

  function updatePlace(updatedPlace: PlaceToVisit) {
    setPlacesToVisit((prevPlaces) =>
      prevPlaces.map((place) =>
        place.id === updatedPlace.id ? updatedPlace : place,
      ),
    );
  }

  function getPlacesByCountry(countryId: number) {
    const foundPlaces = placesToVisit.filter(
      (place) => place.countryId === countryId,
    );
    return foundPlaces;
  }

  function findNearestPlace(currentLocation: LatLng) {
    let nearestPlace: PlaceToVisit | undefined;
    let nearestDistance = Infinity;

    for (const place of placesToVisit) {
      const localDistance = calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        place.latitude,
        place.longitude,
      );

      if (localDistance < 500 && localDistance < nearestDistance) {
        nearestDistance = localDistance;
        nearestPlace = place;
      }
    }

    return nearestPlace;
  }

  function findPlaceByMapLocation(location: MapLocation) {
    for (const place of placesToVisit) {
      if (place.latitude === location.lat && place.longitude === location.lng) {
        return place;
      }
    }
  }

  const value = {
    placesToVisit,
    fetchPlacesToVisit,
    addPlace,
    toggleFavorite,
    toggleVisited,
    deletePlace,
    updatePlace,
    getPlacesByCountry,
    findNearestPlace,
    findPlaceByMapLocation,
  };

  return (
    <PlaceContext.Provider value={value}>{children}</PlaceContext.Provider>
  );
}
