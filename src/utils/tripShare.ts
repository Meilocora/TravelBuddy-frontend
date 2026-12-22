import { Journey, Stage, Transportation } from '../models';

/**
 * Builds what is shared from a journey or a single stage: a text for
 * WhatsApp and an HTML document that is printed to a PDF.
 *
 * Pure functions without native modules, so they can be tested directly;
 * the sharing itself is in `shareTrip.ts`.
 */

export interface ShareOptions {
  /** Budgets, spent money and prices; off by default, they are private. */
  includeCosts: boolean;
}

const TRANSPORT_EMOJI: Record<string, string> = {
  Plane: '✈️',
  Train: '🚆',
  Bus: '🚌',
  Car: '🚗',
  Boat: '⛴️',
};

function days(count: number): string {
  return `${count} ${count === 1 ? 'day' : 'days'}`;
}

/** 1234.5 → "1.235 €"; full numbers instead of the app's "1.2k €". */
export function formatEuro(amount: number): string {
  const rounded = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded} €`;
}

function dateRange(start: string, end: string, durationDays: number): string {
  return `${start} – ${end} (${days(durationDays)})`;
}

function sortedStages(journey: Journey): Stage[] {
  return [...(journey.stages ?? [])].sort((a, b) => a.position - b.position);
}

function countryNames(journey: Journey): string {
  return journey.countries.map((country) => country.name).join(', ');
}

function transportLine(transportation: Transportation): string {
  return `${transportation.place_of_departure} → ${transportation.place_of_arrival}, ${transportation.start_time}`;
}

/** File name for the PDF, without characters that are not allowed in file names. */
export function pdfFileName(title: string): string {
  const safeTitle = title.replace(/[\\/:*?"<>|]+/g, '').trim() || 'Trip';
  return `TravelBuddy - ${safeTitle}.pdf`;
}

// ---------------------------------------------------------------------------
// Text for WhatsApp (*bold*, _italic_)
// ---------------------------------------------------------------------------

function stageTextBlock(
  stage: Stage,
  number: number | null,
  options: ShareOptions,
  // A stage shared on its own lists activities and places in detail instead
  withSummary = true,
): string[] {
  const heading = number === null ? stage.title : `${number} · ${stage.title}`;
  const country = stage.country ? ` (${stage.country.name})` : '';
  const lines = [
    `*${heading}*${country}`,
    `📅 ${dateRange(stage.scheduled_start_time, stage.scheduled_end_time, stage.duration_days)}`,
  ];

  for (const transportation of stage.transportations ?? []) {
    const emoji = TRANSPORT_EMOJI[transportation.type] ?? '🧭';
    lines.push(`${emoji} ${transportLine(transportation)}`);
  }
  if (stage.accommodation?.place) {
    const booked = stage.accommodation.booked ? ' ✅' : '';
    lines.push(`🏨 ${stage.accommodation.place}${booked}`);
  }
  const activities = withSummary ? (stage.activities ?? []) : [];
  if (activities.length > 0) {
    lines.push(`🎯 ${activities.map((activity) => activity.name).join(', ')}`);
  }
  const places = withSummary ? (stage.placesToVisit ?? []) : [];
  if (places.length > 0) {
    lines.push(`📍 ${places.map((place) => place.name).join(', ')}`);
  }
  if (options.includeCosts) {
    lines.push(
      `💶 Budget ${formatEuro(stage.costs.budget)} · spent ${formatEuro(stage.costs.spent_money)}`,
    );
  }
  return lines;
}

const TEXT_FOOTER = '_Shared from TravelBuddy_';

export function journeyShareText(
  journey: Journey,
  options: ShareOptions,
): string {
  const stages = sortedStages(journey);
  const header = [
    `🧳 *${journey.name}*`,
    `📅 ${dateRange(journey.scheduled_start_time, journey.scheduled_end_time, journey.duration_days)}`,
  ];
  const countries = countryNames(journey);
  if (countries) {
    header.push(`🌍 ${countries}`);
  }
  if (stages.length > 1) {
    header.push(`🗺️ ${stages.map((stage) => stage.title).join(' → ')}`);
  }
  if (options.includeCosts) {
    header.push(
      `💶 Budget ${formatEuro(journey.costs.budget)} · spent ${formatEuro(journey.costs.spent_money)}`,
    );
  }
  if (journey.description) {
    header.push(`_${journey.description}_`);
  }

  const blocks = [header.join('\n')];
  stages.forEach((stage, index) => {
    blocks.push(stageTextBlock(stage, index + 1, options).join('\n'));
  });
  blocks.push(TEXT_FOOTER);
  return blocks.join('\n\n');
}

export function stageShareText(
  stage: Stage,
  journey: Journey | undefined,
  options: ShareOptions,
): string {
  const blocks: string[] = [];
  const lines = stageTextBlock(stage, null, options, false);
  if (journey) {
    // Which trip the stage belongs to, below its title
    lines.splice(1, 0, `🧳 ${journey.name}`);
  }
  blocks.push(lines.join('\n'));

  const details: string[] = [];
  for (const activity of stage.activities ?? []) {
    details.push(
      `• ${activity.name}${activity.description ? ` – ${activity.description}` : ''}`,
    );
  }
  if (details.length > 0) {
    blocks.push(['*Activities*', ...details].join('\n'));
  }
  const places = (stage.placesToVisit ?? []).map(
    (place) =>
      `• ${place.name}${place.description ? ` – ${place.description}` : ''}`,
  );
  if (places.length > 0) {
    blocks.push(['*Places to visit*', ...places].join('\n'));
  }
  blocks.push(TEXT_FOOTER);
  return blocks.join('\n\n');
}

// ---------------------------------------------------------------------------
// HTML for the PDF
// ---------------------------------------------------------------------------

/** Escapes text from the user's data before it goes into the HTML. */
export function escapeHtml(value: string | undefined | null): string {
  return (value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** A link only for http(s) addresses; anything else stays plain text. */
function link(url: string | undefined, label: string): string {
  if (!url || !/^https?:\/\//i.test(url)) {
    return escapeHtml(label);
  }
  return `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
}

