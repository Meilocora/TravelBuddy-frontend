/** A trip draft as the planning agent saved it (backend: app/services/trip_draft.py). */
export interface TripDraftAccommodation {
  place: string;
  costs: number;
  booked: boolean;
  link: string;
  latitude: number | null;
  longitude: number | null;
  sources: string[];
}

export interface TripDraftTransportation {
  type: string;
  /** ISO date time, local time of the place. */
  start_time: string;
  arrival_time: string;
  place_of_departure: string;
  place_of_arrival: string;
  costs: number;
  link: string;
  sources: string[];
}

export interface TripDraftActivity {
  name: string;
  description: string;
  place: string;
  costs: number;
  booked: boolean;
  link: string;
  sources: string[];
}

export interface TripDraftPlace {
  name: string;
  description: string;
  link: string;
  sources: string[];
}

export interface TripDraftStage {
  title: string;
  country: string;
  duration_days: number;
  budget: number;
  accommodation: TripDraftAccommodation | null;
  transportations: TripDraftTransportation[];
  activities: TripDraftActivity[];
  places_to_visit: TripDraftPlace[];
}

export interface TripDraft {
  name: string;
  description: string;
  /** ISO date, e.g. "2027-04-01". */
  start_date: string;
  duration_days: number;
  budget: number;
  countries: string[];
  stages: TripDraftStage[];
}

/** One validation problem, e.g. location "stages[0].budget". */
export interface TripDraftError {
  location: string;
  messages: string[];
}

export type TripPlanStatus = 'planning' | 'imported';

/** What the planner did in a step of a turn. */
export type TripTurnStepKind =
  | 'context'
  | 'search'
  | 'read'
  | 'analyze'
  | 'geocode'
  | 'save_draft'
  | 'draft_checked';

export interface TripTurnStep {
  kind: TripTurnStepKind;
  /** The search query, the website, the place or the draft's name. */
  detail: string | null;
  /** For 'draft_checked': how many problems the check found. */
  problems?: number;
  at: string;
}

export type TripTurnStatus = 'running' | 'failed';

/**
 * The turn the planner works on in the background, or the last one that
 * failed. Gone (null) once the answer is in the chat.
 */
export interface TripTurn {
  status: TripTurnStatus;
  /** The traveller's message the turn answers. */
  message: string;
  model: string;
  startedAt: string;
  steps: TripTurnStep[];
  /** What the turn has cost so far, in USD. */
  costUsd: number;
  error: string | null;
}

export interface TripPlanSummary {
  id: number;
  title: string;
  status: TripPlanStatus;
  /** 'running' while the planner works, 'failed' after a failed turn. */
  turnStatus: TripTurnStatus | null;
  hasDraft: boolean;
  /** The journey created by the import. */
  journeyId: number | null;
  /** What the whole chat has cost so far, in USD. */
  costUsd: number;
  createdAt: string;
  updatedAt: string;
}

export interface TripChatEntry {
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface TripPlan extends TripPlanSummary {
  chat: TripChatEntry[];
  draft: TripDraft | null;
  draftErrors: TripDraftError[] | null;
  turn: TripTurn | null;
}
