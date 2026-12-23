import { Icons, TripTurnStep } from '../models';

export interface StepDescription {
  icon: Icons;
  text: string;
  /** True for a check that found problems. */
  warning?: boolean;
}

/** How a step of the planner reads in the chat, with its icon. */
export function describeStep(step: TripTurnStep): StepDescription {
  const detail = step.detail ?? '';
  switch (step.kind) {
    case 'context':
      return { icon: Icons.calendarOutline, text: 'Looked at your journeys' };
    case 'search':
      return {
        icon: Icons.search,
        text: detail ? `Searched “${detail}”` : 'Searched the web',
      };
    case 'read':
      return {
        icon: Icons.earth,
        text: detail ? `Read ${detail}` : 'Read a web page',
      };
    case 'analyze':
      return { icon: Icons.bulb, text: 'Went through the results' };
    case 'geocode':
      return {
        icon: Icons.location,
        text: detail ? `Located ${detail}` : 'Located a place',
      };
    case 'save_draft':
      return {
        icon: Icons.save,
        text: detail ? `Saved the draft “${detail}”` : 'Saved the draft',
      };
    case 'draft_checked': {
      const problems = step.problems ?? 0;
      if (problems === 0) {
        return {
          icon: Icons.checkmarkOutline,
          text: 'Checked the draft: valid',
        };
      }
      return {
        icon: Icons.warning,
        text: `Checked the draft: ${problems} ${problems === 1 ? 'problem' : 'problems'} to fix`,
        warning: true,
      };
    }
    default:
      return { icon: Icons.sparkles, text: 'Working' };
  }
}

/**
 * Seconds since the turn started. The server's clock may differ a little
 * from the phone's, so it never goes below zero.
 */
export function secondsSince(startedAt: string, now: number): number {
  const started = Date.parse(startedAt);
  if (Number.isNaN(started)) return 0;
  return Math.max(0, Math.floor((now - started) / 1000));
}
