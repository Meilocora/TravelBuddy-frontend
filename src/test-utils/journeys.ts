import type { Journey, Stage, Transportation } from '../models';

/** A transportation of the sample journey; times are local, UTC+1. */
export function transportation(
  id: number,
  start: string,
  arrival: string,
  from: string,
  to: string,
): Transportation {
  return {
    id,
    type: 'Train',
    start_time: start,
    start_time_offset: '1',
    arrival_time: arrival,
    arrival_time_offset: '1',
    place_of_departure: from,
    departure_latitude: undefined,
    departure_longitude: undefined,
    place_of_arrival: to,
    arrival_latitude: undefined,
    arrival_longitude: undefined,
    transportation_costs: 30,
  };
}

function stage(overrides: Partial<Stage> & Pick<Stage, 'id' | 'title'>): Stage {
  return {
    country: null,
    scheduled_start_time: '01.05.2027',
    scheduled_end_time: '04.05.2027',
    duration_days: 4,
    position: 1,
    costs: {
      id: overrides.id,
      budget: 800,
      spent_money: 400,
      money_exceeded: false,
      spendings: [],
    },
    transportations: [],
    accommodation: {
      place: '',
      costs: 0,
      booked: false,
      link: '',
      latitude: 0,
      longitude: 0,
    },
    activities: [],
    placesToVisit: [],
    ...overrides,
  };
}

/**
 * Portugal, 1 to 7 May 2027: Lisbon (1-4 May, booked hotel, two places,
 * a spending on 2 May) and Lagos (4-7 May, stay not booked). Lagos is
 * reached by train on 4 May.
 */
export function sampleJourney(): Journey {
  const lisbon = stage({
    id: 1,
    title: 'Lisbon',
    accommodation: {
      place: 'Hotel Lisboa',
      costs: 300,
      booked: true,
      link: 'https://example.com/hotel',
      latitude: 38.71,
      longitude: -9.14,
    },
    transportations: [
      transportation(
        11,
        '01.05.2027 08:00',
        '01.05.2027 11:30',
        'Frankfurt',
        'Lisbon',
      ),
    ],
    activities: [
      {
        id: 21,
        name: 'Tram 28 ride',
        description: '',
        costs: 3,
        booked: false,
        place: 'Lisbon',
        latitude: undefined,
        longitude: undefined,
        link: '',
      },
    ],
    placesToVisit: [
      {
        id: 31,
        countryId: 1,
        name: 'Belem Tower',
        description: '',
        visited: true,
        favorite: false,
        latitude: 38.69,
        longitude: -9.22,
      },
      {
        id: 32,
        countryId: 1,
        name: 'Alfama',
        description: '',
        visited: false,
        favorite: false,
        latitude: 38.71,
        longitude: -9.13,
      },
      {
        id: 33,
        countryId: 1,
        name: 'LX Factory',
        description: '',
        visited: false,
        favorite: true,
        latitude: 38.7,
        longitude: -9.18,
      },
    ],
  });
  lisbon.costs.spendings = [
    {
      id: 41,
      name: 'Coffee',
      amount: 4,
      date: '02.05.2027',
      category: 'Dine out',
    },
    {
      id: 42,
      name: 'Museum',
      amount: 12,
      date: '02.05.2027',
      category: 'Other',
    },
  ];
  const lagos = stage({
    id: 2,
    title: 'Lagos',
    position: 2,
    scheduled_start_time: '04.05.2027',
    scheduled_end_time: '07.05.2027',
    accommodation: {
      place: 'Lagos Camping',
      costs: 120,
      booked: false,
      link: '',
      latitude: 37.1,
      longitude: -8.67,
    },
    transportations: [
      transportation(
        12,
        '04.05.2027 10:00',
        '04.05.2027 14:00',
        'Lisbon',
        'Lagos',
      ),
    ],
  });
  return {
    id: 7,
    name: 'Portugal Coast',
    description: '',
    scheduled_start_time: '01.05.2027',
    scheduled_end_time: '07.05.2027',
    duration_days: 7,
    stages: [lisbon, lagos],
    costs: {
      id: 7,
      budget: 2000,
      spent_money: 1300,
      money_exceeded: false,
      spendings: [],
    },
    countries: [],
  };
}
