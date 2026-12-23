import { ReactElement } from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlobalStyles } from '../../constants/styles';
import {
  ButtonMode,
  ColorScheme,
  TripDraft,
  TripDraftError,
  TripDraftStage,
} from '../../models';
import { formatAmount } from '../../utils/formatting';
import {
  countDraftErrors,
  describeErrorLocation,
  draftDateRange,
  formatDraftTime,
} from '../../utils/tripDraft';
import Button from '../UI/Button';

interface DraftPreviewProps {
  visible: boolean;
  draft: TripDraft;
  errors: TripDraftError[] | null;
  /** Hidden when the draft was imported already. */
  canImport: boolean;
  isImporting: boolean;
  onImport: () => void;
  onClose: () => void;
}

function Sources({ urls }: { urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <Text style={styles.sources}>
      Sources:{' '}
      {urls.map((url, index) => (
        <Text
          key={url}
          style={styles.link}
          onPress={() => Linking.openURL(url)}
          accessibilityRole='link'
        >
          {index > 0 ? ', ' : ''}
          {hostName(url)}
        </Text>
      ))}
    </Text>
  );
}

function hostName(url: string): string {
  const match = url.match(/^https?:\/\/(?:www\.)?([^/]+)/);
  return match ? match[1] : url;
}

function StageSection({
  stage,
  index,
}: {
  stage: TripDraftStage;
  index: number;
}) {
  return (
    <View style={styles.stage}>
      <Text style={styles.stageTitle}>
        {index + 1}. {stage.title}
      </Text>
      <Text style={styles.muted}>
        {stage.country} · {stage.duration_days}{' '}
        {stage.duration_days === 1 ? 'day' : 'days'} · budget{' '}
        {formatAmount(stage.budget)}
      </Text>

      {stage.transportations.map((item, itemIndex) => (
        <View key={`t${itemIndex}`} style={styles.item}>
          <Text style={styles.itemTitle}>
            {item.type}: {item.place_of_departure} → {item.place_of_arrival}
          </Text>
          <Text style={styles.muted}>
            {formatDraftTime(item.start_time)} –{' '}
            {formatDraftTime(item.arrival_time)}
            {item.costs > 0 ? ` · ${formatAmount(item.costs)}` : ''}
          </Text>
          <Sources urls={item.sources} />
        </View>
      ))}

      {stage.accommodation && (
        <View style={styles.item}>
          <Text style={styles.itemTitle}>
            Stay: {stage.accommodation.place}
          </Text>
          {stage.accommodation.costs > 0 && (
            <Text style={styles.muted}>
              {formatAmount(stage.accommodation.costs)}
              {stage.accommodation.booked ? ' · booked' : ''}
            </Text>
          )}
          <Sources urls={stage.accommodation.sources} />
        </View>
      )}

      {stage.activities.map((item, itemIndex) => (
        <View key={`a${itemIndex}`} style={styles.item}>
          <Text style={styles.itemTitle}>{item.name}</Text>
          {item.description !== '' && (
            <Text style={styles.muted}>{item.description}</Text>
          )}
          <Sources urls={item.sources} />
        </View>
      ))}

      {stage.places_to_visit.length > 0 && (
        <Text style={styles.places}>
          Places: {stage.places_to_visit.map((place) => place.name).join(', ')}
        </Text>
      )}
    </View>
  );
}

/** The whole draft to read through before it becomes a journey. */
const DraftPreview: React.FC<DraftPreviewProps> = ({
  visible,
  draft,
  errors,
  canImport,
  isImporting,
  onImport,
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
          <Text style={styles.title}>{draft.name}</Text>
          <Text style={styles.muted}>
            {draftDateRange(draft)} · {draft.duration_days} days · budget{' '}
            {formatAmount(draft.budget)}
          </Text>
          <Text style={styles.muted}>{draft.countries.join(', ')}</Text>
          {draft.description !== '' && (
            <Text style={styles.description}>{draft.description}</Text>
          )}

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

          {draft.stages.map((stage, index) => (
            <StageSection key={index} stage={stage} index={index} />
          ))}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
          <Button
            colorScheme={ColorScheme.neutral}
            mode={ButtonMode.flat}
            onPress={onClose}
          >
            Close
          </Button>
          {canImport && (
            <Button
              colorScheme={ColorScheme.primary}
              onPress={onImport}
              disabled={isImporting || problems > 0}
              requiresConnection
            >
              {isImporting ? 'Creating…' : 'Create journey'}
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
    gap: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  description: {
    marginTop: 6,
    fontSize: 15,
    color: GlobalStyles.colors.ink,
  },
  muted: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  problems: {
    marginTop: 12,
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
  stage: {
    marginTop: 14,
    padding: 14,
    gap: 6,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  stageTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  item: {
    marginTop: 6,
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: GlobalStyles.colors.primaryBg,
    gap: 2,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  places: {
    marginTop: 6,
    fontSize: 13,
    color: GlobalStyles.colors.ink,
  },
  sources: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  link: {
    color: GlobalStyles.colors.primary,
    textDecorationLine: 'underline',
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

export default DraftPreview;
