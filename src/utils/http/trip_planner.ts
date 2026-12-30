import axios from 'axios';

import { TripDraftError, TripPlan, TripPlanSummary } from '../../models';
import api from './api';
import { handleBackendRequestError } from './common';

const REACT_APP_BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const prefix = `${REACT_APP_BACKEND_URL}/trip-planner`;

/** The message the backend sent with a failed request, and what it cost. */
function errorDetails(error: unknown): { error?: string; costUsd?: number } {
  const data = axios.isAxiosError(error) ? error.response?.data : undefined;
  return {
    ...(typeof data?.error === 'string' && data.error !== ''
      ? { error: data.error }
      : {}),
    ...(typeof data?.costUsd === 'number' ? { costUsd: data.costUsd } : {}),
  };
}

export interface TripTurnProps {
  /** The plan with its turn running; poll it with fetchTripPlan. */
  plan?: TripPlan;
  status: number;
  error?: string;
}

async function sendTurn(
  url: string,
  message: string,
  model: string | undefined,
  journeyId?: number,
): Promise<TripTurnProps> {
  try {
    const response = await api.post(url, {
      message: message.trim(),
      ...(model ? { model } : {}),
      ...(journeyId !== undefined ? { journeyId } : {}),
    });
    return { plan: response.data.plan, status: response.status };
  } catch (error) {
    return {
      ...handleBackendRequestError<TripTurnProps>(
        error,
        'Could not reach the trip planner! Backend request failed.',
      ),
      ...errorDetails(error),
    };
  }
}

/**
 * Starts a chat with the trip planner. Answers at once: the planner works in
 * the background, and the plan's turn shows its progress. With `journeyId`
 * the planner changes that journey instead of planning a new one.
 */
export const startTripPlan = (
  message: string,
  model?: string,
  journeyId?: number,
): Promise<TripTurnProps> =>
  sendTurn(`${prefix}/plans`, message, model, journeyId);

/** Sends the next message of a saved chat; answers at once like the first. */
export const sendTripPlanMessage = (
  planId: number,
  message: string,
  model?: string,
): Promise<TripTurnProps> =>
  sendTurn(`${prefix}/plans/${planId}/messages`, message, model);

export interface FetchTripPlansProps {
  plans?: TripPlanSummary[];
  status: number;
  error?: string;
}

/** The user's chats with the planner, newest first. */
export const fetchTripPlans = async (): Promise<FetchTripPlansProps> => {
  try {
    const response = await api.get(`${prefix}/plans`);
    return { plans: response.data.plans, status: response.status };
  } catch (error) {
    return handleBackendRequestError<FetchTripPlansProps>(
      error,
      'Could not load your trip plans! Backend request failed.',
    );
  }
};

export interface FetchTripPlanProps {
  plan?: TripPlan;
  status: number;
  error?: string;
}

export const fetchTripPlan = async (
  planId: number,
): Promise<FetchTripPlanProps> => {
  try {
    const response = await api.get(`${prefix}/plans/${planId}`);
    return { plan: response.data.plan, status: response.status };
  } catch (error) {
    return handleBackendRequestError<FetchTripPlanProps>(
      error,
      'Could not load the trip plan! Backend request failed.',
    );
  }
};

export interface ImportTripPlanProps {
  journeyId?: number;
  /** Why the draft could not be imported. */
  errors?: TripDraftError[];
  status: number;
  error?: string;
}

/** Creates the journey from the plan's draft in one transaction. */
export const importTripPlan = async (
  planId: number,
): Promise<ImportTripPlanProps> => {
  try {
    const response = await api.post(`${prefix}/plans/${planId}/import`);
    return { journeyId: response.data.journeyId, status: response.status };
  } catch (error) {
    return {
      ...handleBackendRequestError<ImportTripPlanProps>(
        error,
        'Could not import the draft! Backend request failed.',
      ),
      ...errorDetails(error),
    };
  }
};

export interface ApplyTripPlanProps {
  journeyId?: number;
  /** Why the changes could not be applied. */
  errors?: TripDraftError[];
  status: number;
  error?: string;
}

/**
 * Writes the changes of an edit plan into its journey, in one transaction.
 * 409 if, among others, the journey was changed in the app since the
 * planner read it; the next message lets the planner read it again.
 */
export const applyTripPlan = async (
  planId: number,
): Promise<ApplyTripPlanProps> => {
  try {
    const response = await api.post(`${prefix}/plans/${planId}/apply`);
    return { journeyId: response.data.journeyId, status: response.status };
  } catch (error) {
    return {
      ...handleBackendRequestError<ApplyTripPlanProps>(
        error,
        'Could not apply the changes! Backend request failed.',
      ),
      ...errorDetails(error),
    };
  }
};

export const deleteTripPlan = async (
  planId: number,
): Promise<{ status: number; error?: string }> => {
  try {
    const response = await api.delete(`${prefix}/plans/${planId}`);
    return { status: response.status };
  } catch (error) {
    return handleBackendRequestError(
      error,
      'Could not delete the trip plan! Backend request failed.',
    );
  }
};
