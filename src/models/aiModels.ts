/** The AI features whose model the user can choose, as the backend names them. */
export type AiFeature =
  'place_suggestions' | 'journey_analysis' | 'trip_planner';

export interface AiModel {
  /** Claude model id, e.g. "claude-sonnet-5-5"; sent with AI requests. */
  id: string;
  name: string;
  /** Short comment on capability and price. */
  description: string;
}

export interface AiFeatureModels {
  /** The model the backend uses when the request names none. */
  default: string;
  /** Rough USD cost of one typical request, per model id. */
  estimatedCostUsd: Record<string, number>;
}

export interface AiModelCatalog {
  /** Most capable first. */
  models: AiModel[];
  features: Record<AiFeature, AiFeatureModels>;
}
