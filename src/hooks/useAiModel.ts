import { useEffect, useState } from 'react';

import { AiFeature, AiModelCatalog } from '../models';
import { fetchAiModels } from '../utils/http/user';
import { usePersistedState } from './usePersistedState';

// Loaded once per app start and shared by all AI screens
let catalogRequest: Promise<AiModelCatalog | undefined> | null = null;

function loadCatalog(): Promise<AiModelCatalog | undefined> {
  if (!catalogRequest) {
    catalogRequest = fetchAiModels().then((response) => {
      if (!response.catalog) {
        // Try again next time, e.g. after the app was offline
        catalogRequest = null;
      }
      return response.catalog;
    });
  }
  return catalogRequest;
}

/** Forgets the loaded catalog; for tests. */
export function resetAiModelCatalog() {
  catalogRequest = null;
}

export interface AiModelChoice {
  /** The models offered; undefined while loading or if loading failed. */
  catalog?: AiModelCatalog;
  /**
   * The model to send with the request; undefined means the backend's
   * default (also while the catalog is not loaded).
   */
  model?: string;
  /** The model that will answer: the chosen one or the backend's default. */
  effectiveModel?: string;
  setModel: (model: string) => void;
}

/**
 * The Claude model the user chose for one AI feature. The choice is kept on
 * the device per feature; a model the backend no longer offers falls back
 * to its default.
 */
export function useAiModel(feature: AiFeature): AiModelChoice {
  const [catalog, setCatalog] = useState<AiModelCatalog | undefined>();
  const [stored, setStored] = usePersistedState<string | null>(
    `aiModel.${feature}`,
    null,
  );

  useEffect(() => {
    let active = true;
    loadCatalog().then((result) => {
      if (active) setCatalog(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const offered = catalog?.models.some((item) => item.id === stored) ?? false;
  const model = offered && stored ? stored : undefined;
  const effectiveModel = model ?? catalog?.features[feature]?.default;

  return { catalog, model, effectiveModel, setModel: setStored };
}

/** Name of the model that will answer, e.g. "Claude Sonnet 5.5"; "Claude" if unknown. */
export function modelName(choice: AiModelChoice): string {
  return (
    choice.catalog?.models.find((item) => item.id === choice.effectiveModel)
      ?.name ?? 'Claude'
  );
}
