import { describe, expect, it, jest } from '@jest/globals';

/**
 * WICHTIG: Firebase verursacht Import-Fehler bei Tests, weil es ESM-Module verwendet
 * Wir mocken daher alle Firebase-Module, bevor wir andere Funktionen importieren
 */
jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => []),
}));

jest.mock('firebase/auth', () => ({
  initializeAuth: jest.fn(),
  getAuth: jest.fn(),
}));

jest.mock('firebase/storage', () => ({
  getStorage: jest.fn(),
}));

import {
  addColor,
  getFocusLocations,
  getMapLocationsFromJourney,
  getMapLocationsFromStage,
  getMapPreview,
} from './location';
import { Journey, LocationType, Stage, Transportation } from '../models';

/**
 * Diese Tests überprüfen die getMapPreview() Funktion
 *
 * getMapPreview() nimmt Koordinaten (Breitengrad, Längengrad)
 * und gibt die URL zu einem Google Maps Static API Bild zurück
 *
 * Beispiel:
 * getMapPreview({ latitude: 51.5074, longitude: -0.1278 })
 * -> "https://maps.googleapis.com/maps/api/staticmap?center=51.5074,-0.1278&..."
 */
describe('location utilities - getMapPreview', () => {
  /**
   * TEST 1: Sollte einen gültigen String zurückgeben
   */
  it('should return a string URL', () => {
    const location = { latitude: 51.5074, longitude: -0.1278 };
    const result = getMapPreview(location);

    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  /**
   * TEST 2: Die URL sollte ein Map-Service sein (Google Maps)
   */
  it('should return a Google Maps URL', () => {
    const location = { latitude: 51.5074, longitude: -0.1278 };
    const result = getMapPreview(location);

    // Sollte mit https beginnen
    expect(result).toMatch(/^https:\/\//);
    // Sollte Google Maps enthalten
    expect(result).toContain('maps.googleapis.com');
    expect(result).toContain('staticmap');
  });

  /**
   * TEST 3: Die URL sollte die übergebenen Koordinaten enthalten
   */
  it('should include latitude and longitude in URL', () => {
    const location = { latitude: 51.5074, longitude: -0.1278 };
    const result = getMapPreview(location);

    expect(result).toContain('51.5074');
    expect(result).toContain('-0.1278');
    // Sollte als center= und markers= Parameter dabei sein
    expect(result).toContain('center=');
    expect(result).toContain('markers=');
  });

  /**
   * TEST 4: Verschiedene Koordinaten sollten unterschiedliche URLs geben
   */
  it('should produce different URLs for different locations', () => {
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const paris = { latitude: 48.8566, longitude: 2.3522 };

    const url1 = getMapPreview(london);
    const url2 = getMapPreview(paris);

    expect(url1).not.toBe(url2);
  });

  /**
   * TEST 5: Positive und negative Koordinaten
   */
  it('should handle positive and negative coordinates', () => {
    const locations = [
      { latitude: 35.6762, longitude: 139.6503 }, // Tokyo
      { latitude: -33.8688, longitude: 151.2093 }, // Sydney
      { latitude: 40.7128, longitude: -74.006 }, // New York
    ];

    locations.forEach((location) => {
      const result = getMapPreview(location);

      expect(typeof result).toBe('string');
      expect(result).toContain('maps.googleapis.com');
    });
  });

  /**
   * TEST 6: Parameter überprüfen
   */
  it('should include required map parameters', () => {
    const location = { latitude: 51.5074, longitude: -0.1278 };
    const result = getMapPreview(location);

    // Wichtige Parameter für Google Maps Static API
    expect(result).toContain('size='); // Bildgröße
    expect(result).toContain('zoom='); // Zoom-Level
    expect(result).toContain('maptype='); // Kartentyp
    expect(result).toContain('key='); // API-Key
  });

  /**
   * TEST 7: URL sollte keine Leerzeichen enthalten
   */
  it('should not contain spaces in URL', () => {
    const location = { latitude: 51.5074, longitude: -0.1278 };
    const result = getMapPreview(location);

    expect(result).not.toContain(' ');
  });

  /**
   * TEST 8: Äquator und Pole testen
   */
  it('should handle extreme coordinates', () => {
    const extremes = [
      { latitude: 0, longitude: 0 }, // Äquator
      { latitude: 90, longitude: 0 }, // Nordpol
      { latitude: -90, longitude: 0 }, // Südpol
      { latitude: 0, longitude: 180 }, // Datumslinie
      { latitude: 0, longitude: -180 }, // Datumslinie
    ];

    extremes.forEach((location) => {
      const result = getMapPreview(location);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });
});

function createTransportation(id: number, start: string): Transportation {
  return {
    id,
    type: 'Train',
    start_time: start,
    start_time_offset: '1',
    arrival_time: start,
    arrival_time_offset: '1',
    place_of_departure: `Departure ${id}`,
    departure_latitude: 50,
    departure_longitude: 8,
    place_of_arrival: `Arrival ${id}`,
    arrival_latitude: 51,
    arrival_longitude: 9,
    transportation_costs: 10,
  };
}

function createStage(id: number, countryName: string): Stage {
  return {
    id,
    title: `Stage ${id}`,
    country: { id, name: countryName },
    position: id,
    scheduled_start_time: '01.01.2099',
    scheduled_end_time: '02.01.2099',
    duration_days: 2,
    costs: { budget: 0, spent_money: 0 },
    accommodation: {
      place: 'Hotel',
      costs: 0,
      booked: false,
      link: '',
      latitude: 52,
      longitude: 10,
    },
    transportations: [
      createTransportation(id * 10 + 1, '31.12.2098 10:00'),
      createTransportation(id * 10 + 2, '01.01.2099 10:00'),
    ],
    activities: [],
    placesToVisit: [],
  } as unknown as Stage;
}

describe('location utilities - stages', () => {
  it('creates departure and arrival locations for every transportation of a stage', () => {
    const locations = getMapLocationsFromStage(
      createStage(1, 'Portugal'),
      true,
    )!;

    const transportLocations = locations.filter(
      (location) =>
        location.locationType === LocationType.transportation_departure ||
        location.locationType === LocationType.transportation_arrival,
    );
    expect(transportLocations).toHaveLength(4);
    // Transportation locations carry the transportation's id
    expect(transportLocations.map((location) => location.id)).toEqual([
      11, 11, 12, 12,
    ]);
    expect(
      locations.every((location) => location.stageName === 'Stage 1'),
    ).toBe(true);
    expect(
      locations.some(
        (location) => location.locationType === LocationType.accommodation,
      ),
    ).toBe(true);
  });

  it('groups the journey locations by the country of their stage', () => {
    const journey = {
      stages: [createStage(1, 'Portugal'), createStage(2, 'Spain')],
    } as unknown as Journey;

    const locations = addColor(
      getMapLocationsFromJourney(journey, true)!,
      'Journey',
    );

    const colorOf = (country: string) =>
      new Set(
        locations
          .filter((location) => location.belonging === country)
          .map((location) => location.color),
      );
    expect(colorOf('Portugal').size).toBe(1);
    expect(colorOf('Spain').size).toBe(1);
    expect([...colorOf('Portugal')][0]).not.toEqual([...colorOf('Spain')][0]);
  });

  it('returns undefined for a journey without stages', () => {
    expect(
      getMapLocationsFromJourney({ stages: [] } as unknown as Journey, true),
    ).toBeUndefined();
  });
});

describe('location utilities - getFocusLocations', () => {
  function pastStage(): Stage {
    return {
      ...createStage(1, 'Portugal'),
      scheduled_start_time: '01.01.2020',
      scheduled_end_time: '02.01.2020',
      transportations: [createTransportation(11, '01.01.2020 10:00')],
    } as Stage;
  }

  it('frames stays and leaves out transportation points', () => {
    const locations = getMapLocationsFromStage(
      createStage(1, 'Portugal'),
      true,
    )!;

    const focus = getFocusLocations(locations);

    expect(focus.map((location) => location.locationType)).toEqual([
      LocationType.accommodation,
    ]);
  });

  it('falls back to the hidden past locations when nothing upcoming is left', () => {
    const journey = { stages: [pastStage()] } as unknown as Journey;
    const upcoming = getMapLocationsFromJourney(journey, false);
    const all = getMapLocationsFromJourney(journey, true);

    expect(upcoming).toEqual([]);
    expect(getFocusLocations(upcoming, all).map((l) => l.data.name)).toEqual([
      'Hotel',
    ]);
  });

  it('uses transportation points if a list has nothing else', () => {
    const stage = {
      ...createStage(1, 'Portugal'),
      accommodation: undefined,
    } as unknown as Stage;

    const focus = getFocusLocations(getMapLocationsFromStage(stage, true));

    expect(focus).toHaveLength(4);
  });

  it('skips locations without coordinates and returns an empty list if none are left', () => {
    const stage = {
      ...createStage(1, 'Portugal'),
      accommodation: undefined,
      transportations: [
        {
          ...createTransportation(11, '01.01.2099 10:00'),
          departure_latitude: null,
          departure_longitude: null,
          arrival_latitude: null,
          arrival_longitude: null,
        },
      ],
    } as unknown as Stage;

    expect(
      getFocusLocations(getMapLocationsFromStage(stage, true), undefined),
    ).toEqual([]);
  });
});