function section(title: string, items: string[]): string {
  if (items.length === 0) {
    return '';
  }
  return `<div class="section"><h3>${title}</h3><ul>${items
    .map((item) => `<li>${item}</li>`)
    .join('')}</ul></div>`;
}

function stageHtml(
  stage: Stage,
  number: number | null,
  options: ShareOptions,
): string {
  const transport = (stage.transportations ?? []).map((transportation) => {
    const emoji = TRANSPORT_EMOJI[transportation.type] ?? '🧭';
    const arrival = transportation.arrival_time
      ? ` <span class="muted">(arrival ${escapeHtml(transportation.arrival_time)})</span>`
      : '';
    const costs =
      options.includeCosts && transportation.transportation_costs
        ? ` <span class="muted">· ${formatEuro(transportation.transportation_costs)}</span>`
        : '';
    return `${emoji} ${link(transportation.link, transportLine(transportation))}${arrival}${costs}`;
  });

  const accommodation: string[] = [];
  if (stage.accommodation?.place) {
    const booked = stage.accommodation.booked
      ? ' <span class="badge">booked</span>'
      : '';
    const costs =
      options.includeCosts && stage.accommodation.costs
        ? ` <span class="muted">· ${formatEuro(stage.accommodation.costs)}</span>`
        : '';
    accommodation.push(
      `${link(stage.accommodation.link, stage.accommodation.place)}${booked}${costs}`,
    );
  }

  const activities = (stage.activities ?? []).map((activity) => {
    const place = activity.place
      ? ` <span class="muted">· ${escapeHtml(activity.place)}</span>`
      : '';
    const costs =
      options.includeCosts && activity.costs
        ? ` <span class="muted">· ${formatEuro(activity.costs)}</span>`
        : '';
    const description = activity.description
      ? `<div class="description">${escapeHtml(activity.description)}</div>`
      : '';
    return `<strong>${link(activity.link, activity.name)}</strong>${place}${costs}${description}`;
  });

  const places = (stage.placesToVisit ?? []).map((place) => {
    const description = place.description
      ? `<div class="description">${escapeHtml(place.description)}</div>`
      : '';
    return `<strong>${link(place.link, place.name)}</strong>${description}`;
  });

  const badge = number === null ? '' : `<div class="number">${number}</div>`;
  const country = stage.country ? ` · ${escapeHtml(stage.country.name)}` : '';
  const costs = options.includeCosts
    ? `<div class="costs">Budget ${formatEuro(stage.costs.budget)} · spent ${formatEuro(stage.costs.spent_money)}</div>`
    : '';

  return `
    <div class="stage">
      <div class="stage-head">
        ${badge}
        <div>
          <h2>${escapeHtml(stage.title)}</h2>
          <div class="meta">${escapeHtml(dateRange(stage.scheduled_start_time, stage.scheduled_end_time, stage.duration_days))}${country}</div>
        </div>
      </div>
      ${section('Getting there', transport)}
      ${section('Accommodation', accommodation)}
      ${section('Activities', activities)}
      ${section('Places to visit', places)}
      ${costs}
    </div>`;
}

