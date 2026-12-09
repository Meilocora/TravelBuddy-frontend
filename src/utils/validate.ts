import { Journey, Stage, StagesPositionDict } from '../models';
import { diffInCalendarDays, parseDate, toUtcTimestamp } from './formatting';

export function validateIsOver(date: string): boolean {
  const d = parseDate(date);

  const day = new Date(d);
  day.setHours(0, 0, 0, 0);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  return day.getTime() < startOfToday.getTime();
}

export function validateIsOverDateTime(
  comparisonDate: string,
  comparisonDateOffset: string,
  // Not needed anymore: Date.now() is already an absolute instant. Kept for call-site compatibility.
  _userOffset?: number,
  now: number = Date.now(),
): boolean {
  return toUtcTimestamp(comparisonDate, comparisonDateOffset) <= now;
}

export interface CheckLog {
  subtitle: string;
  description: string;
}

export function validateJourney(journey: Journey): CheckLog[] {
  const checks: CheckLog[] = [];
  const stages = journey.stages ?? [];

  // Check if all countries in the journey are represented in stages
  const journeyCountries = journey.countries.map((country) => country.name);
  const stagesCountries = new Set(
    stages
      .map((stage) => stage.country?.name)
      .filter((name): name is string => !!name),
  );
  const missingCountries = journeyCountries.filter(
    (country) => !stagesCountries.has(country),
  );

  if (missingCountries.length > 0) {
    checks.push({
      subtitle: 'Missing countries in stages',
      description: `The following countries are not represented in any stage: ${missingCountries.join(
        ', ',
      )}.`,
    });
  }

  // Check if budget of journey is exceeded
  if (
    journey.costs.budget < journey.costs.spent_money &&
    journey.costs.spent_money !== 0
  ) {
    checks.push({
      subtitle: 'Journey Budget exceeded',
      description: `Your budget of ${
        journey.costs.budget
      } has been exceeded by ${
        journey.costs.spent_money - journey.costs.budget
      }.`,
    });
  }

  // Check if journey even has stages
  if (stages.length === 0) {
    checks.push({
      subtitle: 'No stages',
      description: 'You have not added any stages to your journey.',
    });
    return checks;
  }

  // Check if the journey is covered by stages
  checks.push(...validateCoversJourney(journey, stages));

  // Check if stages are planned correctly without gaps
  checks.push(...validateStagesDates(stages));

  for (const stage of stages) {
    // Check if the budget of the stage is exceeded
    if (
      stage.costs.budget < stage.costs.spent_money &&
      stage.costs.spent_money !== 0
    ) {
      checks.push({
        subtitle: 'Stage budget exceeded',
        description: `Stage "${
          stage.title
        }" has exceeded its budget of ${stage.costs.budget} by ${
          stage.costs.spent_money - stage.costs.budget
        }.`,
      });
    }

    // Check if the stage has a transportation
    if (!stage.transportations || stage.transportations.length === 0) {
      checks.push({
        subtitle: 'No transportation',
        description: `Stage "${stage.title}" has no transportation.`,
      });
    }

    // Check if the stage has an accommodation
    if (
      !stage.accommodation?.place &&
      !stage.accommodation?.link &&
      !stage.accommodation?.costs
    ) {
      checks.push({
        subtitle: 'No accommodation',
        description: `Stage "${stage.title}" has no accommodation.`,
      });
    }
  }

  return checks;
}

function validateCoversJourney(journey: Journey, stages: Stage[]): CheckLog[] {
  const checks: CheckLog[] = [];
  const firstStage = stages[0];
  const lastStage = stages[stages.length - 1];

  const coversStart =
    diffInCalendarDays(
      journey.scheduled_start_time,
      firstStage.scheduled_start_time,
    ) === 0;
  if (!coversStart) {
    checks.push({
      subtitle: "Journey's start date not covered",
      description: `Journey "${journey.name}" starts on ${journey.scheduled_start_time} but stage "${firstStage.title}" starts on ${firstStage.scheduled_start_time}.`,
    });
  }
  const coversEnd =
    diffInCalendarDays(
      journey.scheduled_end_time,
      lastStage.scheduled_end_time,
    ) === 0;
  if (!coversEnd) {
    checks.push({
      subtitle: "Journey's end date not covered",
      description: `Journey "${journey.name}" ends on ${journey.scheduled_end_time} but stage "${lastStage.title}" ends on ${lastStage.scheduled_end_time}.`,
    });
  }
  return checks;
}

function validateStagesDates(stages: Stage[]) {
  const checks: CheckLog[] = [];

  for (let i = 0; i < stages.length - 1; i++) {
    const currentEnd = stages[i].scheduled_end_time;
    const nextStart = stages[i + 1].scheduled_start_time;
    // The next stage has to start exactly one calendar day after the current one ends
    if (diffInCalendarDays(currentEnd, nextStart) !== 1) {
      checks.push({
        subtitle: 'Gap between Stages',
        description: `There is a gap between "${
          stages[i].title
        }" (${currentEnd}) and "${stages[i + 1].title}" (${nextStart}).`,
      });
    }
  }

  return checks;
}

export function validateOrders(
  a: StagesPositionDict[],
  b: StagesPositionDict[],
) {
  if (a.length !== b.length) return false;
  return a.every((x, i) => x.id === b[i].id && x.position === b[i].position);
}
