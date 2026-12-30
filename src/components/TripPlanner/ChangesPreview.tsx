import { ReactElement } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlobalStyles } from '../../constants/styles';
import {
  ButtonMode,
  ColorScheme,
  TripDraft,
  TripDraftError,
  TripPlanChange,
} from '../../models';
import { changeFieldLines, changeTitle } from '../../utils/tripChanges';
import { countDraftErrors, describeErrorLocation } from '../../utils/tripDraft';
import Button from '../UI/Button';

interface ChangesPreviewProps {
  visible: boolean;
  journeyName: string;
  changes: TripPlanChange[];
  draft: TripDraft;
  errors: TripDraftError[] | null;
  /** Hidden when the changes were applied already. */
  canApply: boolean;
  isApplying: boolean;
  onApply: () => void;
  /** Shows the whole changed journey. */
  onViewDraft: () => void;
  onClose: () => void;
}

const ACTION_COLORS: Record<TripPlanChange['action'], string> = {
  added: GlobalStyles.colors.success,
  changed: GlobalStyles.colors.primary,
  removed: GlobalStyles.colors.danger,
};

function ChangeItem({ change }: { change: TripPlanChange }): ReactElement {
  const lines = changeFieldLines(change.fields);
  return (
    <View
      style={[styles.change, { borderLeftColor: ACTION_COLORS[change.action] }]}
    >
      <Text style={[styles.action, { color: ACTION_COLORS[change.action] }]}>
        {changeTitle(change)}
        {change.stage && change.kind !== 'stage' ? ` · ${change.stage}` : ''}
      </Text>
      <Text style={styles.name}>{change.name}</Text>
      {lines.map((line) => (
        <Text key={line} style={styles.field}>
          {line}
        </Text>
      ))}
    </View>
  );
}

/**
 * What applying the planner's draft changes in the journey, to check before
 * anything in the journey changes.
 */
const ChangesPreview: React.FC<ChangesPreviewProps> = ({
  visible,
  journeyName,
  changes,
  draft,
  errors,
  canApply,
  isApplying,
  onApply,
  onViewDraft,
  onClose,
}): ReactElement => {
  const insets = useSafeAreaInsets();
  const problems = countDraftErrors(errors);

  return (
    <Modal
      visible={visible}
      animationType='slide'
      onRequestClose={onClose}
      presentationStyle='pageSheet'
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Changes to {journeyName}</Text>
          <Text style={styles.muted}>
            Nothing changes in the journey until you apply them. Spendings,
            photos and everything not listed here stay as they are.
          </Text>

          {problems > 0 && (
            <View style={styles.problems}>
              <Text style={styles.problemsTitle}>
                {problems} {problems === 1 ? 'problem' : 'problems'} left
              </Text>
              {errors!.map((error) =>
                error.messages.map((message) => (
                  <Text
                    key={`${error.location}-${message}`}
                    style={styles.problem}
                  >
                    {describeErrorLocation(error.location, draft)}: {message}
                  </Text>
                )),
              )}
              <Text style={styles.problemHint}>
                Ask the planner in the chat to fix them.
              </Text>
            </View>
          )}

          {changes.length === 0 ? (
            <Text style={styles.empty}>
              The draft is the same as your journey.
            </Text>
          ) : (
            changes.map((change, index) => (
              <ChangeItem key={index} change={change} />
            ))
          )}

          <Text
            style={styles.viewDraft}
            onPress={onViewDraft}
            accessibilityRole='button'
          >
            View the whole changed journey
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
          <Button
            colorScheme={ColorScheme.neutral}
            mode={ButtonMode.flat}
            onPress={onClose}
          >
            Close
          </Button>
          {canApply && (
            <Button
              colorScheme={ColorScheme.primary}
              onPress={onApply}
              disabled={isApplying || problems > 0 || changes.length === 0}
              requiresConnection
            >
              {isApplying ? 'Applying…' : 'Apply changes'}
            </Button>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: GlobalStyles.colors.bg,
  },
  content: {
    padding: 20,
    gap: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  muted: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  empty: {
    marginTop: 12,
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  change: {
    marginTop: 4,
    padding: 12,
    gap: 2,
    borderLeftWidth: 3,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  action: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  field: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  problems: {
    marginTop: 4,
    padding: 12,
    gap: 4,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  problemsTitle: {
    fontWeight: '700',
    color: GlobalStyles.colors.accentText,
  },
  problem: {
    fontSize: 13,
    color: GlobalStyles.colors.accentText,
  },
  problemHint: {
    marginTop: 4,
    fontSize: 13,
    fontStyle: 'italic',
    color: GlobalStyles.colors.accentText,
  },
  viewDraft: {
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '700',
    color: GlobalStyles.colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
    backgroundColor: GlobalStyles.colors.surface,
  },
});

export default ChangesPreview;
