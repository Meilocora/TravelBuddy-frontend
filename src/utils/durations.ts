import { Journey } from '../models';
import { formatDate, parseDate } from './formatting';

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
  let stageDurations: number = 0;

  if (initialPosition > 1) {
    for (const stage of journey.stages ?? []) {
      if (stage.position === initialPosition - 1) {
        startDate = increaseDateByOneDay(stage.scheduled_end_time);
        endDate = calculateEndDateByDuration(startDate, durationDays);
      }
    }
  } else {
    startDate = journey.scheduled_start_time;
    endDate = calculateEndDateByDuration(startDate, durationDays);
  }
  if (journey.stages && journey.stages.length > 0) {
    for (const stage of journey.stages) {
      if (stage.id !== editStageId) {
        stageDurations += stage.duration_days;
      }
    }
    durationExceeded = stageDurations + durationDays > journey.duration_days;
  } else {
    durationExceeded =
      parseDate(endDate) > parseDate(journey.scheduled_end_time);
  }

  return [startDate, endDate, durationExceeded];
}

// Days of the journey, that are not yet covered by stages (without the edited stage)
export function calculateMaxDurationDaysForStage(
  journey: Journey | undefined,
  editStageId?: number,
): number {
  if (journey == undefined) {
    return 0;
  }
  let stageDurations = 0;
  for (const stage of journey.stages ?? []) {
    if (stage.id !== editStageId) {
      stageDurations += stage.duration_days;
    }
  }
  return journey.duration_days - stageDurations;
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

function increaseDateByOneDay(date: string): string {
  const newDate = new Date(parseDate(date));
  newDate?.setDate(newDate.getDate() + 1);
  return formatDate(newDate);
}
