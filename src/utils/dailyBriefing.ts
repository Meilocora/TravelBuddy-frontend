import {
  Accommodation,
  Activity,
  Journey,
  PlaceToVisit,
  Stage,
  Transportation,
} from '../models';
import { diffInCalendarDays, formatDate, toUtcTimestamp } from './formatting';

/**
 * The daily briefing: what matters today on a journey under way, put
 * together from the journey's own data only (no AI, no network). Stages
 * follow each other with a shared day, as in the backend: on that day the
 * traveller leaves one stage and arrives in the next.
 */

/** Days ahead in which an unbooked stay of a coming stage is a reminder. */
export const BOOKING_REMINDER_DAYS = 3;

export interface BriefingStay {
  stage: Stage;
  accommodation: Accommodation;
}

export interface BriefingMoney {
  /** Spendings recorded today, in all stages of the journey. */
  spentToday: number;
  /** Budget minus everything spent and planned; negative if exceeded. */
  left: number;
  /** Days left including today. */
  daysLeft: number;
  /** What may still be spent per day; null without days left. */
  perDay: number | null;
}

export interface DailyBriefing {
  /** "dd.mm.yyyy" */
  date: string;
  journey: Journey;
  dayOfJourney: number;
  totalDays: number;
  /** The stage the traveller is in today; on a change day the one they arrive in. */
  stage?: Stage;
  /** On a change day: the stage the traveller leaves today. */
  leavingStage?: Stage;
  dayOfStage?: number;
  /** Where the traveller sleeps tonight; undefined on the last day. */
  tonight?: BriefingStay;
  isLastDay: boolean;
  transportationsToday: Transportation[];
  transportationsTomorrow: Transportation[];
  /** The next departure after tomorrow, if none is today or tomorrow. */
  nextTransportation?: Transportation;
  /** The stage that begins tomorrow, if any. */
  stageTomorrow?: Stage;
  activities: Activity[];
  /** Not yet visited, favourites first. */
  placesToVisit: PlaceToVisit[];
  placesVisited: number;
  placesTotal: number;
  money: BriefingMoney;
  reminders: string[];
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function dayOf(dateTime: string): string {
  return dateTime.trim().split(/\s+/)[0];
}

/** Days from `from` to `to` ("dd.mm.yyyy"), negative if `to` is earlier. */
function daysBetween(from: string, to: string): number {
  return diffInCalendarDays(from, to);
}

/** True if the stage covers `day`, its first and last day included. */
function covers(stage: Stage, day: string): boolean {
  return (
    daysBetween(stage.scheduled_start_time, day) >= 0 &&
    daysBetween(day, stage.scheduled_end_time) >= 0
  );
}

function departure(transportation: Transportation): number {
  return toUtcTimestamp(
    transportation.start_time,
    transportation.start_time_offset,
  );
}

function hasStay(accommodation: Accommodation | undefined): boolean {
  return !!accommodation?.place?.trim();
}

function shortDate(day: string): string {
  const [d, m] = day.split('.').map(Number);
  return `${d}.${m}.`;
}

function uniqueById<T extends { id?: number }>(items: T[]): T[] {
  const seen = new Set<number | undefined>();
  return items.filter((item) => {
    if (item.id !== undefined && seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

function money(
  journey: Journey,
  stages: Stage[],
  today: string,
  daysLeft: number,
): BriefingMoney {
  const spendings = [
    ...(journey.costs.spendings ?? []),
    ...stages.flatMap((stage) => stage.costs?.spendings ?? []),
  ];
  const spentToday = uniqueById(spendings)
    .filter((spending) => spending.date === today)
    .reduce((sum, spending) => sum + spending.amount, 0);
  const left = journey.costs.budget - journey.costs.spent_money;
  return {
    spentToday,
    left,
    daysLeft,
    perDay: daysLeft > 0 ? Math.max(0, left) / daysLeft : null,
  };
}

function reminders(
  stages: Stage[],
  today: string,
  tonight: BriefingStay | undefined,
  isLastDay: boolean,
  current: Stage[],
): string[] {
  const result: string[] = [];
  if (!isLastDay) {
    if (!tonight) {
      result.push('No accommodation for tonight yet.');
    } else if (!tonight.accommodation.booked) {
      result.push(
        `Tonight's stay "${tonight.accommodation.place}" is not booked yet.`,
      );
    }
  }
  for (const stage of stages) {
    const daysUntil = daysBetween(today, stage.scheduled_start_time);
    // Stages with nights ahead that begin soon; tonight's stay is above
    if (
      daysUntil < 1 ||
      daysUntil > BOOKING_REMINDER_DAYS ||
      stage.duration_days < 2
    ) {
      continue;
    }
    const when =
      daysUntil === 1 ? 'tomorrow' : shortDate(stage.scheduled_start_time);
    if (!hasStay(stage.accommodation)) {
      result.push(`No accommodation for "${stage.title}" yet (from ${when}).`);
    } else if (!stage.accommodation.booked) {
      result.push(
        `The stay in "${stage.title}" (from ${when}) is not booked yet.`,
      );
    }
  }
  for (const stage of current) {
    if (stage.costs?.money_exceeded) {
      const over = stage.costs.spent_money - stage.costs.budget;
      result.push(
        `The budget of "${stage.title}" is exceeded by ${Math.round(over)} €.`,
      );
    }
  }
  return result;
}

/**
 * The briefing for `now` on `journey`, or null if the journey does not
 * take place on that day.
 */
export function buildDailyBriefing(
  journey: Journey,
  now: Date = new Date(),
): DailyBriefing | null {
  const today = formatDate(startOfDay(now));
  const tomorrow = formatDate(addDays(now, 1));
  const dayOfJourney = daysBetween(journey.scheduled_start_time, today) + 1;
  const totalDays =
    daysBetween(journey.scheduled_start_time, journey.scheduled_end_time) + 1;
  if (dayOfJourney < 1 || dayOfJourney > totalDays) {
    return null;
  }

  const stages = [...(journey.stages ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const current = stages.filter((stage) => covers(stage, today));
  // On a shared day the traveller arrives in the later stage
  const stage = current[current.length - 1];
  const leavingStage =
    current.length > 1 && current[0].scheduled_end_time === today
      ? current[0]
      : undefined;

  const isLastDay = dayOfJourney === totalDays;
  // The stage with a night from today to tomorrow
  const sleepStage = stages.find(
    (item) => covers(item, today) && covers(item, tomorrow),
  );
  const tonight =
    !isLastDay && sleepStage && hasStay(sleepStage.accommodation)
      ? { stage: sleepStage, accommodation: sleepStage.accommodation }
      : undefined;

  const transportations = stages
    .flatMap((item) => item.transportations ?? [])
    .sort((a, b) => departure(a) - departure(b));
  const transportationsToday = transportations.filter(
    (item) => dayOf(item.start_time) === today,
  );
  const transportationsTomorrow = transportations.filter(
    (item) => dayOf(item.start_time) === tomorrow,
  );
  const nextTransportation =
    transportationsToday.length === 0 && transportationsTomorrow.length === 0
      ? transportations.find((item) => departure(item) > now.getTime())
      : undefined;

  const places = uniqueById(
    current.flatMap((item) => item.placesToVisit ?? []),
  );
  const placesToVisit = places
    .filter((place) => !place.visited)
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));

  return {
    date: today,
    journey,
    dayOfJourney,
    totalDays,
    stage,
    leavingStage,
    dayOfStage: stage
      ? daysBetween(stage.scheduled_start_time, today) + 1
      : undefined,
    tonight,
    isLastDay,
    transportationsToday,
    transportationsTomorrow,
    nextTransportation,
    stageTomorrow: stages.find(
      (item) => item.scheduled_start_time === tomorrow,
    ),
    activities: uniqueById(current.flatMap((item) => item.activities ?? [])),
    placesToVisit,
    placesVisited: places.length - placesToVisit.length,
    placesTotal: places.length,
    money: money(journey, stages, today, totalDays - dayOfJourney + 1),
    reminders: reminders(stages, today, tonight, isLastDay, current),
  };
}

/** True if the journey takes place today. */
export function isJourneyToday(
  journey: Journey,
  now: Date = new Date(),
): boolean {
  const today = formatDate(startOfDay(now));
  return (
    daysBetween(journey.scheduled_start_time, today) >= 0 &&
    daysBetween(today, journey.scheduled_end_time) >= 0
  );
}
