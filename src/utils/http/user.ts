import { AxiosResponse } from 'axios';

import api from './api';
import { LatLng } from 'react-native-maps';
import { AiModelCatalog, CurrencyInfo } from '../../models';
import { handleBackendRequestError } from './common';

export interface FetchUserDataProps {
  userId?: number;
  offset?: number;
  localCurrency?: CurrencyInfo;
  status: number;
  error?: string;
}

const REACT_APP_BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const prefix = `${REACT_APP_BACKEND_URL}/user`;

export const fetchUsersData = async (
  currentLocation: LatLng | undefined,
): Promise<FetchUserDataProps> => {
  try {
    const response: AxiosResponse<FetchUserDataProps> = await api.get(
      `${prefix}/get-user-data`,
      {
        params: currentLocation,
      },
    );

    return {
      userId: response.data.userId,
      offset: response.data.offset,
      localCurrency: response.data.localCurrency,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<FetchUserDataProps>(
      error,
      'Could not fetch data! Backend request failed.',
    );
  }
};

export interface FetchAiCostsProps {
  /** What all AI requests together have cost, in USD. */
  totalUsd?: number;
  /** How many AI requests were paid for. */
  requests?: number;
  status: number;
  error?: string;
}

export const fetchAiCosts = async (): Promise<FetchAiCostsProps> => {
  try {
    const response: AxiosResponse<FetchAiCostsProps> = await api.get(
      `${prefix}/ai-costs`,
    );

    return {
      totalUsd: response.data.totalUsd,
      requests: response.data.requests,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<FetchAiCostsProps>(
      error,
      'Could not fetch the AI costs! Backend request failed.',
    );
  }
};

export interface FetchAiModelsProps {
  catalog?: AiModelCatalog;
  status: number;
  error?: string;
}

/** The Claude models the user can choose, with rough costs per AI feature. */
export const fetchAiModels = async (): Promise<FetchAiModelsProps> => {
  try {
    const response: AxiosResponse<AiModelCatalog> = await api.get(
      `${prefix}/ai-models`,
    );

    return { catalog: response.data, status: response.status };
  } catch (error) {
    return handleBackendRequestError<FetchAiModelsProps>(
      error,
      'Could not fetch the AI models! Backend request failed.',
    );
  }
};