const STYLES = `
  @page { margin: 16mm 14mm; }
  /* Print the colored header and badges, which printing leaves out by default */
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Roboto, -apple-system, 'Helvetica Neue', Arial, sans-serif;
         color: #10202B; font-size: 11pt; line-height: 1.4; margin: 0; }
  .hero { background: #0F766E; color: #FFFFFF; border-radius: 14px; padding: 22px 24px; }
  .hero h1 { margin: 0 0 4px; font-size: 24pt; }
  .hero .subtitle { opacity: 0.85; font-size: 10.5pt; }
  .chips { margin-top: 10px; }
  .chip { display: inline-block; background: rgba(255,255,255,0.18); border-radius: 999px;
          padding: 3px 11px; margin: 4px 6px 0 0; font-size: 10pt; }
  .description-text { margin-top: 10px; font-style: italic; opacity: 0.9; }
  .route { margin: 16px 0 4px; color: #0B5A54; font-weight: 600; }
  .stage { border: 1px solid #D3DCE0; border-radius: 12px; padding: 14px 16px;
           margin-top: 14px; page-break-inside: avoid; }
  .stage-head { display: flex; align-items: center; }
  .stage h2 { margin: 0; font-size: 14pt; }
  .number { width: 30px; height: 30px; border-radius: 50%; background: #E3F4F1; color: #0B5A54;
            font-weight: 700; text-align: center; line-height: 30px; margin-right: 12px; flex-shrink: 0; }
  .meta { color: #5A6B77; font-size: 10pt; }
  .section h3 { font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.06em;
                color: #0B5A54; margin: 12px 0 4px; }
  ul { margin: 0; padding-left: 16px; }
  li { margin: 3px 0; }
  .description { color: #5A6B77; font-size: 9.5pt; }
  .muted { color: #5A6B77; }
  .badge { background: #E3F4F1; color: #0B5A54; border-radius: 999px; padding: 1px 8px; font-size: 8.5pt; }
  .costs { margin-top: 10px; padding-top: 8px; border-top: 1px solid #EEF2F3; color: #5A6B77; font-size: 10pt; }
  a { color: #0F766E; text-decoration: none; }
  .footer { margin-top: 24px; color: #5A6B77; font-size: 9pt; text-align: center; }
`;

function htmlDocument(title: string, body: string, createdOn: Date): string {
  const created = createdOn.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>${STYLES}</style>
</head>
<body>
  ${body}
  <div class="footer">Created with TravelBuddy on ${created}</div>
</body>
</html>`;
}

export function journeyShareHtml(
  journey: Journey,
  options: ShareOptions,
  createdOn: Date = new Date(),
): string {
  const stages = sortedStages(journey);
  const chips = [
    dateRange(
      journey.scheduled_start_time,
      journey.scheduled_end_time,
      journey.duration_days,
    ),
    countryNames(journey),
    `${stages.length} ${stages.length === 1 ? 'stage' : 'stages'}`,
  ];
  if (options.includeCosts) {
    chips.push(
      `Budget ${formatEuro(journey.costs.budget)} · spent ${formatEuro(journey.costs.spent_money)}`,
    );
  }
  const description = journey.description
    ? `<div class="description-text">${escapeHtml(journey.description)}</div>`
    : '';
  const route =
    stages.length > 1
      ? `<div class="route">${stages.map((stage) => escapeHtml(stage.title)).join(' → ')}</div>`
      : '';

  const body = `
    <div class="hero">
      <h1>${escapeHtml(journey.name)}</h1>
      <div class="chips">${chips
        .filter(Boolean)
        .map((chip) => `<span class="chip">${escapeHtml(chip)}</span>`)
        .join('')}</div>
      ${description}
    </div>
    ${route}
    ${stages.map((stage, index) => stageHtml(stage, index + 1, options)).join('')}`;
  return htmlDocument(journey.name, body, createdOn);
}

export function stageShareHtml(
  stage: Stage,
  journey: Journey | undefined,
  options: ShareOptions,
  createdOn: Date = new Date(),
): string {
  const subtitle = journey
    ? `<div class="subtitle">Part of ${escapeHtml(journey.name)}</div>`
    : '';
  const body = `
    <div class="hero">
      <h1>${escapeHtml(stage.title)}</h1>
      ${subtitle}
    </div>
    ${stageHtml(stage, null, options)}`;
  return htmlDocument(stage.title, body, createdOn);
}
