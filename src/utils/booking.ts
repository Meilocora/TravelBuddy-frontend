import { Stage } from '../models';
import {
  daysUntil,
  diffInCalendarDays,
  formatDate,
  parseDate,
} from './formatting';

const SEARCH_URL = 'https://www.booking.com/searchresults.html';

type BookingStage = Pick<
  Stage,
  | 'title'
  | 'country'
  | 'accommodation'
  | 'scheduled_start_time'
  | 'scheduled_end_time'
>;

/** "dd.mm.yyyy" -> "yyyy-mm-dd", the format Booking.com expects. */
function toIsoDate(date: string): string {
  return formatDate(parseDate(date)).split('.').reverse().join('-');
}

/**
 * Search text for a stage: the planned accommodation, or the stage title if
 * none is entered yet. The country tells places with the same name apart.
 */
function getSearchText(stage: BookingStage): string {
  const place = stage.accommodation?.place?.trim() || stage.title.trim();
  const country = stage.country?.name;
  if (!country || place.toLowerCase().includes(country.toLowerCase())) {
    return place;
  }
  return `${place}, ${country}`;
}

/**
 * Booking.com search for the nights of a stage, or undefined if there is
 * nothing to book: already booked, no night left or no night at all.
 */
export function getBookingSearchUrl(
  stage: BookingStage,
  now: Date = new Date(),
): string | undefined {
  if (stage.accommodation?.booked) {
    return undefined;
  }

  // Booking.com rejects a check-in in the past: a running stage starts today
  const checkin =
    daysUntil(stage.scheduled_start_time, now) < 0
      ? formatDate(now)
      : stage.scheduled_start_time;
  const checkout = stage.scheduled_end_time;
  if (diffInCalendarDays(checkin, checkout) < 1) {
    return undefined;
  }

  const params = {
    ss: getSearchText(stage),
    checkin: toIsoDate(checkin),
    checkout: toIsoDate(checkout),
  };
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `${SEARCH_URL}?${query}`;
}
