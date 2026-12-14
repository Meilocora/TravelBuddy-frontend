import { ReactElement, useContext } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  SlideInRight,
  SlideOutRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { ColorScheme, Icons } from '../../models';
import { Indicators, StagesContext } from '../../store/stages-context';
import { GlobalStyles } from '../../constants/styles';
import IconButton from '../UI/IconButton';

interface CurrentElementProps {
  title: string;
  subtitle: string;
  description: string;
  indicator: Indicators;
  colorScheme?: ColorScheme;
  onPress: () => void;
}

const DISMISS_THRESHOLD = 40;

const CurrentElement: React.FC<CurrentElementProps> = ({
  title,
  subtitle,
  description,
  indicator,
  colorScheme = ColorScheme.primary,
  onPress,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);

  // Drag-to-dismiss logic
  function handleClose() {
    stagesCtx.setShownCurrentElementsHandler(indicator, false);
  }

  function handleOpen() {
    stagesCtx.setShownCurrentElementsHandler(indicator, true);
    translateX.value = withTiming(0);
  }

  const translateX = useSharedValue(0);
  const windowWidth = Dimensions.get('window').width;

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      // Nur nach rechts ziehen erlauben; clampen zwischen 0 und windowWidth
      if (event.translationX > 0) {
        translateX.value = Math.min(
          windowWidth,
          Math.max(0, event.translationX)
        );
      }
    })
    .onEnd((event) => {
      const finalTranslation = translateX.value || event.translationX;

      if (finalTranslation > DISMISS_THRESHOLD) {
        // Animiere nach rechts außerhalb des Bildschirms.
        translateX.value = withTiming(
          windowWidth,
          { duration: 300 },
          (isFinished) => {
            if (isFinished) {
              // Auf JS-Thread nach Abschluss der Animation
              runOnJS(handleClose)();
            }
          }
        );
      } else {
        // Zurück in die Ausgangsposition
        translateX.value = withTiming(0, { duration: 200 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={styles.outerContainer}>
      {stagesCtx.shownCurrentElements[indicator] ? (
        <GestureDetector gesture={panGesture}>
          <Animated.View
            style={[styles.container, animatedStyle]}
            entering={SlideInRight}
            exiting={SlideOutRight}
          >
            <Pressable
              style={({ pressed }) => pressed && styles.pressed}
              onPress={onPress}
              android_ripple={{ color: GlobalStyles.colors.primaryDark }}
            >
              <View style={styles.innerContainer}>
                <Text
                  style={styles.subtitle}
                  numberOfLines={1}
                  ellipsizeMode='tail'
                >
                  {subtitle}
                </Text>
                <Text
                  style={styles.title}
                  numberOfLines={1}
                  ellipsizeMode='tail'
                >
                  {title}
                </Text>
                <Text
                  style={styles.description}
                  numberOfLines={1}
                  ellipsizeMode='tail'
                >
                  {description}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        </GestureDetector>
      ) : (
        <View style={styles.notShownContainer}>
          <IconButton
            icon={Icons.arrowLeft}
            onPress={handleOpen}
            size={20}
            color={GlobalStyles.colors.onPrimary}
            containerStyle={styles.icon}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    marginVertical: 4,
  },
  container: {
    width: 210,
    height: 78,
    borderTopLeftRadius: GlobalStyles.radius.lg,
    borderBottomLeftRadius: GlobalStyles.radius.lg,
    overflow: 'hidden',
    backgroundColor: GlobalStyles.colors.primary,
    ...GlobalStyles.shadow.raised,
  },
  pressed: {
    opacity: 0.85,
  },
  innerContainer: {
    height: '100%',
    width: '100%',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingRight: 12,
    paddingLeft: 20,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: GlobalStyles.colors.primarySoft,
  },
  title: {
    fontWeight: '800',
    fontSize: 17,
    color: GlobalStyles.colors.onPrimary,
  },
  description: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.accentSoft,
  },
  notShownContainer: {
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
    backgroundColor: GlobalStyles.colors.primary,
    justifyContent: 'center',
    height: 36,
    width: 32,
    alignSelf: 'flex-end',
    ...GlobalStyles.shadow.card,
  },
  icon: {
    margin: 0,
    marginHorizontal: 'auto',
    padding: 0,
  },
});

export default CurrentElement;
