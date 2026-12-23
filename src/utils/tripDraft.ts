import { TripDraft, TripDraftError } from '../models';

/** "1.4.2027", as dates appear elsewhere in the app. */
export function formatDraftDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${day}.${month}.${year}`;
}

/** "1.4.2027 – 14.4.2027"; the start day counts as the first day. */
export function draftDateRange(draft: TripDraft): string {
  const start = new Date(`${draft.start_date}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + Math.max(draft.duration_days - 1, 0));
  return `${formatDraftDate(draft.start_date)} – ${formatDraftDate(
    end.toISOString(),
  )}`;
}

/** "14.4. 09:30", for transportations. */
export function formatDraftTime(iso: string): string {
  const [date, time = ''] = iso.split('T');
  const [, month, day] = date.split('-').map(Number);
  return `${day}.${month}. ${time.slice(0, 5)}`.trim();
}

const PART_NAMES: Record<string, string> = {
  stages: 'Stage',
  transportations: 'Transport',
  activities: 'Activity',
  places_to_visit: 'Place',
};

/**
 * Where a problem is, in words: "stages[0].transportations[1].start_time"
 * becomes "Stage 1 (Lisbon) › Transport 2 › start time".
 */
export function describeErrorLocation(
  location: string,
  draft: TripDraft | null,
): string {
  if (location === '' || location === 'journey') {
    return 'Journey';
  }
  const parts: string[] = [];
  let stageIndex: number | undefined;
  for (const part of location.split('.')) {
    const indexed = part.match(/^(\w+)\[(\d+)\]$/);
    if (indexed) {
      const [, name, index] = indexed;
      let label = `${PART_NAMES[name] ?? name} ${Number(index) + 1}`;
      if (name === 'stages') {
        stageIndex = Number(index);
        const title = draft?.stages[stageIndex]?.title;
        if (title) label += ` (${title})`;
      }
      parts.push(label);
    } else {
      parts.push(part.replace(/_/g, ' '));
    }
  }
  return parts.join(' › ');
}

export function countDraftErrors(errors: TripDraftError[] | null): number {
  return (errors ?? []).reduce((sum, error) => sum + error.messages.length, 0);
}
