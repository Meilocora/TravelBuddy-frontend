import { AxiosResponse } from 'axios';

import { Transportation, TransportationFormValues } from '../../models';
import api from './api';
import { handleBackendRequestError } from './common';

const REACT_APP_BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const prefix = `${REACT_APP_BACKEND_URL}/transportation`;

interface ManageTransportProps {
  transportation?: Transportation;
  transportationFormValues?: TransportationFormValues;
  backendJourneyId?: number;
  status: number;
  error?: string;
}

export const createTransportation = async (
  stageId: number,
  transportationFormValues: TransportationFormValues,
): Promise<ManageTransportProps> => {
  try {
    const response: AxiosResponse<ManageTransportProps> = await api.post(
      `${prefix}/create-transportation/${stageId}`,
      transportationFormValues,
    );

    return {
      transportation: response.data.transportation,
      backendJourneyId: response.data.backendJourneyId,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<ManageTransportProps>(
      error,
      'Could not create transportation! Backend request failed.',
    );
  }
};

export const updateTransportation = async (
  stageId: number,
  transportationId: number,
  transportationFormValues: TransportationFormValues,
): Promise<ManageTransportProps> => {
  try {
    const response: AxiosResponse<ManageTransportProps> = await api.post(
      `${prefix}/update-transportation/${stageId}/${transportationId}`,
      transportationFormValues,
    );

    return {
      transportation: response.data.transportation,
      backendJourneyId: response.data.backendJourneyId,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<ManageTransportProps>(
      error,
      'Could not update transportation! Backend request failed.',
    );
  }
};

export const deleteTransportation = async (
  transportationId: number,
): Promise<ManageTransportProps> => {
  try {
    const response: AxiosResponse<ManageTransportProps> = await api.delete(
      `${prefix}/delete-transportation/${transportationId}`,
    );

    return {
      status: response.status,
      backendJourneyId: response.data.backendJourneyId,
    };
  } catch (error) {
    return handleBackendRequestError<ManageTransportProps>(
      error,
      'Could not delete transportation! Backend request failed.',
    );
  }
};
