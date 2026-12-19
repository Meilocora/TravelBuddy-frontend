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

// Importiere die Funktionen, die du testen möchtest
import {
  calculateCoveredDays,
  calculateDatesForStage,
  calculateMaxDurationDaysForStage,
} from './durations';
import { Journey } from '../models';

/**
 * HILFSFUNKTION: Erstelle eine Test-Journey mit Beispiel-Daten
 */
function createTestJourney(): Journey {
  return {
    name: 'Test Journey',
    scheduled_start_time: '01.10.2026',
    scheduled_end_time: '10.10.2026',
    countries: [],
    costs: { budget: 0, spent_money: 0 },
    duration_days: 10,
    stages: [
      {
        id: 1,
        title: 'Stage 1',
        position: 1,
        scheduled_start_time: '01.10.2026',
        scheduled_end_time: '05.10.2026',
        country: { name: 'Germany' },
        costs: { budget: 0, spent_money: 0 },
        transportations: [],
        duration_days: 5,
      },
    ],
  } as unknown as Journey;
}

describe('durations utilities', () => {
  /**
   * TEST 1: Erste Stage berechnen
   * Position 1 = Erste Stage, sollte mit Journey-Start beginnen
   */
  it('should calculate dates for first stage', () => {
    const journey = createTestJourney();

    // Berechne: Erste Stage mit 5 Tagen Dauer
    const [startDate, endDate, durationExceeded] = calculateDatesForStage(
      journey,
      5, // 5 Tage Dauer
      1, // Position 1 (erste Stage)
      undefined, // Nicht im Bearbeitungs-Modus
    );

    // Sollte mit Journey-Start beginnen
    expect(startDate).toBe('01.10.2026');
    // Nach 5 Tagen endet es am 5.10.2026
    expect(endDate).toBe('05.10.2026');
    // Sollte nicht über die Dauer hinausgehen
    expect(durationExceeded).toBe(false);
  });

  /**
   * TEST 2: Zweite Stage direkt nach der ersten
   * Position 2 = Nach der ersten Stage
   */
  it('should calculate dates for second stage', () => {
    const journey = createTestJourney();

    // Zweite Stage mit 3 Tagen Dauer (beginnt am Abreisetag von Stage 1, dem 05.10.)
    const [startDate, endDate, durationExceeded] = calculateDatesForStage(
      journey,
      3, // 3 Tage
      2, // Position 2
      undefined,
    );

    // Reisetag wird geteilt: Anreise am Abreisetag von Stage 1
    expect(startDate).toBe('05.10.2026');
    // 3 Tage: 05.10. bis 07.10.
    expect(endDate).toBe('07.10.2026');
  });

  /**
   * TEST 3: Stage mit nur 1 Tag
   */
  it('should handle single-day duration', () => {
    const journey = createTestJourney();

    const [startDate, endDate] = calculateDatesForStage(
      journey,
      1, // Nur 1 Tag
      1,
      undefined,
    );

    expect(startDate).toBe('01.10.2026');
    expect(endDate).toBe('01.10.2026'); // Start und Ende gleich
  });

  /**
   * TEST 4: Rückgabetyp überprüfen
   * Die Funktion gibt ein Tuple/Array mit 3 Elementen zurück
   */
  it('should return array with three elements', () => {
    const journey = createTestJourney();
    const result = calculateDatesForStage(journey, 5, 1, undefined);

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(3);
    expect(typeof result[0]).toBe('string'); // startDate
    expect(typeof result[1]).toBe('string'); // endDate
    expect(typeof result[2]).toBe('boolean'); // durationExceeded
  });

  it('should flag a stage that exceeds the remaining journey duration', () => {
    const journey = createTestJourney();

    const [, , durationExceeded] = calculateDatesForStage(
      journey,
      7, // 5 + 7 Tage mit einem geteilten Reisetag = 11 Tage > 10 Tage
      2,
      undefined,
    );

    expect(durationExceeded).toBe(true);
  });

  it('should accept a stage that fills the journey sharing the travel day', () => {
    const journey = createTestJourney();

    // 5 + 6 Tage mit einem geteilten Reisetag = genau 10 Tage
    const [, endDate, durationExceeded] = calculateDatesForStage(
      journey,
      6,
      2,
      undefined,
    );

    expect(endDate).toBe('10.10.2026');
    expect(durationExceeded).toBe(false);
  });

  it('should count shared travel days only once', () => {
    expect(calculateCoveredDays([])).toBe(0);
    expect(calculateCoveredDays([5])).toBe(5);
    expect(calculateCoveredDays([5, 6])).toBe(10);
    expect(calculateCoveredDays([2, 1, 1])).toBe(2);
  });

  it('should ignore the edited stage when checking the duration', () => {
    const journey = createTestJourney();

    const [, , durationExceeded] = calculateDatesForStage(journey, 10, 1, 1);

    expect(durationExceeded).toBe(false);
  });

  it('should calculate the remaining days of the journey', () => {
    const journey = createTestJourney();

    // Stage 1 belegt den 01.–05.10.; eine neue Stage kann vom 05. bis 10.10. dauern
    expect(calculateMaxDurationDaysForStage(journey)).toBe(6);
    expect(calculateMaxDurationDaysForStage(journey, 1)).toBe(10);
    expect(calculateMaxDurationDaysForStage(undefined)).toBe(0);
  });
});
