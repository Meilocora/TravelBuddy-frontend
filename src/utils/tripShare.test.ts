import { describe, expect, it } from '@jest/globals';

import type { Journey, Stage } from '../models';
import {
  escapeHtml,
  formatEuro,
  journeyShareHtml,
  journeyShareText,
  pdfFileName,
  stageShareHtml,
  stageShareText,
} from './tripShare';

function makeStage(overrides: Partial<Stage>): Stage {
  return {
    id: 1,
    title: 'Tokyo',
    country: { id: 1, name: 'Japan' },
    scheduled_start_time: '01.05.2027',
    scheduled_end_time: '05.05.2027',
    duration_days: 5,
    position: 1,
    costs: { budget: 1200, spent_money: 450 },
    transportations: [],
    accommodation: { place: '', booked: false, costs: 0, link: '' },
    activities: [],
    placesToVisit: [],
    ...overrides,
  } as unknown as Stage;
}

const tokyo = makeStage({
  transportations: [
    {
      type: 'Plane',
      place_of_departure: 'Frankfurt',
      place_of_arrival: 'Tokyo Haneda',
      start_time: '01.05.2027 08:00',
      arrival_time: '02.05.2027 06:30',
      transportation_costs: 800,
      link: 'https://example.com/flight',
    },
  ] as Stage['transportations'],
  accommodation: {
    place: 'Hotel Shinjuku',
    booked: true,
    costs: 300,
    link: 'https://example.com/hotel',
  } as Stage['accommodation'],
  activities: [
    {
      name: 'Sumo',
      description: 'Morning practice',
      place: 'Ryogoku',
      costs: 20,
    },
  ] as Stage['activities'],
  placesToVisit: [
    { name: 'Senso-ji', description: 'Oldest temple' },
  ] as Stage['placesToVisit'],
});
const kyoto = makeStage({
  id: 2,
  title: 'Kyoto',
  position: 2,
  scheduled_start_time: '05.05.2027',
  scheduled_end_time: '09.05.2027',
});

const journey = {
  id: 7,
  name: 'Japan 2027',
  description: 'Cherry blossoms',
  scheduled_start_time: '01.05.2027',
  scheduled_end_time: '09.05.2027',
  duration_days: 9,
  countries: [{ id: 1, name: 'Japan' }],
  costs: { budget: 4000, spent_money: 1570 },
  // Out of order on purpose: the share follows the positions
  stages: [kyoto, tokyo],
} as unknown as Journey;

const NO_COSTS = { includeCosts: false };
const WITH_COSTS = { includeCosts: true };

describe('journeyShareText', () => {
  it('lists the stages in travel order with their details', () => {
    const text = journeyShareText(journey, NO_COSTS);

    expect(text).toContain('🧳 *Japan 2027*');
    expect(text).toContain('📅 01.05.2027 – 09.05.2027 (9 days)');
    expect(text).toContain('🗺️ Tokyo → Kyoto');
    expect(text.indexOf('*1 · Tokyo*')).toBeLessThan(
      text.indexOf('*2 · Kyoto*'),
    );
    expect(text).toContain('✈️ Frankfurt → Tokyo Haneda, 01.05.2027 08:00');
    expect(text).toContain('🏨 Hotel Shinjuku ✅');
    expect(text).toContain('🎯 Sumo');
    expect(text).toContain('📍 Senso-ji');
  });

  it('leaves out costs unless they are asked for', () => {
    expect(journeyShareText(journey, NO_COSTS)).not.toContain('€');

    const text = journeyShareText(journey, WITH_COSTS);
    expect(text).toContain('💶 Budget 4.000 € · spent 1.570 €');
    expect(text).toContain('💶 Budget 1.200 € · spent 450 €');
  });
});

describe('stageShareText', () => {
  it('names the journey and lists activities and places with descriptions', () => {
    const text = stageShareText(tokyo, journey, NO_COSTS);

    expect(text).toMatch(/^\*Tokyo\* \(Japan\)\n🧳 Japan 2027/);
    expect(text).toContain('• Sumo – Morning practice');
    expect(text).toContain('• Senso-ji – Oldest temple');
    // Not listed twice
    expect(text).not.toContain('🎯');
    expect(text).not.toContain('📍');
  });
});

describe('HTML for the PDF', () => {
  it('contains the stages in order and links only to http(s) addresses', () => {
    const html = journeyShareHtml(journey, NO_COSTS, new Date(2027, 0, 2));

    expect(html.indexOf('<h2>Tokyo</h2>')).toBeLessThan(
      html.indexOf('<h2>Kyoto</h2>'),
    );
    expect(html).toContain(
      '<a href="https://example.com/hotel">Hotel Shinjuku</a>',
    );
    expect(html).toContain('Created with TravelBuddy on 02.01.2027');
    expect(html).not.toContain('€');
  });

  it('escapes the user’s text', () => {
    const risky = makeStage({
      title: '<script>alert(1)</script>',
      activities: [
        { name: 'Bar & Grill', link: 'javascript:alert(1)' },
      ] as Stage['activities'],
    });

    const html = stageShareHtml(risky, undefined, NO_COSTS);

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Bar &amp; Grill');
    expect(html).not.toContain('javascript:');
  });

  it('shows costs when asked for', () => {
    const html = stageShareHtml(tokyo, journey, WITH_COSTS);

    expect(html).toContain('Budget 1.200 € · spent 450 €');
    expect(html).toContain('800 €');
  });
});

describe('helpers', () => {
  it('formats euros with thousands separators', () => {
    expect(formatEuro(0)).toBe('0 €');
    expect(formatEuro(1234.6)).toBe('1.235 €');
    expect(formatEuro(1000000)).toBe('1.000.000 €');
  });

  it('removes characters that file names cannot contain', () => {
    expect(pdfFileName('Japan: 2027/28?')).toBe(
      'TravelBuddy - Japan 202728.pdf',
    );
    expect(pdfFileName('***')).toBe('TravelBuddy - Trip.pdf');
  });

  it('escapes all HTML special characters', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
