import { describe, expect, it } from '@jest/globals';

// Importiere die Funktion, die eine bestimmte Anzahl von Farben generiert
import { generateColorsSet } from './generator';

/**
 * Diese Test-Gruppe überprüft generateColorsSet()
 * Diese Funktion generiert N Farben für Charts/Grafiken
 *
 * Beispiel:
 * generateColorsSet(3) sollte 3 verschiedene Farben zurückgeben
 */
describe('generator utilities - generateColorsSet', () => {
  /**
   * TEST 1: Richtige Anzahl von Farben
   */
  it('should generate the correct number of colors', () => {
    // Arrange
    const count = 5;

    // Act
    const colors = generateColorsSet(count);

    // Assert: Das Array sollte genau 5 Farben enthalten
    expect(colors).toHaveLength(5);
  });

  /**
   * TEST 2: Leere Liste bei 0
   */
  it('should return empty array when count is 0', () => {
    const colors = generateColorsSet(0);
    expect(colors).toHaveLength(0);
    expect(colors).toEqual([]);
  });

  /**
   * TEST 3: Eine Farbe
   */
  it('should handle single color request', () => {
    const colors = generateColorsSet(1);
    expect(colors).toHaveLength(1);
    expect(typeof colors[0]).toBe('string');
  });

  /**
   * TEST 4: Farben sollten Strings sein (Hex-Codes)
   */
  it('should return array of strings', () => {
    const colors = generateColorsSet(5);

    // Überprüfe, dass JEDE Farbe ein String ist
    colors.forEach((color) => {
      expect(typeof color).toBe('string');
    });
  });

  /**
   * TEST 5: Farben sollten gültige Hex-Codes sein
   * Gültige Hex-Codes sehen so aus: #FF5733 oder #f57c00
   */
  it('should return valid hex color codes', () => {
    const colors = generateColorsSet(5);

    // Regex für gültige Hex-Farben: # + 6 Hex-Ziffern
    // (0-9, a-f, A-F)
    const hexColorRegex = /^#([A-F0-9]{6}|[a-f0-9]{6})$/i;

    colors.forEach((color) => {
      expect(color).toMatch(hexColorRegex);
    });
  });

  /**
   * TEST 6: Farben sollten unterschiedlich sein
   * Man möchte nicht 5x die gleiche Farbe zurückbekommen!
   */
  it('should return different colors for different positions', () => {
    const colors = generateColorsSet(5);

    // Erstelle einen Set aus den Farben (Sets enthalten nur Unique-Werte)
    const uniqueColors = new Set(colors);

    // Wenn alle Farben unterschiedlich sind, sollte Set-Länge == Array-Länge sein
    expect(uniqueColors.size).toBe(colors.length);
  });

  /**
   * TEST 7: Große Anzahl testen
   * Die Funktion hat wahrscheinlich nur eine begrenzte Palette
   * (z.B. 10 oder 20 Farben max)
   */
  it('should handle large color counts', () => {
    const colors = generateColorsSet(100);

    // Sollte ein Array zurückgeben (auch wenn weniger als 100)
    expect(Array.isArray(colors)).toBe(true);
    expect(colors.length).toBeGreaterThan(0);

    // Alle sollten Strings sein
    colors.forEach((color) => {
      expect(typeof color).toBe('string');
    });
  });

  /**
   * TEST 8: Negative Zahlen
   * Was passiert, wenn man eine negative Zahl übergibt?
   * Das sollte fehlerbehandelt werden
   */
  it('should handle negative numbers gracefully', () => {
    // Die Funktion sollte nicht crashen
    // Wahrscheinlich: leeres Array zurückgeben
    const colors = generateColorsSet(-5);

    expect(Array.isArray(colors)).toBe(true);
    // Entweder leeres Array oder 0 Farben
    expect(colors.length).toBeLessThanOrEqual(0);
  });

  /**
   * TEST 9: Floating-Point Zahlen
   * Was passiert mit generateColorsSet(3.7)?
   */
  it('should handle decimal numbers', () => {
    // Wahrscheinlich wird aufgerundet oder abgerundet
    const colors = generateColorsSet(3.7);

    // Sollte ein Array zurückgeben (nicht crashen)
    expect(Array.isArray(colors)).toBe(true);
    // Länge sollte 3 oder 4 sein (je nach Implementierung)
    expect(colors.length).toBeGreaterThanOrEqual(3);
    expect(colors.length).toBeLessThanOrEqual(4);
  });

  /**
   * TEST 10: Konsistenz
   * Wenn du zweimal generateColorsSet(5) aufrufst,
   * solltest du die gleiche Palette bekommen?
   * (Das hängt von der Implementierung ab)
   */
  it('should be deterministic (same input -> same output)', () => {
    const colors1 = generateColorsSet(5);
    const colors2 = generateColorsSet(5);

    // Sollten gleich sein, wenn die Funktion deterministisch ist
    expect(colors1).toEqual(colors2);
  });
});
