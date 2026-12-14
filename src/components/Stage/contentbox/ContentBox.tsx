import { ReactElement, useContext, useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Stage } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { Motion } from '../../../constants/motion';
import MainContent from './MainContent';
import { validateIsOver } from '../../../utils';
import { StagesContext } from '../../../store/stages-context';

interface ContenBoxProps {
  stage: Stage;
  journeyId: number;
}

const CONTENT_HEADERS = ['Transport', 'Places', 'Activities', 'Spendings'];
const TRACK_PADDING = 4;

/**
 * Segmented control for the stage's content; the highlight slides to the
 * selected segment.
 */
const ContentBox: React.FC<ContenBoxProps> = ({
  journeyId,
  stage,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);
  const isOver = validateIsOver(stage.scheduled_end_time);
  const [trackWidth, setTrackWidth] = useState(0);

  const activeIndex =
    stagesCtx.activeHeader.stageId === stage.id
      ? CONTENT_HEADERS.findIndex(
          (header) => header.toLowerCase() === stagesCtx.activeHeader.header,
        )
      : -1;
  const segmentWidth = trackWidth / CONTENT_HEADERS.length;

  const indicatorX = useSharedValue(0);
  const indicatorOpacity = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth === 0) {
      return;
    }
    if (activeIndex < 0) {
      indicatorOpacity.value = withTiming(0, {
        duration: Motion.duration.fast,
      });
      return;
    }
    const target = activeIndex * segmentWidth;
    if (indicatorOpacity.value === 0) {
      indicatorX.value = target;
    } else {
      indicatorX.value = withSpring(target, Motion.spring);
    }
    indicatorOpacity.value = withTiming(1, { duration: Motion.duration.fast });
  }, [activeIndex, segmentWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: indicatorOpacity.value,
    transform: [{ translateX: indicatorX.value }],
  }));

  function handleLayout(event: LayoutChangeEvent) {
    setTrackWidth(event.nativeEvent.layout.width - TRACK_PADDING * 2);
  }

  function handleOnPressHeader(header: string) {
    stagesCtx.setActiveHeaderHandler(stage.id, header.toLowerCase());
  }

  return (
    <>
      <View
        style={[styles.track, isOver && styles.inactiveTrack]}
        onLayout={handleLayout}
        accessibilityRole='tablist'
      >
        {segmentWidth > 0 && (
          <Animated.View
            pointerEvents='none'
            style={[styles.indicator, { width: segmentWidth }, indicatorStyle]}
          />
        )}
        {CONTENT_HEADERS.map((header, index) => {
          const isActive = index === activeIndex;
          return (
            <Pressable
              key={header}
              onPress={() => handleOnPressHeader(header)}
              accessibilityRole='tab'
              accessibilityState={{ selected: isActive }}
              style={styles.segment}
            >
              <Text
                style={[styles.segmentText, isActive && styles.activeText]}
                numberOfLines={1}
              >
                {header}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <MainContent journeyId={journeyId} stage={stage} />
    </>
  );
};

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 10,
    padding: TRACK_PADDING,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  inactiveTrack: {
    opacity: 0.7,
  },
  indicator: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: 9,
    backgroundColor: GlobalStyles.colors.surface,
    shadowColor: GlobalStyles.colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  activeText: {
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
});

export default ContentBox;
