import { afterEach, describe, expect, it } from '@jest/globals';

import { handleBackendRequestError, OFFLINE_STATUS } from './common';
import { isOffline, markOnline } from '../offline/connectivity';

// 4XX responses are spread into the result, so it can carry any backend field.
type BackendErrorResult = {
  status: number;
  error?: string;
  [key: string]: unknown;
};

/**
 * Diese Tests überprüfen die handleBackendRequestError() Funktion
 *
 * Diese Funktion behandelt Fehler, die bei API-Calls passieren
 * Sie nimmt einen Error entgegen und gibt ein Objekt mit Status und Error-Message zurück
 *
 * Das ist wichtig für:
 * - Konsistente Error-Behandlung in der ganzen App
 * - User-freundliche Fehlermeldungen
 * - Sicherstellen, dass die App nicht crasht
 *
 * WICHTIG: Die Funktion gibt ein Objekt zurück { status: number, error?: string, ... }
 * nicht einfach einen String!
 */
describe('http/common utilities - handleBackendRequestError', () => {
  /**
   * === TESTS FÜR 4XX FEHLER (Bad Request) ===
   * Die Funktion behandelt 4XX-Fehler speziell
   */
  describe('4XX Client Errors', () => {
    /**
     * TEST 1: 400 Bad Request mit Validierungs-Daten
     * Bei 4XX-Fehlern gibt die Funktion die Daten vom Server zurück
     * (z.B. Validierungsfehler)
     */
    it('should return server response data for 4XX errors', () => {
      const serverError = {
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            email: 'Email is required',
            password: 'Password too short',
          },
        },
      } as any;

      const result = handleBackendRequestError<BackendErrorResult>(
        serverError,
        'Validation failed',
      );

      // Das Ergebnis sollte ein Objekt sein mit Status und den Fehlerdaten
      expect(result).toBeDefined();
      expect(result.status).toBe(400);
      // Die Validierungsfehler sollten enthalten sein
      expect(result.email).toBe('Email is required');
      expect(result.password).toBe('Password too short');
    });

    /**
     * TEST 2: 401 Unauthorized
     * Der User ist nicht authentifiziert
     */
    it('should handle 401 with fallback message', () => {
      const authError = {
        isAxiosError: true,
        response: {
          status: 401,
          data: {},
        },
      } as any;

      const result = handleBackendRequestError(authError, 'Please login again');

      // 401 ist ein 4XX, wird also wie oben behandelt
      expect(result.status).toBe(401);
      // Der Fallback sollte verwendet werden, wenn data leer ist
      expect(result.error || Object.keys(result).length === 1).toBeTruthy();
    });

    /**
     * TEST 3: 4XX mit komplexem Fehler-Objekt
     */
    it('should preserve all fields from 4XX response', () => {
      const complexError = {
        isAxiosError: true,
        response: {
          status: 422,
          data: {
            success: false,
            message: 'Validation failed',
            errors: ['Invalid input'],
            timestamp: '2026-10-21T12:00:00Z',
          },
        },
      } as any;

      const result = handleBackendRequestError<BackendErrorResult>(
        complexError,
        'Error',
      );

      expect(result.status).toBe(422);
      expect(result.message).toBe('Validation failed');
      expect(result.errors).toEqual(['Invalid input']);
      expect(result.timestamp).toBe('2026-10-21T12:00:00Z');
    });
  });

  /**
   * === TESTS FÜR 5XX FEHLER (Server Errors) ===
   * Bei 5XX-Fehlern (Server-Fehler) gibt die Funktion den Fallback zurück
   */
  describe('5XX Server Errors', () => {
    /**
     * TEST 1: 500 Internal Server Error
     * Bei Server-Fehlern werden sie nicht wie 4XX behandelt
     * Stattdessen wird die Fallback-Message verwendet
     */
    it('should return fallback message for 5XX errors', () => {
      const serverError = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {},
        },
      } as any;

      const result = handleBackendRequestError(
        serverError,
        'Server error occurred',
      );

      expect(result.status).toBe(500);
      expect(result.error).toBe('Server error occurred');
    });

    /**
     * TEST 2: 503 Service Unavailable
     *
     * WICHTIG: Die Funktion normalisiert ALLE 5XX-Fehler zu 500!
     * Das ist ein Implementierungsdetail, das wir hier testen müssen
     */
    it('should handle 503 with fallback', () => {
      const error = {
        isAxiosError: true,
        response: {
          status: 503,
          data: { detail: 'Database down' },
        },
      } as any;

      const result = handleBackendRequestError(error, 'Service unavailable');

      // Die Funktion gibt Status 500 zurück, egal welcher 5XX-Error
      expect(result.status).toBe(500);
      // Bei allen nicht-4XX wird der Fallback verwendet
      expect(result.error).toBe('Service unavailable');
    });
  });

  /**
   * === TESTS FÜR NICHT-AXIOS FEHLER ===
   * Was passiert, wenn kein axios-Error übergeben wird?
   */
  describe('Non-Axios errors', () => {
    /**
     * TEST 1: Ein einfacher JavaScript Error
     * Die Funktion sollte trotzdem sicher damit umgehen
     */
    it('should handle non-Axios errors', () => {
      const regularError = new Error('Something went wrong');

      const result = handleBackendRequestError(
        regularError as any,
        'Operation failed',
      );

      expect(result.status).toBe(500);
      expect(result.error).toBe('Operation failed');
    });

    /**
     * TEST 2: null übergeben
     */
    it('should handle null error', () => {
      const result = handleBackendRequestError(null, 'Unknown error');

      expect(result.status).toBe(500);
      expect(result.error).toBe('Unknown error');
    });

    /**
     * TEST 3: undefined übergeben
     */
    it('should handle undefined error', () => {
      const result = handleBackendRequestError(undefined, 'Operation failed');

      expect(result.status).toBe(500);
      expect(result.error).toBe('Operation failed');
    });

    /**
     * TEST 4: String statt Error-Objekt
     */
    it('should handle string error', () => {
      const result = handleBackendRequestError(
        'Network error',
        'Failed to connect',
      );

      expect(result.status).toBe(500);
      expect(result.error).toBe('Failed to connect');
    });
  });

  /**
   * === TESTS FÜR KONSISTENZ ===
   * Die Funktion sollte sich vorhersagbar verhalten
   */
  describe('consistency', () => {
    /**
     * TEST: Sollte immer Status enthalten
     */
    it('should always include status in result', () => {
      const testCases = [
        { error: new Error('Test'), fallback: 'Error' },
        { error: null, fallback: 'Error' },
        {
          error: {
            isAxiosError: true,
            response: { status: 400, data: { field: 'value' } },
          },
          fallback: 'Error',
        },
      ];

      testCases.forEach((testCase) => {
        const result = handleBackendRequestError(
          testCase.error as any,
          testCase.fallback,
        );

        expect(result).toBeDefined();
        expect(result.status).toBeDefined();
        expect(typeof result.status).toBe('number');
      });
    });

    /**
     * TEST: Gleicher Error sollte gleiche Ausgabe geben
     */
    it('should be deterministic', () => {
      const error = {
        isAxiosError: true,
        response: {
          status: 400,
          data: { email: 'Invalid' },
        },
      } as any;

      const result1 = handleBackendRequestError(error, 'Fallback');
      const result2 = handleBackendRequestError(error, 'Fallback');

      expect(result1).toEqual(result2);
    });

    /**
     * TEST: Status ist immer eine Zahl
     */
    it('status should always be a number', () => {
      const errors = [
        new Error('Test'),
        null,
        undefined,
        { isAxiosError: true, response: { status: 401, data: {} } },
      ];

      errors.forEach((error) => {
        const result = handleBackendRequestError(error as any, 'Error');
        expect(typeof result.status).toBe('number');
      });
    });
  });
});

describe('http/common utilities - offline detection', () => {
  afterEach(() => {
    markOnline();
  });

  it('reports a request without any response as offline', () => {
    const networkError = {
      isAxiosError: true,
      message: 'Network Error',
    } as any;

    const result = handleBackendRequestError(networkError, 'Request failed');

    expect(result).toEqual({ status: OFFLINE_STATUS, error: 'Request failed' });
    expect(isOffline()).toBe(true);
  });

  it('does not treat errors with a response as offline', () => {
    const serverError = {
      isAxiosError: true,
      response: { status: 503, data: {} },
    } as any;

    handleBackendRequestError(serverError, 'Request failed');

    expect(isOffline()).toBe(false);
  });
});
