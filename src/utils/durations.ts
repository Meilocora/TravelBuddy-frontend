import { Journey } from '../models';
import { formatDate, parseDate } from './formatting';

// Consecutive stages share their travel day: a stage lasts from its arrival
// day to its departure day, which is the arrival day of the next stage. So n
// stages cover the sum of their durations minus n - 1 days. The backend uses
// the same rule.
export function calculateCoveredDays(durations: number[]): number {
  if (durations.length === 0) {
    return 0;
  }
  const sum = durations.reduce((total, duration) => total + duration, 0);
  return sum - (durations.length - 1);
}

// Preview of the dates of a stage. The backend recalculates all stage dates
// from the stage order, starting on the journey's start date.
export function calculateDatesForStage(
  journey: Journey,
  durationDays: number,
  initialPosition: number,
  editStageId: number | undefined,
): [string, string, boolean] {
  let startDate = '';
  let endDate = '';
  let durationExceeded = false;

  if (initialPosition > 1) {
    for (const stage of journey.stages ?? []) {
      if (stage.position === initialPosition - 1) {
        // Arrives on the departure day of the previous stage
        startDate = stage.scheduled_end_time;
        endDate = calculateEndDateByDuration(startDate, durationDays);
      }
    }
  } else {
    startDate = journey.scheduled_start_time;
    endDate = calculateEndDateByDuration(startDate, durationDays);
  }
  if (journey.stages && journey.stages.length > 0) {
    const otherDurations = journey.stages
      .filter((stage) => stage.id !== editStageId)
      .map((stage) => stage.duration_days);
    durationExceeded =
      calculateCoveredDays([...otherDurations, durationDays]) >
      journey.duration_days;
  } else {
    durationExceeded =
      parseDate(endDate) > parseDate(journey.scheduled_end_time);
  }

  return [startDate, endDate, durationExceeded];
}

// Longest duration a stage can have so that all stages still fit into the
// journey (without the edited stage). A new stage shares its arrival day with
// the departure day of the stage before, so that day counts again.
export function calculateMaxDurationDaysForStage(
  journey: Journey | undefined,
  editStageId?: number,
): number {
  if (journey == undefined) {
    return 0;
  }
  const otherDurations = (journey.stages ?? [])
    .filter((stage) => stage.id !== editStageId)
    .map((stage) => stage.duration_days);
  const sharedTravelDay = otherDurations.length > 0 ? 1 : 0;
  return (
    journey.duration_days -
    calculateCoveredDays(otherDurations) +
    sharedTravelDay
  );
}

function calculateEndDateByDuration(
  startDate: string,
  duration: number,
): string {
  const calculatedEndDate = startDate
    ? new Date(parseDate(startDate))
    : undefined;

  calculatedEndDate?.setDate(
    calculatedEndDate.getDate() + Math.max(duration - 1, 0),
  );

  return formatDate(calculatedEndDate!);
}
