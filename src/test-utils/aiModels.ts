import type { AiModelCatalog } from '../models';

/** What GET /user/ai-models returns, shortened to three models. */
export const AI_MODEL_CATALOG: AiModelCatalog = {
  models: [
    {
      id: 'claude-opus-5-5',
      name: 'Claude Opus 5.5',
      description: 'Very capable and thorough.',
    },
    {
      id: 'claude-sonnet-5-5',
      name: 'Claude Sonnet 5.5',
      description: 'Strong and quick.',
    },
    {
      id: 'claude-haiku-5-5',
      name: 'Claude Haiku 5.5',
      description: 'Fastest and cheapest.',
    },
  ],
  features: {
    place_suggestions: {
      default: 'claude-haiku-5-5',
      estimatedCostUsd: {
        'claude-opus-5-5': 0.32,
        'claude-sonnet-5-5': 0.16,
        'claude-haiku-5-5': 0.008,
      },
      estimateBasedOnRequests: 42,
    },
    journey_analysis: {
      default: 'claude-sonnet-5-5',
      estimatedCostUsd: {
        'claude-opus-5-5': 0.16,
        'claude-sonnet-5-5': 0.08,
        'claude-haiku-5-5': 0.004,
      },
      estimateBasedOnRequests: 0,
    },
    trip_planner: {
      default: 'claude-sonnet-5-5',
      estimatedCostUsd: {
        'claude-opus-5-5': 1.18,
        'claude-sonnet-5-5': 0.63,
        'claude-haiku-5-5': 0.11,
      },
    },
  },
};
