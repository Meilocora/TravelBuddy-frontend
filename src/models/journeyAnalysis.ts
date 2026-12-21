/** How serious a finding of the AI journey analysis is. */
export type FindingSeverity = 'problem' | 'suggestion';

/** One point of the AI review of a journey's route and schedule. */
export interface JourneyFinding {
  severity: FindingSeverity;
  title: string;
  details: string;
  /** Titles of the stages the finding is about. */
  stages: string[];
  /** Ids of the same stages, in the same order; null if one is unknown. */
  stageIds?: (number | null)[];
}

export interface JourneyAnalysis {
  summary: string;
  findings: JourneyFinding[];
  costUsd?: number;
  /** Set for saved reports: id and time of the check (ISO, UTC). */
  id?: number;
  createdAt?: string;
}
