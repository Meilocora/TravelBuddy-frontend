import { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../../constants/styles';
import { Icons, TripDraft, TripDraftError, TripPlanChange } from '../../models';
import { formatAmount } from '../../utils/formatting';
import { countChanges } from '../../utils/tripChanges';
import { countDraftErrors, draftDateRange } from '../../utils/tripDraft';

interface DraftCardProps {
  draft: TripDraft;
  errors: TripDraftError[] | null;
  /** Set when the planner edits a journey: the card then shows the changes. */
  changes?: TripPlanChange[];
  onView: () => void;
}

/**
 * The draft so far in one line: name, dates, stages, budget and its
 * problems; for an edit, how many changes it makes.
 */
const DraftCard: React.FC<DraftCardProps> = ({
  draft,
  errors,
  changes,
  onView,
}): ReactElement => {
  const problems = countDraftErrors(errors);
  const isEdit = changes !== undefined;
  return (
    <Pressable
      onPress={onView}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole='button'
      accessibilityLabel={
        isEdit ? `View changes to ${draft.name}` : `View draft ${draft.name}`
      }
    >
      <Ionicons
        name={Icons.clipboard}
        size={22}
        color={GlobalStyles.colors.primary}
      />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {draft.name}
        </Text>
        <Text style={styles.details} numberOfLines={1}>
          {isEdit
            ? `${countChanges(changes)} to your journey`
            : `${draftDateRange(draft)} · ${draft.stages.length} ${
                draft.stages.length === 1 ? 'stage' : 'stages'
              } · ${formatAmount(draft.budget)}`}
        </Text>
        {problems > 0 && (
          <Text style={styles.problems}>
            {problems} {problems === 1 ? 'problem' : 'problems'} to fix before
            {isEdit ? ' applying' : ' the import'}
          </Text>
        )}
      </View>
      <Text style={styles.view}>View</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 12,
    marginTop: 8,
    padding: 12,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  pressed: {
    opacity: 0.8,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  details: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  problems: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.accentText,
  },
  view: {
    fontSize: 14,
    fontWeight: '700',
    color: GlobalStyles.colors.primary,
  },
});

export default DraftCard;
