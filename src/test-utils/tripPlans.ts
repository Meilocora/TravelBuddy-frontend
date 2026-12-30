import type { TripDraft, TripPlan, TripTurn } from '../models';

export const TRIP_DRAFT: TripDraft = {
  name: 'Portugal Coast',
  description: 'Two weeks along the coast by train.',
  start_date: '2027-05-01',
  duration_days: 14,
  budget: 2500,
  countries: ['Portugal'],
  stages: [
    {
      title: 'Lisbon',
      country: 'Portugal',
      duration_days: 5,
      budget: 900,
      accommodation: {
        place: 'Hotel Alfama',
        costs: 500,
        booked: false,
        link: '',
        latitude: 38.71,
        longitude: -9.13,
        sources: ['https://www.example.com/hotel'],
      },
      transportations: [
        {
          type: 'Train',
          start_time: '2027-05-05T09:30:00',
          arrival_time: '2027-05-05T12:30:00',
          place_of_departure: 'Lisbon',
          place_of_arrival: 'Porto',
          costs: 35,
          link: '',
          sources: [],
        },
      ],
      activities: [],
      places_to_visit: [
        { name: 'Belém Tower', description: '', link: '', sources: [] },
      ],
    },
  ],
};

export function tripPlan(overrides: Partial<TripPlan> = {}): TripPlan {
  return {
    id: 4,
    title: 'Portugal Coast',
    status: 'planning',
    kind: 'new',
    turnStatus: null,
    hasDraft: true,
    journeyId: null,
    costUsd: 0.42,
    createdAt: '2026-12-22T10:00:00Z',
    updatedAt: '2026-12-22T10:05:00Z',
    chat: [
      {
        role: 'user',
        text: 'Two weeks in Portugal in May',
        createdAt: '2026-12-22T10:00:00Z',
      },
      {
        role: 'assistant',
        text: 'Here is a **draft** for you.',
        createdAt: '2026-12-22T10:05:00Z',
      },
    ],
    draft: TRIP_DRAFT,
    draftErrors: [],
    turn: null,
    changes: [],
    ...overrides,
  };
}

/** A turn the planner is working on; override e.g. status, steps or error. */
export function tripTurn(overrides: Partial<TripTurn> = {}): TripTurn {
  return {
    status: 'running',
    message: 'Cheaper hotels please',
    model: 'claude-sonnet-5-5',
    startedAt: new Date().toISOString(),
    steps: [],
    costUsd: 0,
    error: null,
    ...overrides,
  };
}
