import {
  ComponentRef,
  ReactElement,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../constants/styles';
import { ColorScheme, Icons, StackParamList, TripPlan } from '../models';
import { useAppData } from '../hooks/useAppData';
import { useKeyboardOverlap } from '../hooks/useKeyboardOverlap';
import { modelName, useAiModel } from '../hooks/useAiModel';
import { useIsOffline } from '../utils/offline/connectivity';
import {
  applyTripPlan,
  fetchTripPlan,
  importTripPlan,
  sendTripPlanMessage,
  startTripPlan,
} from '../utils/http/trip_planner';
import { StagesContext } from '../store/stages-context';
import { formatCost } from '../utils/placeSuggestions';
import AiModelPicker from '../components/UI/AiModelPicker';
import Button from '../components/UI/Button';
import ChangesPreview from '../components/TripPlanner/ChangesPreview';
import ChatBubble from '../components/TripPlanner/ChatBubble';
import DraftCard from '../components/TripPlanner/DraftCard';
import DraftPreview from '../components/TripPlanner/DraftPreview';
import TurnProgress from '../components/TripPlanner/TurnProgress';
import { secondsSince } from '../utils/tripTurn';

interface TripPlanChatProps {
  navigation: NativeStackNavigationProp<StackParamList, 'TripPlanChat'>;
  route: RouteProp<StackParamList, 'TripPlanChat'>;
}

/** Longest message the backend accepts. */
export const MAX_MESSAGE_LENGTH = 2000;

/** How often the plan is fetched while the planner works. */
export const POLL_INTERVAL_MS = 2500;

/** Failed polls in a row before the chat shows that the connection is gone. */
const POLL_FAILURES_SHOWN = 2;

const EXAMPLES = [
  'Two weeks in Portugal in May, by train, mid-range hotels, lots of coast.',
  'A week in Japan in autumn for two: Tokyo, Kyoto and a hot spring.',
  'Three relaxed days in Vienna over a long weekend with museums and cafés.',
];

const EDIT_EXAMPLES = [
  'Add two days at the end, somewhere by the sea.',
  'Find a cheaper place to stay for the first stage.',
  'Add a day trip and a few sights to the second stage.',
  'We like it here: stay two days longer and shorten the rest.',
];

/** "1:05" for the time a turn has been running. */
export function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * A chat with the trip planning agent. Claude researches on the web and
 * writes a draft journey, which can be viewed and then created as a real
 * journey.
 *
 * A message starts a turn that runs on the server; the screen polls the
 * plan and shows the planner's steps until the answer is in the chat. The
 * turn goes on when the screen is left, so the answer is there on return.
 *
 * Opened with a `journeyId`, the planner changes that journey instead: the
 * screen shows what its draft changes, and applying writes the changes into
 * the journey.
 */
const TripPlanChat: React.FC<TripPlanChatProps> = ({
  navigation,
  route,
}): ReactElement => {
  const insets = useSafeAreaInsets();
  const isOffline = useIsOffline();
  const modelChoice = useAiModel('trip_planner');
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const stagesCtx = useContext(StagesContext);
  // The journey to change, when the chat was opened from a journey
  const editJourneyId = route.params?.journeyId;

  const [planId, setPlanId] = useState<number | undefined>(
    route.params?.planId,
  );
  const [plan, setPlan] = useState<TripPlan | undefined>();
  const [isLoading, setIsLoading] = useState(planId !== undefined);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [input, setInput] = useState('');
  // The message being sent, shown until the server has started the turn
  const [sending, setSending] = useState<string | undefined>();
  const [sendError, setSendError] = useState<string | undefined>();
  const [lastCost, setLastCost] = useState<number | undefined>();
  const [now, setNow] = useState(() => Date.now());
  const [pollFailures, setPollFailures] = useState(0);
  const [showDraft, setShowDraft] = useState(false);
  const [showChanges, setShowChanges] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const isEdit = plan ? plan.kind === 'edit' : editJourneyId !== undefined;
  const journeyName =
    (editJourneyId !== undefined
      ? stagesCtx.findJourney(editJourneyId)?.name
      : undefined) ?? 'your journey';

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);
  const isKeyboardOpen = keyboardOverlap > 0;

  // Keep the latest messages in sight when the keyboard opens
  useEffect(() => {
    if (isKeyboardOpen) scrollRef.current?.scrollToEnd({ animated: true });
  }, [isKeyboardOpen]);
  // The chat's cost when this screen started a turn, for the answer's cost
  const costAtStart = useRef<number | undefined>(undefined);

  // Requests can outlast the screen; their results are then dropped.
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    navigation.setOptions({
      title: plan?.title ?? (isEdit ? `Edit: ${journeyName}` : 'Plan a trip'),
    });
  }, [navigation, plan?.title, isEdit, journeyName]);

  async function loadPlan(id: number) {
    setIsLoading(true);
    setLoadError(undefined);
    const response = await fetchTripPlan(id);
    if (!isMounted.current) return;
    setIsLoading(false);
    if (response.plan) {
      setPlan(response.plan);
    } else {
      setLoadError(response.error ?? 'Could not load the trip plan!');
    }
  }

  useEffect(() => {
    if (route.params?.planId !== undefined) {
      loadPlan(route.params.planId);
    }
    // Only the plan the screen was opened with
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const turn = plan?.turn ?? null;
  const runningPlanId = turn?.status === 'running' ? plan?.id : undefined;

  // Fetches the plan while the planner works, until its turn is over
  useEffect(() => {
    if (runningPlanId === undefined) return;
    let active = true;
    let inFlight = false;
    const timer = setInterval(async () => {
      if (inFlight) return;
      inFlight = true;
      const response = await fetchTripPlan(runningPlanId);
      inFlight = false;
      if (!active || !isMounted.current) return;
      if (response.plan) {
        setPollFailures(0);
        setPlan(response.plan);
      } else {
        setPollFailures((count) => count + 1);
      }
    }, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [runningPlanId]);

  // Ticks every second while the planner works, for the elapsed time
  useEffect(() => {
    if (runningPlanId === undefined) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [runningPlanId]);

  // The answer is in: show what it cost
  useEffect(() => {
    if (plan && plan.turn === null && costAtStart.current !== undefined) {
      setLastCost(Math.max(0, plan.costUsd - costAtStart.current));
      costAtStart.current = undefined;
    } else if (plan?.turn?.status === 'failed') {
      costAtStart.current = undefined;
    }
  }, [plan]);

  async function handleSend(text = input) {
    const message = text.trim();
    const isWorking = sending !== undefined || turn?.status === 'running';
    if (message === '' || isWorking) return;
    setInput('');
    setSending(message);
    setSendError(undefined);
    setLastCost(undefined);
    setPollFailures(0);

    const response =
      planId === undefined
        ? await startTripPlan(message, modelChoice.model, editJourneyId)
        : await sendTripPlanMessage(planId, message, modelChoice.model);
    if (!isMounted.current) return;
    setSending(undefined);

    if (response.plan) {
      costAtStart.current = response.plan.costUsd;
      setPlan(response.plan);
      if (planId === undefined) {
        setPlanId(response.plan.id);
        navigation.setParams({ planId: response.plan.id });
      }
      return;
    }
    // Keep the message, so it can be sent again
    setInput(message);
    setSendError(response.error ?? 'The planner could not start.');
    if (response.status === 409 && planId !== undefined) {
      // Another turn is still running: show it
      const current = await fetchTripPlan(planId);
      if (isMounted.current && current.plan) setPlan(current.plan);
    }
  }

  async function handleImport() {
    if (!plan) return;
    setIsImporting(true);
    const response = await importTripPlan(plan.id);
    if (!isMounted.current) return;
    setIsImporting(false);

    if (response.journeyId === undefined) {
      if (response.errors) {
        // The draft is no longer valid, e.g. a journey name is taken now;
        // the preview lists the problems
        setPlan({ ...plan, draftErrors: response.errors });
        return;
      }
      Alert.alert(
        'Could not create the journey',
        response.error ?? 'Please try again.',
      );
      return;
    }

    const journeyId = response.journeyId;
    setShowDraft(false);
    setPlan({ ...plan, status: 'imported', journeyId });
    await fetchStageCountryPlaceAndMediaData();
    if (!isMounted.current) return;
    openJourney(journeyId);
  }

  async function handleApply() {
    if (!plan) return;
    setIsApplying(true);
    const response = await applyTripPlan(plan.id);
    if (!isMounted.current) return;
    setIsApplying(false);

    if (response.journeyId === undefined) {
      if (response.errors) {
        // The changes no longer fit, e.g. another journey now overlaps;
        // the preview lists the problems
        setPlan({ ...plan, draftErrors: response.errors });
        return;
      }
      // E.g. the journey was changed in the app meanwhile: the planner
      // reads it again with the next message
      setShowChanges(false);
      Alert.alert(
        'Could not apply the changes',
        response.error ?? 'Please try again.',
      );
      return;
    }

    const journeyId = response.journeyId;
    setShowChanges(false);
    setPlan({ ...plan, status: 'applied' });
    await fetchStageCountryPlaceAndMediaData();
    if (!isMounted.current) return;
    openJourney(journeyId);
  }

  function openJourney(journeyId: number) {
    navigation.navigate('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: { journeyId },
    });
  }

  function modelLabel(modelId: string): string {
    return (
      modelChoice.catalog?.models.find((item) => item.id === modelId)?.name ??
      modelName(modelChoice)
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator
          size='large'
          color={GlobalStyles.colors.primary}
          accessibilityLabel='Loading the chat'
        />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>{loadError}</Text>
        <Button
          colorScheme={ColorScheme.primary}
          onPress={() => planId !== undefined && loadPlan(planId)}
        >
          Reload
        </Button>
      </View>
    );
  }

  const chat = plan?.chat ?? [];
  // The draft is in a journey: the chat takes no more messages
  const isClosed = plan?.status === 'imported' || plan?.status === 'applied';
  const closedJourneyId = plan?.journeyId ?? editJourneyId;
  const isWorking = sending !== undefined || turn?.status === 'running';
  const canSend = input.trim() !== '' && !isWorking && !isOffline;

  return (
    <View
      ref={rootRef}
      style={[styles.root, { paddingBottom: keyboardOverlap }]}
    >
      {plan?.draft && (
        <DraftCard
          draft={plan.draft}
          errors={plan.draftErrors}
          changes={isEdit ? plan.changes : undefined}
          onView={() => (isEdit ? setShowChanges(true) : setShowDraft(true))}
        />
      )}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: true })
        }
        keyboardShouldPersistTaps='handled'
      >
        {chat.length === 0 && !isWorking && !turn && (
          <View style={styles.intro}>
            <Ionicons
              name={Icons.sparkles}
              size={36}
              color={GlobalStyles.colors.primary}
            />
            {isEdit ? (
              <>
                <Text style={styles.introTitle}>
                  Change {journeyName} with Claude
                </Text>
                <Text style={styles.hint}>
                  Say what should change: more days, another stage, a cheaper
                  stay, new activities. Claude researches, changes the journey
                  as a draft and lists the changes. Nothing in your journey
                  changes before you apply them. If you are already
                  travelling, what has happened stays as it is.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.introTitle}>Plan a trip with Claude</Text>
                <Text style={styles.hint}>
                  Describe your trip: where, when, how long, how you like to
                  travel and your budget. Claude researches routes, connections
                  and stays, asks if something is unclear and writes a draft
                  journey. You look at the draft before anything is saved.
                </Text>
              </>
            )}
            {(isEdit ? EDIT_EXAMPLES : EXAMPLES).map((example) => (
              <Pressable
                key={example}
                onPress={() => setInput(example)}
                style={({ pressed }) => [
                  styles.example,
                  pressed && styles.examplePressed,
                ]}
                accessibilityRole='button'
              >
                <Text style={styles.exampleText}>{example}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {chat.map((entry, index) => (
          <ChatBubble key={index} role={entry.role} text={entry.text} />
        ))}

        {sending !== undefined && (
          <>
            <ChatBubble role='user' text={sending} />
            <View style={styles.sending}>
              <ActivityIndicator color={GlobalStyles.colors.primary} />
              <Text style={styles.hint}>Sending…</Text>
            </View>
          </>
        )}

        {sending === undefined && turn?.status === 'running' && (
          <>
            <ChatBubble role='user' text={turn.message} />
            <TurnProgress
              turn={turn}
              modelLabel={modelLabel(turn.model)}
              elapsed={formatElapsed(secondsSince(turn.startedAt, now))}
              connectionProblem={pollFailures >= POLL_FAILURES_SHOWN}
            />
          </>
        )}

        {sending === undefined && turn?.status === 'failed' && (
          <>
            <ChatBubble role='user' text={turn.message} />
            <View style={styles.turnError}>
              <Text style={styles.error}>
                {turn.error ?? 'The planner could not answer.'}
              </Text>
              {turn.costUsd > 0 && (
                <Text style={styles.cost}>
                  This attempt cost {formatCost(turn.costUsd)}.
                </Text>
              )}
              {!isClosed && (
                <Text
                  style={styles.reload}
                  onPress={() => handleSend(turn.message)}
                  accessibilityRole='button'
                >
                  Send again
                </Text>
              )}
            </View>
          </>
        )}

        {sendError && (
          <View style={styles.turnError}>
            <Text style={styles.error}>{sendError}</Text>
          </View>
        )}

        {lastCost !== undefined && !isWorking && (
          <Text style={styles.costLine}>
            This answer cost {formatCost(lastCost)} · chat so far{' '}
            {formatCost(plan?.costUsd ?? lastCost)}
          </Text>
        )}
      </ScrollView>

      {isClosed ? (
        <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
          <Text style={styles.hint}>
            {plan?.status === 'applied'
              ? 'The changes are in your journey.'
              : 'This draft is now a journey.'}
          </Text>
          {closedJourneyId != null && (
            <Button
              colorScheme={ColorScheme.primary}
              onPress={() => openJourney(closedJourneyId)}
            >
              Open journey
            </Button>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.footer,
            // Above the keyboard, the system bar's space is not needed
            { paddingBottom: 8 + (isKeyboardOpen ? 0 : insets.bottom) },
          ]}
        >
          <AiModelPicker
            feature='trip_planner'
            choice={modelChoice}
            requestName='answer'
            disabled={isWorking}
          />
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={
                chat.length > 0
                  ? 'Your answer…'
                  : isEdit
                    ? 'What should change?'
                    : 'Describe your trip…'
              }
              placeholderTextColor={GlobalStyles.colors.inkMuted}
              accessibilityLabel='Message to the planner'
              maxLength={MAX_MESSAGE_LENGTH}
              editable={!isWorking}
              multiline
              style={styles.input}
            />
            <Pressable
              onPress={() => handleSend()}
              disabled={!canSend}
              style={[styles.send, !canSend && styles.sendDisabled]}
              accessibilityRole='button'
              accessibilityLabel='Send'
              accessibilityState={{ disabled: !canSend }}
            >
              <Ionicons
                name={Icons.send}
                size={20}
                color={GlobalStyles.colors.onPrimary}
              />
            </Pressable>
          </View>
        </View>
      )}

      {plan?.draft && (
        <DraftPreview
          visible={showDraft}
          draft={plan.draft}
          errors={plan.draftErrors}
          canImport={!isEdit && !isClosed}
          isImporting={isImporting}
          onImport={handleImport}
          onClose={() => {
            setShowDraft(false);
            // Back to the changes the whole journey was opened from
            if (isEdit) setShowChanges(true);
          }}
        />
      )}

      {plan?.draft && isEdit && (
        <ChangesPreview
          visible={showChanges}
          journeyName={plan.draft.name}
          changes={plan.changes}
          draft={plan.draft}
          errors={plan.draftErrors}
          canApply={!isClosed}
          isApplying={isApplying}
          onApply={handleApply}
          onViewDraft={() => {
            // One sheet at a time: iOS shows no sheet on top of another
            setShowChanges(false);
            setShowDraft(true);
          }}
          onClose={() => setShowChanges(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  messages: {
    padding: 12,
    paddingBottom: 20,
  },
  intro: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  hint: {
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  example: {
    alignSelf: 'stretch',
    padding: 12,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  examplePressed: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  exampleText: {
    color: GlobalStyles.colors.ink,
  },
  sending: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 8,
  },
  turnError: {
    marginVertical: 8,
    padding: 12,
    gap: 4,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.dangerSoft,
  },
  error: {
    color: GlobalStyles.colors.dangerDark,
    textAlign: 'center',
  },
  cost: {
    fontSize: 13,
    textAlign: 'center',
    color: GlobalStyles.colors.dangerDark,
  },
  reload: {
    textAlign: 'center',
    fontWeight: '700',
    textDecorationLine: 'underline',
    color: GlobalStyles.colors.dangerDark,
  },
  costLine: {
    marginTop: 6,
    fontSize: 12,
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  footer: {
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
    backgroundColor: GlobalStyles.colors.bg,
  },
  inputRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    color: GlobalStyles.colors.ink,
    fontSize: 15,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.primary,
  },
  sendDisabled: {
    opacity: 0.4,
  },
});

export default TripPlanChat;
