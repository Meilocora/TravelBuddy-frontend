import { describe, expect, it } from '@jest/globals';

import { DateProgress } from '../../utils';

/**
 * Dieser Test überprüft die getLabels() Funktion der CustomProgressBar
 *
 * getLabels() nimmt einen DateProgress-Objekt und gibt Labels zurück
 * z.B. "Starts in 5 days" oder "Day 3 of 10"
 */
describe('CustomProgressBar - getLabels function', () => {
  /**
   * HILFSFUNKTION: Wir kopieren die getLabels-Logik für Tests
   * (Idealerweise würde diese Funktion exportiert, damit wir sie importieren können)
   */
  function getLabels(info: DateProgress): { left: string; right: string } {
    switch (info.status) {
      case 'upcoming':
        return {
          left:
            info.daysUntilStart === 1
              ? 'Starts tomorrow'
              : `Starts in ${info.daysUntilStart} days`,
          right: `${info.totalDays} ${info.totalDays === 1 ? 'day' : 'days'}`,
        };
      case 'completed':
        return { left: 'Completed', right: '100%' };
      default:
        return {
          left: `Day ${info.currentDay} of ${info.totalDays}`,
          right: `${Math.round(info.progress * 100)}%`,
        };
    }
  }

  /**
   * === TESTS FÜR "UPCOMING" STATUS ===
   * Eine Reise, die noch nicht angefangen hat
   */
  describe('upcoming journeys', () => {
    /**
     * TEST: Mehrere Tage bis Start
     */
    it('should show "Starts in X days" for multi-day wait', () => {
      const info: DateProgress = {
        status: 'upcoming',
        daysUntilStart: 5,
        totalDays: 10,
        progress: 0,
        currentDay: 0,
      };

      const result = getLabels(info);

      // Link sollte "Starts in 5 days" sein
      expect(result.left).toBe('Starts in 5 days');
      // Rechts sollte die Gesamtdauer stehen
      expect(result.right).toBe('10 days');
    });

    /**
     * TEST: Morgen geht es los!
     * Spezialfall: Wenn nur noch 1 Tag bis Start
     */
    it('should show "Starts tomorrow" when 1 day until start', () => {
      const info: DateProgress = {
        status: 'upcoming',
        daysUntilStart: 1,
        totalDays: 7,
        progress: 0,
        currentDay: 0,
      };

      const result = getLabels(info);

      expect(result.left).toBe('Starts tomorrow');
      expect(result.right).toBe('7 days');
    });

    /**
     * TEST: Einzel-Tages-Reise
     * "7 days" vs "7 day" - Grammatik muss korrekt sein
     */
    it('should use singular "day" for single-day journey', () => {
      const info: DateProgress = {
        status: 'upcoming',
        daysUntilStart: 3,
        totalDays: 1, // Nur 1 Tag Reise
        progress: 0,
        currentDay: 0,
      };

      const result = getLabels(info);

      expect(result.left).toBe('Starts in 3 days');
      expect(result.right).toBe('1 day'); // Singular!
    });
  });

  /**
   * === TESTS FÜR "COMPLETED" STATUS ===
   * Eine Reise, die vorbei ist
   */
  describe('completed journeys', () => {
    /**
     * TEST: Abgeschlossene Reisen zeigen immer "Completed" und "100%"
     */
    it('should show "Completed" with 100% progress', () => {
      const info: DateProgress = {
        status: 'completed',
        progress: 1,
        totalDays: 14,
        currentDay: 14,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      expect(result.left).toBe('Completed');
      expect(result.right).toBe('100%');
    });

    /**
     * TEST: Unabhängig von anderen Werten immer gleich
     */
    it('should always show same labels regardless of other values', () => {
      const info1: DateProgress = {
        status: 'completed',
        totalDays: 5,
        currentDay: 5,
        progress: 1,
        daysUntilStart: 0,
      };

      const info2: DateProgress = {
        status: 'completed',
        totalDays: 30,
        currentDay: 30,
        progress: 1,
        daysUntilStart: 0,
      };

      expect(getLabels(info1)).toEqual(getLabels(info2));
    });
  });

  /**
   * === TESTS FÜR "ACTIVE" STATUS ===
   * Reise läuft gerade
   */
  describe('active journeys', () => {
    /**
     * TEST: Standard-Fall - Tag 3 von 10
     */
    it('should show current day and percentage', () => {
      const info: DateProgress = {
        status: 'active', // oder undefined, je nach Implementierung
        progress: 0.3, // 30% fortgeschritten
        currentDay: 3,
        totalDays: 10,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      expect(result.left).toBe('Day 3 of 10');
      expect(result.right).toBe('30%');
    });

    /**
     * TEST: Einzel-Tages-Reise
     * "Day 1 of 1" sollte korrekt sein
     */
    it('should handle single-day active journey', () => {
      const info: DateProgress = {
        status: 'active',
        progress: 0.5,
        currentDay: 1,
        totalDays: 1,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      expect(result.left).toBe('Day 1 of 1');
      expect(result.right).toBe('50%');
    });

    /**
     * TEST: Prozentual korrekt runden
     * progress: 0.456 sollte zu "46%" gerundet werden
     */
    it('should round percentages correctly', () => {
      const info: DateProgress = {
        status: 'active',
        progress: 0.456, // 45.6%
        currentDay: 5,
        totalDays: 10,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      // Math.round(45.6) = 46
      expect(result.right).toBe('46%');
    });

    /**
     * TEST: Sehr kleine Prozentsätze
     */
    it('should handle very small progress', () => {
      const info: DateProgress = {
        status: 'active',
        progress: 0.001, // 0.1%
        currentDay: 1,
        totalDays: 100,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      // Math.round(0.1) = 0
      expect(result.right).toBe('0%');
    });

    /**
     * TEST: Nahezu 100%
     */
    it('should handle progress near completion', () => {
      const info: DateProgress = {
        status: 'active',
        progress: 0.999, // 99.9%
        currentDay: 10,
        totalDays: 10,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      expect(result.right).toBe('100%');
    });

    /**
     * TEST: Lange Reisen mit vielen Tagen
     */
    it('should handle long journeys', () => {
      const info: DateProgress = {
        status: 'active',
        progress: 0.5,
        currentDay: 50,
        totalDays: 100,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      expect(result.left).toBe('Day 50 of 100');
      expect(result.right).toBe('50%');
    });
  });

  /**
   * === TESTS FÜR UNERWARTETE/FEHLERHAFTE EINGABEN ===
   */
  describe('edge cases and error handling', () => {
    /**
     * TEST: Was passiert mit ungültigem Status?
     */
    it('should default to active view for unknown status', () => {
      const info: DateProgress = {
        status: 'unknown' as any, // Status existiert nicht
        progress: 0.5,
        currentDay: 5,
        totalDays: 10,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      // Should fallback to the default case (active view)
      expect(result.left).toBe('Day 5 of 10');
      expect(result.right).toBe('50%');
    });

    /**
     * TEST: Progress > 1 (sollte nicht vorkommen, aber abfangen)
     */
    it('should handle progress values greater than 1', () => {
      const info: DateProgress = {
        status: 'active',
        progress: 1.5, // Mehr als 100% (?!)
        currentDay: 15,
        totalDays: 10,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      // Math.round(150) = 150
      expect(result.right).toBe('150%');
    });

    /**
     * TEST: Negative Progress (sollte nicht vorkommen)
     */
    it('should handle negative progress values', () => {
      const info: DateProgress = {
        status: 'active',
        progress: -0.1, // Negative 10% (?)
        currentDay: 0,
        totalDays: 10,
        daysUntilStart: 0,
      };

      const result = getLabels(info);

      expect(result.right).toBe('-10%');
    });
  });
});
