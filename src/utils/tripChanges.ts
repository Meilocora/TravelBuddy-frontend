import { TripPlanChange, TripPlanChangeField } from '../models';
import { formatAmount, parseDate } from './formatting';
import { formatDraftDate, formatDraftTime } from './tripDraft';

const KIND_LABELS: Record<TripPlanChange['kind'], string> = {
  journey: 'journey',
  stage: 'stage',
  accommodation: 'stay',
  transportation: 'transport',
  activity: 'activity',
  place: 'place',
};

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  description: 'Description',
  start_date: 'Start',
  duration_days: 'Days',
  budget: 'Budget',
  countries: 'Countries',
  title: 'Title',
  country: 'Country',
  position: 'Position',
  place: 'Place',
  costs: 'Costs',
  booked: 'Booked',
  type: 'Type',
  start_time: 'Departure',
  arrival_time: 'Arrival',
  place_of_departure: 'From',
  place_of_arrival: 'To',
};

// Coordinates and links are not worth reading as values
const UPDATED_ONLY: Record<string, string> = {
  latitude: 'Location updated',
  longitude: 'Location updated',
  departure_latitude: 'Departure location updated',
  departure_longitude: 'Departure location updated',
  arrival_latitude: 'Arrival location updated',
  arrival_longitude: 'Arrival location updated',
  link: 'Link updated',
  description: 'Description updated',
};

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "New activity", "Stage changed", "Place removed from the stage". */
export function changeTitle(change: TripPlanChange): string {
  const kind = KIND_LABELS[change.kind] ?? change.kind;
  if (change.action === 'added') return `New ${kind}`;
  if (change.action === 'changed') return `${capitalize(kind)} changed`;
  // A place stays in the user's places; it only leaves the stage
  if (change.kind === 'place') return 'Place removed from the stage';
  return `${capitalize(kind)} removed`;
}

/** A field's value as the app shows it elsewhere: amounts, dates, yes/no. */
export function formatChangeValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'number' && (field === 'budget' || field === 'costs')) {
    return formatAmount(value);
  }
  if (typeof value === 'string' && field === 'start_date') {
    return formatDraftDate(value);
  }
  if (typeof value === 'string' && field.endsWith('_time')) {
    return formatDraftTime(value);
  }
  return String(value);
}

/**
 * The lines under a changed part: "Budget: 800 € → 900 €", once
 * "Location updated" for its coordinates.
 */
export function changeFieldLines(fields: TripPlanChangeField[] = []): string[] {
  const lines: string[] = [];
  for (const field of fields) {
    const updated = UPDATED_ONLY[field.field];
    const line = updated
      ? updated
      : `${FIELD_LABELS[field.field] ?? field.field.replace(/_/g, ' ')}: ${formatChangeValue(
          field.field,
          field.old,
        )} → ${formatChangeValue(field.field, field.new)}`;
    if (!lines.includes(line)) lines.push(line);
  }
  return lines;
}

/** "3 changes", for the card above the chat. */
export function countChanges(changes: TripPlanChange[]): string {
  return `${changes.length} ${changes.length === 1 ? 'change' : 'changes'}`;
}

/**
 * The trip planner only changes journeys that have not started yet: the
 * app's rules do not allow a start date in the past. `scheduledStart` is
 * the journey's "dd.mm.yyyy".
 */
export function canEditWithPlanner(
  scheduledStart: string,
  today: Date = new Date(),
): boolean {
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  return parseDate(scheduledStart) >= startOfToday;
}
