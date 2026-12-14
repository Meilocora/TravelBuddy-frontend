import { ReactElement, useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { GlobalStyles } from '../../constants/styles';

const PLACEHOLDER_COUNT = 3;

interface SkeletonBlockProps {
  style?: StyleProp<ViewStyle>;
  shimmerStyle: object;
}

const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  style,
  shimmerStyle,
}): ReactElement => {
  return <Animated.View style={[styles.skeletonBase, style, shimmerStyle]} />;
};

const JourneysListSkeleton: React.FC = (): ReactElement => {
  const animation = useSharedValue(0);

  useEffect(() => {
    animation.value = withRepeat(
      withTiming(1, {
        duration: 1000,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
  }, [animation]);

  const shimmerStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(animation.value, [0, 1], [0.45, 1]),
    };
  });

  // Same layout as JourneysListElement, so nothing jumps when data arrives
  return (
    <View style={styles.container}>
      {Array.from({ length: PLACEHOLDER_COUNT }).map((_, index) => (
        <View key={index} style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <SkeletonBlock style={styles.title} shimmerStyle={shimmerStyle} />
              <SkeletonBlock style={styles.date} shimmerStyle={shimmerStyle} />
            </View>
            <SkeletonBlock style={styles.action} shimmerStyle={shimmerStyle} />
            <SkeletonBlock style={styles.action} shimmerStyle={shimmerStyle} />
          </View>

          <View style={styles.tiles}>
            {[0, 1, 2].map((tile) => (
              <SkeletonBlock
                key={tile}
                style={styles.tile}
                shimmerStyle={shimmerStyle}
              />
            ))}
          </View>

          <View style={styles.chips}>
            <SkeletonBlock style={styles.chip} shimmerStyle={shimmerStyle} />
            <SkeletonBlock
              style={[styles.chip, styles.chipShort]}
              shimmerStyle={shimmerStyle}
            />
          </View>

          <SkeletonBlock style={styles.progress} shimmerStyle={shimmerStyle} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    marginVertical: 8,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  headerText: {
    flex: 1,
    gap: 8,
  },
  title: {
    height: 18,
    width: '60%',
    borderRadius: GlobalStyles.radius.sm,
  },
  date: {
    height: 12,
    width: '45%',
    borderRadius: GlobalStyles.radius.sm,
  },
  action: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  tiles: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  tile: {
    flex: 1,
    height: 60,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  chips: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  chip: {
    width: 84,
    height: 26,
    borderRadius: GlobalStyles.radius.pill,
  },
  chipShort: {
    width: 64,
  },
  progress: {
    height: 6,
    marginTop: 14,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  skeletonBase: {
    backgroundColor: GlobalStyles.colors.line,
  },
});

export default JourneysListSkeleton;
