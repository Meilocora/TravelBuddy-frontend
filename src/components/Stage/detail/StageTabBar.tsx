import { ReactElement, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { GlobalStyles } from '../../../constants/styles';

export interface StageTabInfo {
  label: string;
  count: number;
}

interface StageTabBarProps {
  tabs: StageTabInfo[];
  activeIndex: number;
  /** Horizontal offset of the pager below: the highlight follows the swipe. */
  scrollX: SharedValue<number>;
  pageWidth: number;
  onPress: (index: number) => void;
}

const PADDING = 4;

/** Tabs that show how many entries each part holds. */
const StageTabBar: React.FC<StageTabBarProps> = ({
  tabs,
  activeIndex,
  scrollX,
  pageWidth,
  onPress,
}): ReactElement => {
  const [trackWidth, setTrackWidth] = useState(0);
  const segmentWidth = trackWidth / tabs.length;

  const indicatorStyle = useAnimatedStyle(() => {
    const last = tabs.length - 1;
    const x =
      pageWidth > 0
        ? interpolate(
            scrollX.value,
            [0, pageWidth * last],
            [0, segmentWidth * last],
            Extrapolation.CLAMP,
          )
        : activeIndex * segmentWidth;
    return { transform: [{ translateX: x }] };
  });

  function handleLayout(event: LayoutChangeEvent) {
    setTrackWidth(event.nativeEvent.layout.width - PADDING * 2);
  }

  return (
    <View style={styles.track} onLayout={handleLayout} accessibilityRole='tablist'>
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents='none'
          style={[styles.indicator, { width: segmentWidth }, indicatorStyle]}
        />
      )}
      {tabs.map((tab, index) => {
        const isActive = index === activeIndex;
        return (
          <Pressable
            key={tab.label}
            onPress={() => onPress(index)}
            accessibilityRole='tab'
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${tab.label}, ${tab.count}`}
            style={styles.tab}
          >
            <Text style={[styles.count, isActive && styles.countActive]}>
              {tab.count}
            </Text>
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: PADDING,
    borderRadius: GlobalStyles.radius.md + 2,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  indicator: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: 11,
    backgroundColor: GlobalStyles.colors.surface,
    shadowColor: GlobalStyles.colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    fontSize: 17,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  countActive: {
    color: GlobalStyles.colors.primary,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  labelActive: {
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
});

export default StageTabBar;
