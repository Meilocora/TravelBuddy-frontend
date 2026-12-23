import { ReactElement } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../../constants/styles';
import { TripTurn } from '../../models';
import { formatCost } from '../../utils/placeSuggestions';
import { describeStep } from '../../utils/tripTurn';

/** Steps shown; older ones are summed up in one line. */
export const VISIBLE_STEPS = 6;

interface TurnProgressProps {
  turn: TripTurn;
  /** "Claude Sonnet 5.5" */
  modelLabel: string;
  /** Text for the time the turn has been running, e.g. "1:23". */
  elapsed: string;
  /** The last polls failed; the planner keeps working anyway. */
  connectionProblem?: boolean;
}

/** What the planner is doing right now: its latest steps, the time and the cost. */
const TurnProgress: React.FC<TurnProgressProps> = ({
  turn,
  modelLabel,
  elapsed,
  connectionProblem = false,
}): ReactElement => {
  const hidden = Math.max(0, turn.steps.length - VISIBLE_STEPS);
  const steps = turn.steps.slice(hidden);

  return (
    <View style={styles.card} accessibilityLiveRegion='polite'>
      <View style={styles.header}>
        <ActivityIndicator color={GlobalStyles.colors.primary} />
        <View style={styles.headerText}>
          <Text style={styles.title}>
            {modelLabel} is working… {elapsed}
          </Text>
          {turn.costUsd > 0 && (
            <Text style={styles.meta}>{formatCost(turn.costUsd)} so far</Text>
          )}
        </View>
      </View>

      {hidden > 0 && (
        <Text style={styles.meta}>
          {hidden} earlier {hidden === 1 ? 'step' : 'steps'}
        </Text>
      )}
      {steps.map((step, index) => {
        const { icon, text, warning } = describeStep(step);
        const isLatest = index === steps.length - 1;
        return (
          <View key={`${step.at}-${hidden + index}`} style={styles.step}>
            <Ionicons
              name={icon}
              size={16}
              color={
                warning
                  ? GlobalStyles.colors.dangerDark
                  : GlobalStyles.colors.primaryText
              }
            />
            <Text
              style={[styles.stepText, isLatest && styles.latest]}
              numberOfLines={2}
            >
              {text}
            </Text>
          </View>
        );
      })}

      <Text style={styles.hint}>
        {connectionProblem
          ? 'No connection right now. The planner keeps working; the answer appears when you are back online.'
          : 'This can take a few minutes. You can leave the app: the planner keeps working and the answer waits here.'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: 6,
    marginVertical: 8,
    padding: 12,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 2,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
  },
  meta: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    color: GlobalStyles.colors.ink,
  },
  latest: {
    fontWeight: '700',
  },
  hint: {
    marginTop: 4,
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
});

export default TurnProgress;
