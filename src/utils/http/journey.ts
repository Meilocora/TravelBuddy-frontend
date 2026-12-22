import axios, { AxiosResponse } from 'axios';

import { Journey, JourneyAnalysis, JourneyFormValues } from '../../models';
import api from './api';
import { handleBackendRequestError } from './common';

interface FetchJourneysProps {
  journeys?: Journey[];
  status: number;
  error?: string;
}

const REACT_APP_BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const prefix = `${REACT_APP_BACKEND_URL}/journey`;

export const fetchStagesDatas = async (): Promise<FetchJourneysProps> => {
  try {
    const response: AxiosResponse<FetchJourneysProps> = await api.get(
      `${prefix}/get-stages-data`,
    );

    return { journeys: response.data.journeys, status: response.status };
  } catch (error) {
    return handleBackendRequestError<FetchJourneysProps>(
      error,
      'Could not fetch data! Backend request failed.',
    );
  }
};

interface ManageJourneyProps {
  journey?: Journey;
  journeyFormValues?: JourneyFormValues;
  status: number;
  error?: string;
}

export const createJourney = async (
  journeyFormValues: JourneyFormValues,
): Promise<ManageJourneyProps> => {
  try {
    const response: AxiosResponse<ManageJourneyProps> = await api.post(
      `${prefix}/create-journey`,
      journeyFormValues,
    );

    return { journey: response.data.journey, status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManageJourneyProps>(
      error,
      'Could not create journey! Backend request failed.',
    );
  }
};

export const updateJourney = async (
  journeyFormValues: JourneyFormValues,
  journeyId: number,
): Promise<ManageJourneyProps> => {
  try {
    const response: AxiosResponse<ManageJourneyProps> = await api.post(
      `${prefix}/update-journey/${journeyId}`,
      journeyFormValues,
    );

    return { journey: response.data.journey, status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManageJourneyProps>(
      error,
      'Could not update journey! Backend request failed.',
    );
  }
};

export const deleteJourney = async (
  journeyId: number,
): Promise<ManageJourneyProps> => {
  try {
    const response: AxiosResponse<ManageJourneyProps> = await api.delete(
      `${prefix}/delete-journey/${journeyId}`,
    );

    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError<ManageJourneyProps>(
      error,
      'Could not delete journey! Backend request failed.',
    );
  }
};

interface AnalyzeJourneyProps {
  analysis?: JourneyAnalysis;
  /** What the analysis cost in US dollars, also when it failed. */
  costUsd?: number;
  model?: string;
  status: number;
  error?: string;
}

/**
 * AI review of the journey's route and schedule. Changes nothing. Without a
 * model the backend uses its default.
 */
export const analyzeJourney = async (
  journeyId: number,
  model?: string,
): Promise<AnalyzeJourneyProps> => {
  try {
    const response = await api.post(
      `${prefix}/analyze-journey/${journeyId}`,
      model ? { model } : {},
    );

    return {
      analysis: {
        summary: response.data.summary,
        findings: response.data.findings,
        costUsd: response.data.costUsd,
        id: response.data.id,
        createdAt: response.data.createdAt,
      },
      costUsd: response.data.costUsd,
      model: response.data.model,
      status: response.status,
    };
  } catch (error) {
    const result = handleBackendRequestError<AnalyzeJourneyProps>(
      error,
      'Could not analyse the journey! Backend request failed.',
    );
    // 400, 502 and 503 carry a message worth showing, e.g. that the
    // journey has no stages or the AI service is not configured.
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

interface FetchAnalysesProps {
  analyses?: JourneyAnalysis[];
  status: number;
  error?: string;
}

/** The saved AI reports of a journey, newest first. Costs nothing. */
export const fetchAnalyses = async (
  journeyId: number,
): Promise<FetchAnalysesProps> => {
  try {
    const response: AxiosResponse<FetchAnalysesProps> = await api.get(
      `${prefix}/get-analyses/${journeyId}`,
    );

    return { analyses: response.data.analyses, status: response.status };
  } catch (error) {
    return handleBackendRequestError<FetchAnalysesProps>(
      error,
      'Could not load the saved reports! Backend request failed.',
    );
  }
};
