import axios, { AxiosResponse } from 'axios';

import { PlaceFormValues, PlaceSuggestion, PlaceToVisit } from '../../models';
import api from './api';
import { handleBackendRequestError } from './common';

export interface FetchPlacesProps {
  places?: PlaceToVisit[];
  countryId?: number;
  countryName?: string;
  status: number;
  error?: string;
}

const REACT_APP_BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const prefix = `${REACT_APP_BACKEND_URL}/place-to-visit`;

export const fetchPlaces = async (): Promise<FetchPlacesProps> => {
  try {
    const response: AxiosResponse<FetchPlacesProps> = await api.get(
      `${prefix}/get-places`,
    );

    return { places: response.data.places, status: response.status };
  } catch (error) {
    return handleBackendRequestError<FetchPlacesProps>(
      error,
      'Could not fetch places! Backend request failed.',
    );
  }
};

export const fetchavailablePlacesByCountry = async (
  stageId: number,
  countryName: string,
): Promise<FetchPlacesProps> => {
  try {
    const response: AxiosResponse<FetchPlacesProps> = await api.get(
      `${prefix}/get-available-places-by-country/${stageId}/${countryName}`,
    );

    return {
      places: response.data.places,
      countryId: response.data.countryId,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<FetchPlacesProps>(
      error,
      'Could not fetch places! Backend request failed.',
    );
  }
};

interface ManagePlaceProps {
  place?: PlaceToVisit;
  placeFormValues?: PlaceFormValues;
  status: number;
  error?: string;
}

export const createPlace = async (
  placeFormValues: PlaceFormValues,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.post(
      `${prefix}/create-place`,
      placeFormValues,
    );

    return { place: response.data.place, status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not create place! Backend request failed.',
    );
  }
};

export const updatePlace = async (
  placeFormValues: PlaceFormValues,
  placeId: number,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.post(
      `${prefix}/update-place/${placeId}`,
      placeFormValues,
    );

    return { place: response.data.place, status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not update place! Backend request failed.',
    );
  }
};

export const deletePlace = async (
  placeId: number,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.delete(
      `${prefix}/delete-place/${placeId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not delete place! Backend request failed.',
    );
  }
};

export const toggleFavoritePlace = async (
  placeId: number,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.post(
      `${prefix}/toggle-favorite-place/${placeId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not change favorite state of place! Backend request failed.',
    );
  }
};

export const toggleVisitedPlace = async (
  placeId: number,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.post(
      `${prefix}/toggle-visited-place/${placeId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not change visited state of place! Backend request failed.',
    );
  }
};

export const addStageToPlace = async (
  placeId: number,
  stageId: number,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.post(
      `${prefix}/add-stage-to-place/${placeId}/${stageId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not change add stage to place! Backend request failed.',
    );
  }
};

export const removeStageFromPlace = async (
  placeId: number,
  stageId: number,
): Promise<ManagePlaceProps> => {
  try {
    const response: AxiosResponse<ManagePlaceProps> = await api.post(
      `${prefix}/remove-stage-from-place/${placeId}/${stageId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManagePlaceProps>(
      error,
      'Could not remove stage from place! Backend request failed.',
    );
  }
};

export interface PlaceSuggestionsProps {
  suggestions?: PlaceSuggestion[];
  /** What the search cost in US dollars, also when it failed. */
  costUsd?: number;
  model?: string;
  status: number;
  error?: string;
}

/**
 * Asks the backend for AI suggestions of places in a country. Claude checks
 * each place in OpenStreetMap, so this takes up to a minute. Without a
 * model the backend uses its default.
 */
export const fetchPlaceSuggestions = async (
  countryId: number,
  wishes: string,
  model?: string,
): Promise<PlaceSuggestionsProps> => {
  try {
    const response: AxiosResponse<PlaceSuggestionsProps> = await api.post(
      `${prefix}/suggest-places/${countryId}`,
      { wishes: wishes.trim(), ...(model ? { model } : {}) },
    );

    return {
      suggestions: response.data.suggestions,
      costUsd: response.data.costUsd,
      model: response.data.model,
      status: response.status,
    };
  } catch (error) {
    const result = handleBackendRequestError<PlaceSuggestionsProps>(
      error,
      'Could not get suggestions! Backend request failed.',
    );
    // 502 and 503 carry a message worth showing, e.g. that the AI
    // service is not configured or found no new places.
    const data = axios.isAxiosError(error) ? error.response?.data : undefined;
    return {
      ...result,
      ...(typeof data?.error === 'string' && data.error !== ''
        ? { error: data.error }
        : {}),
      ...(typeof data?.costUsd === 'number' ? { costUsd: data.costUsd } : {}),
    };
  }
};
