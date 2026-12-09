import { describe, expect, it } from '@jest/globals';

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

import { getMapPreview } from './location';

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
