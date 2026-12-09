import { AxiosResponse } from 'axios';

import {
  Stage,
  StageFormValues,
  StagesPositionDict,
} from '../../models';
import api from './api';
import { handleBackendRequestError } from './common';

const REACT_APP_BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const prefix = `${REACT_APP_BACKEND_URL}/stage`;

interface ManageStageProps {
  stage?: Stage;
  stageFormValues?: StageFormValues;
  status: number;
  error?: string;
}

export const createStage = async (
  journeyId: number,
  stageFormValues: StageFormValues,
): Promise<ManageStageProps> => {
  try {
    const response: AxiosResponse<ManageStageProps> = await api.post(
      `${prefix}/create-stage/${journeyId}`,
      stageFormValues,
    );

    return {
      stage: response.data.stage,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<ManageStageProps>(
      error,
      'Could not create stage! Backend request failed.',
    );
  }
};

export const updateStage = async (
  journeyId: number,
  stageFormValues: StageFormValues,
  stageId: number,
): Promise<ManageStageProps> => {
  try {
    const response: AxiosResponse<ManageStageProps> = await api.post(
      `${prefix}/update-stage/${journeyId}/${stageId}`,
      stageFormValues,
    );

    return {
      stage: response.data.stage,
      status: response.status,
    };
  } catch (error) {
    return handleBackendRequestError<ManageStageProps>(
      error,
      'Could not update stage! Backend request failed.',
    );
  }
};

export const deleteStage = async (
  stageId: number,
): Promise<ManageStageProps> => {
  try {
    const response: AxiosResponse<ManageStageProps> = await api.delete(
      `${prefix}/delete-stage/${stageId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManageStageProps>(
      error,
      'Could not delete stage! Backend request failed.',
    );
  }
};

export const swapStages = async (
  stagesPositionList: StagesPositionDict[],
): Promise<ManageStageProps> => {
  try {
    const response: AxiosResponse<ManageStageProps> = await api.post(
      `${prefix}/swap-stages`,
      { stagesPositionList },
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManageStageProps>(
      error,
      'Could not swap stages! Backend request failed.',
    );
  }
};
