import { ReactElement, useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { GlobalStyles } from '../../constants/styles';
import { Motion } from '../../constants/motion';

const PILL_INSET = 8;

/**
 * Bottom tab bar whose highlight springs to the selected tab.
 * Routes with a custom tabBarButton are hidden; the bar disappears while
 * the focused route sets tabBarStyle: { display: 'none' }.
 */
const AnimatedTabBar = ({
  state,
  descriptors,
  navigation,
  insets,
}: BottomTabBarProps): ReactElement | null => {
  const [barWidth, setBarWidth] = useState(0);

  const visibleRoutes = state.routes.filter(
    (route) => !descriptors[route.key].options.tabBarButton,
  );
  const focusedRoute = state.routes[state.index];
  const focusedIndex = visibleRoutes.findIndex(
    (route) => route.key === focusedRoute.key,
  );
  const itemWidth =
    visibleRoutes.length > 0 ? barWidth / visibleRoutes.length : 0;

  const pillX = useSharedValue(0);
  const pillOpacity = useSharedValue(0);

  useEffect(() => {
    if (itemWidth === 0) {
      return;
    }
    if (focusedIndex < 0) {
      pillOpacity.value = withTiming(0, { duration: Motion.duration.fast });
      return;
    }
    const target = focusedIndex * itemWidth;
    if (pillOpacity.value === 0) {
      // First appearance: no slide in from the left edge
      pillX.value = target;
    } else {
      pillX.value = withSpring(target, Motion.spring);
    }
    pillOpacity.value = withTiming(1, { duration: Motion.duration.fast });
  }, [focusedIndex, itemWidth]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateX: pillX.value }],
  }));

  const focusedStyle = descriptors[focusedRoute.key].options.tabBarStyle as
    | { display?: string }
    | undefined;
  if (focusedStyle?.display === 'none') {
    return null;
  }

  function handleLayout(event: LayoutChangeEvent) {
    setBarWidth(event.nativeEvent.layout.width);
  }

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.items} onLayout={handleLayout}>
        {itemWidth > 0 && (
          <Animated.View
            pointerEvents='none'
            style={[
              styles.pill,
              { width: itemWidth - PILL_INSET * 2 },
              pillStyle,
            ]}
          />
        )}
        {visibleRoutes.map((route) => {
          const { options } = descriptors[route.key];
          const isFocused = route.key === focusedRoute.key;
          const color = isFocused
            ? GlobalStyles.colors.primaryText
            : GlobalStyles.colors.inkMuted;
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : (options.title ?? route.name);

          function handlePress() {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          }

          function handleLongPress() {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole='tab'
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={handlePress}
              onLongPress={handleLongPress}
              style={styles.item}
            >
              {options.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
              <Text
                style={[styles.label, { color }, isFocused && styles.labelFocused]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: GlobalStyles.colors.surface,
    borderTopLeftRadius: GlobalStyles.radius.lg,
    borderTopRightRadius: GlobalStyles.radius.lg,
    paddingTop: 8,
    paddingHorizontal: 8,
    shadowColor: GlobalStyles.colors.ink,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 12,
  },
  items: {
    flexDirection: 'row',
  },
  pill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: PILL_INSET,
    borderRadius: 16,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  item: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
  labelFocused: {
    fontWeight: '700',
  },
});

export default AnimatedTabBar;
