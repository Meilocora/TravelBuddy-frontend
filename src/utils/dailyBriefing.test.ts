import { describe, expect, it } from '@jest/globals';

import { sampleJourney } from '../test-utils/journeys';
import { buildDailyBriefing, isJourneyToday } from './dailyBriefing';

// Local time; the sample's transportations are at UTC+1
function at(day: number, hours = 9): Date {
  return new Date(2027, 4, day, hours);
}

describe('buildDailyBriefing', () => {
  it('is only made for a day of the journey', () => {
    expect(
      buildDailyBriefing(sampleJourney(), new Date(2027, 3, 30)),
    ).toBeNull();
    expect(buildDailyBriefing(sampleJourney(), at(8))).toBeNull();
    expect(isJourneyToday(sampleJourney(), at(7))).toBe(true);
    expect(isJourneyToday(sampleJourney(), at(8))).toBe(false);
  });

  it('describes a day inside a stage', () => {
    const briefing = buildDailyBriefing(sampleJourney(), at(2))!;

    expect(briefing.dayOfJourney).toBe(2);
    expect(briefing.totalDays).toBe(7);
    expect(briefing.stage?.title).toBe('Lisbon');
    expect(briefing.leavingStage).toBeUndefined();
    expect(briefing.dayOfStage).toBe(2);
    expect(briefing.tonight?.accommodation.place).toBe('Hotel Lisboa');
    expect(briefing.transportationsToday).toEqual([]);
    expect(briefing.activities.map((item) => item.name)).toEqual([
      'Tram 28 ride',
    ]);
    // Favourites first, visited ones counted but not listed
    expect(briefing.placesToVisit.map((place) => place.name)).toEqual([
      'LX Factory',
      'Alfama',
    ]);
    expect([briefing.placesVisited, briefing.placesTotal]).toEqual([1, 3]);
  });

  it('adds up the money of today and what is left per day', () => {
    const { money } = buildDailyBriefing(sampleJourney(), at(2))!;

    expect(money.spentToday).toBe(16);
    expect(money.left).toBe(700);
    // 2 to 7 May
    expect(money.daysLeft).toBe(6);
    expect(money.perDay).toBeCloseTo(116.67, 2);
  });

  it('on the shared day the traveller leaves one stage and arrives in the next', () => {
    const briefing = buildDailyBriefing(sampleJourney(), at(4))!;

    expect(briefing.stage?.title).toBe('Lagos');
    expect(briefing.leavingStage?.title).toBe('Lisbon');
    expect(briefing.dayOfStage).toBe(1);
    expect(briefing.tonight?.stage.title).toBe('Lagos');
    expect(briefing.transportationsToday.map((item) => item.id)).toEqual([12]);
    expect(briefing.reminders).toContain(
      'Tonight\'s stay "Lagos Camping" is not booked yet.',
    );
  });

  it("looks ahead: tomorrow's departures and stays to book soon", () => {
    const briefing = buildDailyBriefing(sampleJourney(), at(3))!;

    expect(briefing.transportationsTomorrow.map((item) => item.id)).toEqual([
      12,
    ]);
    expect(briefing.stageTomorrow?.title).toBe('Lagos');
    expect(briefing.nextTransportation).toBeUndefined();
    expect(briefing.reminders).toEqual([
      'The stay in "Lagos" (from tomorrow) is not booked yet.',
    ]);
  });

  it('names the next departure when there is none today or tomorrow', () => {
    const briefing = buildDailyBriefing(sampleJourney(), at(1, 12))!;

    // The flight of the first day has left; the train is on 4 May
    expect(briefing.transportationsToday.map((item) => item.id)).toEqual([11]);
    const quiet = buildDailyBriefing(sampleJourney(), at(2))!;
    expect(quiet.nextTransportation?.id).toBe(12);
  });

  it('has no stay for the night on the last day', () => {
    const briefing = buildDailyBriefing(sampleJourney(), at(7))!;

    expect(briefing.isLastDay).toBe(true);
    expect(briefing.tonight).toBeUndefined();
    expect(briefing.money.daysLeft).toBe(1);
    expect(briefing.reminders.join(' ')).not.toMatch(/tonight/);
  });

  it('reminds of a missing stay and an exceeded stage budget', () => {
    const journey = sampleJourney();
    const lisbon = journey.stages![0];
    lisbon.accommodation = { ...lisbon.accommodation, place: '' };
    lisbon.costs = { ...lisbon.costs, spent_money: 950, money_exceeded: true };

    const briefing = buildDailyBriefing(journey, at(2))!;

    expect(briefing.tonight).toBeUndefined();
    expect(briefing.reminders).toEqual([
      'No accommodation for tonight yet.',
      'The stay in "Lagos" (from 4.5.) is not booked yet.',
      'The budget of "Lisbon" is exceeded by 150 €.',
    ]);
  });
});
