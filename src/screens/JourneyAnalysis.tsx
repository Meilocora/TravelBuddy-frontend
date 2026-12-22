import { ReactElement, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import Button from '../components/UI/Button';
import {
  ButtonMode,
  ColorScheme,
  Icons,
  JourneyAnalysis as Analysis,
  JourneyFinding,
  StackParamList,
} from '../models';
import { GlobalStyles } from '../constants/styles';
import { StagesContext } from '../store/stages-context';
import { useOpenStageView } from '../hooks/useOpenStageView';
import { formatDateTime } from '../utils/formatting';
import { analyzeJourney, fetchAnalyses } from '../utils/http/journey';
import AiModelPicker from '../components/UI/AiModelPicker';
import { modelName, useAiModel } from '../hooks/useAiModel';
import { formatCost } from '../utils/placeSuggestions';

interface JourneyAnalysisProps {
  navigation: NativeStackNavigationProp<StackParamList, 'JourneyAnalysis'>;
  route: RouteProp<StackParamList, 'JourneyAnalysis'>;
}

type Phase = 'opening' | 'ask' | 'loading' | 'report';

/** When a report was made; without a date it is new and could not be saved. */
function checkedAt(analysis: Analysis): string {
  return analysis.createdAt
    ? formatDateTime(new Date(analysis.createdAt))
    : 'Just now';
}

const FindingCard: React.FC<{ finding: JourneyFinding }> = ({ finding }) => {
  const stagesCtx = useContext(StagesContext);
  const openStageView = useOpenStageView();
  const isProblem = finding.severity === 'problem';
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons
          name={isProblem ? Icons.warning : Icons.bulb}
          size={22}
          color={
            isProblem ? GlobalStyles.colors.danger : GlobalStyles.colors.primary
          }
          accessibilityLabel={isProblem ? 'Problem' : 'Suggestion'}
        />
        <Text style={styles.cardTitle}>{finding.title}</Text>
      </View>
      <Text style={styles.details}>{finding.details}</Text>
      {finding.stages.length > 0 && (
        <View style={styles.chips}>
          {finding.stages.map((stage, index) => {
            const stageId = finding.stageIds?.[index];
            // A stage of an older report may have been deleted since
            if (!stageId || !stagesCtx.findStage(stageId)) {
              return (
                <Text key={stage} style={styles.chip}>
                  {stage}
                </Text>
              );
            }
            return (
              <Pressable
                key={stage}
                onPress={() => openStageView(stageId)}
                hitSlop={6}
                accessibilityRole='button'
                accessibilityLabel={`Open stage ${stage}`}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text style={[styles.chip, styles.chipLink]}>{stage} ›</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

/**
 * AI review of a journey's route and schedule: Claude looks at the order of
 * the stages, the days per stage and the travel between them, and lists
 * problems and suggestions. Nothing in the journey is changed. The reports
 * are saved in the backend; the latest one is shown first, without a new check.
 */
const JourneyAnalysis: React.FC<JourneyAnalysisProps> = ({
  navigation,
  route,
}): ReactElement => {
  const { journeyId } = route.params;
  const stagesCtx = useContext(StagesContext);
  const insets = useSafeAreaInsets();
  const modelChoice = useAiModel('journey_analysis');
  const journeyName = stagesCtx.findJourney(journeyId)?.name ?? 'this journey';

  const [phase, setPhase] = useState<Phase>('opening');
  const [error, setError] = useState<string | undefined>();
  // What a failed check cost in US dollars
  const [cost, setCost] = useState<number | undefined>();
  // Newest first; the index is the report that is shown
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [shownIndex, setShownIndex] = useState(0);
  const analysis = analyses[shownIndex];

  // The analysis can outlast the screen; its result is then dropped.
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    navigation.setOptions({ title: 'Journey check' });
  }, [navigation]);

  useEffect(() => {
    async function loadSavedReports() {
      const response = await fetchAnalyses(journeyId);
      if (!isMounted.current) return;

      if (response.analyses && response.analyses.length > 0) {
        setAnalyses(response.analyses);
        setPhase('report');
        return;
      }
      // Say so, or a new check would be paid although a report may exist
      setError(response.error);
      setPhase('ask');
    }
    loadSavedReports();
  }, [journeyId]);

  async function handleAnalyze() {
    setPhase('loading');
    setError(undefined);
    setCost(undefined);
    const response = await analyzeJourney(journeyId, modelChoice.model);
    if (!isMounted.current) return;

    const newAnalysis = response.analysis;
    if (response.error || !newAnalysis) {
      setCost(response.costUsd);
      setError(response.error ?? 'Could not analyse the journey!');
      // Earlier reports stay readable
      setPhase(analyses.length > 0 ? 'report' : 'ask');
      return;
    }
    setAnalyses((previous) => [newAnalysis, ...previous]);
    setShownIndex(0);
    setPhase('report');
  }

  const errorText = error && (
    <>
      <Text style={styles.error}>{error}</Text>
      {cost !== undefined && (
        <Text style={styles.cost}>This attempt cost {formatCost(cost)}.</Text>
      )}
    </>
  );

  if (phase === 'opening') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator
          size='large'
          color={GlobalStyles.colors.primary}
          accessibilityLabel='Loading saved reports'
        />
      </View>
    );
  }

  if (phase === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size='large' color={GlobalStyles.colors.primary} />
        <Text style={styles.loadingTitle}>Checking your journey…</Text>
        <Text style={styles.hint}>
          {modelName(modelChoice)} is reviewing the route and schedule of
          {journeyName}. This can take up to a minute.
        </Text>
      </View>
    );
  }

  if (phase === 'ask' || !analysis) {
    return (
      <View style={styles.ask}>
        <Ionicons
          name={Icons.sparkles}
          size={40}
          color={GlobalStyles.colors.primary}
        />
        <Text style={styles.askTitle}>Check {journeyName}</Text>
        <Text style={styles.hint}>
          Claude reviews the route and schedule: the order of your stages, the
          days per stage, the travel between them and gaps in the dates. It only
          suggests changes; your journey stays as it is.
        </Text>
        <AiModelPicker
          feature='journey_analysis'
          choice={modelChoice}
          requestName='check'
        />
        {errorText}
        <Button
          colorScheme={ColorScheme.primary}
          onPress={handleAnalyze}
          requiresConnection
        >
          {cost !== undefined ? 'Try again' : 'Check journey'}
        </Button>
      </View>
    );
  }

  const problems = analysis.findings.filter(
    (finding) => finding.severity === 'problem',
  ).length;
  const suggestions = analysis.findings.length - problems;

  return (
    <FlatList
      data={analysis.findings}
      keyExtractor={(finding, index) => `${index}-${finding.title}`}
      contentContainerStyle={[
        styles.list,
        { paddingBottom: insets.bottom + 16 },
      ]}
      ListHeaderComponent={
        <View style={styles.header}>
          {errorText}
          {analyses.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.reports}
            >
              {analyses.map((item, index) => (
                <Pressable
                  key={item.id ?? `new-${index}`}
                  onPress={() => setShownIndex(index)}
                  accessibilityRole='button'
                  accessibilityLabel={`Report ${checkedAt(item)}`}
                  accessibilityState={{ selected: index === shownIndex }}
                >
                  <Text
                    style={[
                      styles.chip,
                      index === shownIndex && styles.chipSelected,
                    ]}
                  >
                    {checkedAt(item)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <Text style={styles.costBanner}>
            Checked: {checkedAt(analysis)}
            {analysis.costUsd !== undefined &&
              ` · cost ${formatCost(analysis.costUsd)}`}
          </Text>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryText}>{analysis.summary}</Text>
            <Text style={styles.counts}>
              {problems} {problems === 1 ? 'problem' : 'problems'} ·{' '}
              {suggestions} {suggestions === 1 ? 'suggestion' : 'suggestions'}
            </Text>
          </View>
        </View>
      }
      renderItem={({ item }) => <FindingCard finding={item} />}
      ListFooterComponent={
        <View style={styles.footer}>
          <AiModelPicker
            feature='journey_analysis'
            choice={modelChoice}
            requestName='check'
          />
          <Button
            colorScheme={ColorScheme.neutral}
            mode={ButtonMode.flat}
            onPress={handleAnalyze}
            requiresConnection
          >
            Check again
          </Button>
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  ask: {
    flex: 1,
    alignItems: 'center',
    gap: 14,
    padding: 24,
  },
  askTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    color: GlobalStyles.colors.ink,
  },
  hint: {
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  error: {
    color: GlobalStyles.colors.dangerDark,
  },
  cost: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  list: {
    gap: 10,
    padding: 16,
  },
  header: {
    gap: 10,
  },
  costBanner: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  summaryCard: {
    gap: 8,
    padding: 14,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  summaryText: {
    fontSize: 15,
    color: GlobalStyles.colors.ink,
  },
  counts: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
  },
  card: {
    gap: 8,
    padding: 14,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  details: {
    fontSize: 14,
    color: GlobalStyles.colors.ink,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: GlobalStyles.radius.pill,
    overflow: 'hidden',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    color: GlobalStyles.colors.inkMuted,
  },
  chipLink: {
    backgroundColor: GlobalStyles.colors.primarySoft,
    color: GlobalStyles.colors.primaryText,
  },
  chipSelected: {
    backgroundColor: GlobalStyles.colors.primary,
    color: GlobalStyles.colors.surface,
  },
  pressed: {
    opacity: 0.6,
  },
  reports: {
    gap: 6,
  },
  footer: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
});

export default JourneyAnalysis;
