/** How serious a finding of the AI journey analysis is. */
export type FindingSeverity = 'problem' | 'suggestion';

/** One point of the AI review of a journey's route and schedule. */
export interface JourneyFinding {
  severity: FindingSeverity;
  title: string;
  details: string;
  /** Titles of the stages the finding is about. */
  stages: string[];
}

export interface JourneyAnalysis {
  summary: string;
  findings: JourneyFinding[];
}
