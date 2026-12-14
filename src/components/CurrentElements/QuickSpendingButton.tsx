import { ReactElement, useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import { Icons, StackParamList } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { Motion } from '../../constants/motion';
import { StagesContext } from '../../store/stages-context';
import { formatAmount } from '../../utils';
import { useIsOffline } from '../../utils/offline/connectivity';
import PressableScale from '../UI/PressableScale';
import { journeyStageParams } from '../../utils/stageNavigation';

/**
 * Shortcut on All Journeys: opens the spending form of the current stage.
 * Sits left of the floating add button; hidden while no stage is current.
 */
const QuickSpendingButton: React.FC = (): ReactElement | null => {
  const stagesCtx = useContext(StagesContext);
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const isOffline = useIsOffline();

  const stage = stagesCtx.findCurrentStage();
  const journey = stage
    ? stagesCtx.journeys.find((journey) =>
        journey.stages?.some((s) => s.id === stage.id),
      )
    : undefined;

  if (!stage || !journey) {
    return null;
  }

  const spent = formatAmount(stage.costs.spent_money);
  const budget = formatAmount(stage.costs.budget);

  function handlePress() {
    stagesCtx.setSelectedJourneyId(journey!.id);
    navigation.navigate(
      'JourneyBottomTabsNavigator',
      journeyStageParams('ManageSpending', {
        stageId: stage!.id,
        returnTo: 'AllJourneys',
      }),
    );
  }

  return (
    <Animated.View
      style={styles.outerContainer}
      entering={FadeInRight.delay(150).duration(Motion.duration.slow)}
    >
      <PressableScale
        onPress={handlePress}
        disabled={isOffline}
        accessibilityRole='button'
        accessibilityLabel={`Add spending to ${stage.title}`}
        accessibilityState={{ disabled: isOffline }}
        style={[styles.button, isOffline && styles.offline]}
      >
        <View style={styles.iconCircle}>
          <Ionicons
            name={Icons.currency}
            size={20}
            color={GlobalStyles.colors.primary}
          />
        </View>
        <View style={styles.text}>
          <Text style={styles.title}>Add spending</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {stage.title} ·{' '}
            <Text
              style={stage.costs.money_exceeded ? styles.exceeded : undefined}
            >
              {spent} / {budget}
            </Text>
          </Text>
        </View>
      </PressableScale>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    bottom: 20,
    // Left of the 58px floating add button with a 12px gap
    right: 90,
    left: 16,
    alignItems: 'flex-end',
  },
  button: {
    height: 58,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 9,
    paddingRight: 18,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.primary,
    ...GlobalStyles.shadow.raised,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  text: {
    flexShrink: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.onPrimary,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: GlobalStyles.colors.primaryBg,
  },
  exceeded: {
    fontWeight: '700',
    color: GlobalStyles.colors.accentSoft,
  },
  offline: {
    opacity: 0.35,
  },
});

export default QuickSpendingButton;
