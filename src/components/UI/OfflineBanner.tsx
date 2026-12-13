import React, { ReactElement, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlobalStyles } from '../../constants/styles';
import { loadFromCache } from '../../utils/offline/cache';
import { useIsOffline } from '../../utils/offline/connectivity';

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

/** e.g. "12.12.2026, 14:30" */
export function formatSavedAt(timestamp: number): string {
  const date = new Date(timestamp);
  return (
    `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}, ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/**
 * Shown while the backend cannot be reached: the app then shows the data it
 * loaded last, and changes cannot be saved.
 */
const OfflineBanner: React.FC = (): ReactElement | null => {
  const offline = useIsOffline();
  const [savedAt, setSavedAt] = useState<number | undefined>();

  useEffect(() => {
    if (!offline) {
      return;
    }
    let cancelled = false;
    loadFromCache('journeys').then((cached) => {
      if (!cancelled) {
        setSavedAt(cached?.savedAt);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [offline]);

  if (!offline) {
    return null;
  }

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        {savedAt
          ? `Offline · data from ${formatSavedAt(savedAt)} · changes need internet`
          : 'Offline · changes need internet'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: GlobalStyles.colors.grayDark,
  },
  text: {
    color: GlobalStyles.colors.graySoft,
    fontSize: 13,
    textAlign: 'center',
  },
});

export default OfflineBanner;
