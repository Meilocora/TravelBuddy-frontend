import { ReactElement } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { ColorScheme } from '../../models';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { GlobalStyles } from '../../constants/styles';

interface FilterSettingsProps {
  filter: 'current' | 'all';
  setFilter: (filter: 'current' | 'all') => void;
  /** Kept for callers; the chips look the same everywhere. */
  colorScheme?: ColorScheme;
}

const FilterSettings: React.FC<FilterSettingsProps> = ({
  filter,
  setFilter,
}): ReactElement => {
  return (
    <Animated.View
      style={styles.container}
      entering={FadeInUp}
      exiting={FadeOutUp}
    >
      <Pressable
        style={[styles.button, filter === 'current' && styles.activeButton]}
        onPress={() => setFilter('current')}
        accessibilityRole='button'
        accessibilityState={{ selected: filter === 'current' }}
      >
        <Text
          style={[
            styles.buttonText,
            filter === 'current' && styles.activeButtonText,
          ]}
        >
          Current Stages
        </Text>
      </Pressable>
      <Pressable
        style={[styles.button, filter === 'all' && styles.activeButton]}
        onPress={() => setFilter('all')}
        accessibilityRole='button'
        accessibilityState={{ selected: filter === 'all' }}
      >
        <Text
          style={[
            styles.buttonText,
            filter === 'all' && styles.activeButtonText,
          ]}
        >
          All Stages
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  button: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  activeButton: {
    backgroundColor: GlobalStyles.colors.ink,
  },
  buttonText: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  activeButtonText: {
    color: GlobalStyles.colors.surface,
  },
});

export default FilterSettings;
