import {
  ComponentRef,
  ReactElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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
import { modelName, useAiModel } from '../hooks/useAiModel';
import { useIsOffline } from '../utils/offline/connectivity';
import {
  fetchTripPlan,
  importTripPlan,
  sendTripPlanMessage,
  startTripPlan,
} from '../utils/http/trip_planner';
import { formatCost } from '../utils/placeSuggestions';
import AiModelPicker from '../components/UI/AiModelPicker';
import Button from '../components/UI/Button';
import ChatBubble from '../components/TripPlanner/ChatBubble';
import DraftCard from '../components/TripPlanner/DraftCard';
import DraftPreview from '../components/TripPlanner/DraftPreview';

interface TripPlanChatProps {
  navigation: NativeStackNavigationProp<StackParamList, 'TripPlanChat'>;
  route: RouteProp<StackParamList, 'TripPlanChat'>;
}

/** Longest message the backend accepts. */
export const MAX_MESSAGE_LENGTH = 2000;

const EXAMPLES = [
  'Two weeks in Portugal in May, by train, mid-range hotels, lots of coast.',
  'A week in Japan in autumn for two: Tokyo, Kyoto and a hot spring.',
  'Three relaxed days in Vienna over a long weekend with museums and cafés.',
];

/** "1:05" for the time a turn has been running. */
export function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * A chat with the trip planning agent. Claude researches on the web and
 * writes a draft journey, which can be viewed and then created as a real
 * journey. Each answer can take a few minutes.
 */
const TripPlanChat: React.FC<TripPlanChatProps> = ({
  navigation,
  route,
}): ReactElement => {
  const insets = useSafeAreaInsets();
  const isOffline = useIsOffline();
  const modelChoice = useAiModel('trip_planner');
  const { fetchStageCountryPlaceAndMediaData } = useAppData();

  const [planId, setPlanId] = useState<number | undefined>(
    route.params?.planId,
  );
  const [plan, setPlan] = useState<TripPlan | undefined>();
  const [isLoading, setIsLoading] = useState(planId !== undefined);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [input, setInput] = useState('');
  // The message that is being answered, shown until the answer is there
  const [pending, setPending] = useState<string | undefined>();
  const [elapsed, setElapsed] = useState(0);
  const [turnError, setTurnError] = useState<
    { text: string; costUsd?: number } | undefined
  >();
  const [lastCost, setLastCost] = useState<number | undefined>();
  const [showDraft, setShowDraft] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // A turn can outlast the screen; its result is then dropped.
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    navigation.setOptions({ title: plan?.title ?? 'Plan a trip' });
  }, [navigation, plan?.title]);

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

  // Counts the seconds of a running turn, so a long wait looks alive
  useEffect(() => {
    if (pending === undefined) return;
    setElapsed(0);
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [pending]);

  async function handleSend(text = input) {
    const message = text.trim();
    if (message === '' || pending !== undefined) return;
    setInput('');
    setPending(message);
    setTurnError(undefined);
    setLastCost(undefined);

    const response =
      planId === undefined
        ? await startTripPlan(message, modelChoice.model)
        : await sendTripPlanMessage(planId, message, modelChoice.model);
    if (!isMounted.current) return;
    setPending(undefined);

    if (response.plan) {
      setPlan(response.plan);
      setPlanId(response.plan.id);
      navigation.setParams({ planId: response.plan.id });
      setLastCost(response.costUsd);
      return;
    }
    // Keep the message, so it can be sent again
    setInput(message);
    setTurnError({
      text: response.error ?? 'The planner could not answer.',
      costUsd: response.costUsd,
    });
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

  function openJourney(journeyId: number) {
    navigation.navigate('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: { journeyId },
    });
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
  const isImported = plan?.status === 'imported';
  const isSending = pending !== undefined;
  const canSend = input.trim() !== '' && !isSending && !isOffline;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {plan?.draft && (
        <DraftCard
          draft={plan.draft}
          errors={plan.draftErrors}
          onView={() => setShowDraft(true)}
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
        {chat.length === 0 && !isSending && (
          <View style={styles.intro}>
            <Ionicons
              name={Icons.sparkles}
              size={36}
              color={GlobalStyles.colors.primary}
            />
            <Text style={styles.introTitle}>Plan a trip with Claude</Text>
            <Text style={styles.hint}>
              Describe your trip: where, when, how long, how you like to travel
              and your budget. Claude researches routes, connections and stays,
              asks if something is unclear and writes a draft journey. You look
              at the draft before anything is saved.
            </Text>
            {EXAMPLES.map((example) => (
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

        {pending !== undefined && (
          <>
            <ChatBubble role='user' text={pending} />
            <View style={styles.working} accessibilityLiveRegion='polite'>
              <ActivityIndicator color={GlobalStyles.colors.primary} />
              <View style={styles.workingText}>
                <Text style={styles.workingTitle}>
                  {modelName(modelChoice)} is researching…{' '}
                  {formatElapsed(elapsed)}
                </Text>
                <Text style={styles.hint}>
                  This can take a few minutes. Keep the app open.
                </Text>
              </View>
            </View>
          </>
        )}

        {turnError && (
          <View style={styles.turnError}>
            <Text style={styles.error}>{turnError.text}</Text>
            {turnError.costUsd !== undefined && (
              <Text style={styles.cost}>
                This attempt cost {formatCost(turnError.costUsd)}.
              </Text>
            )}
            {planId !== undefined && (
              // The answer may have arrived although the connection broke
              <Text
                style={styles.reload}
                onPress={() => loadPlan(planId)}
                accessibilityRole='button'
              >
                Reload the chat
              </Text>
            )}
          </View>
        )}

        {lastCost !== undefined && !isSending && (
          <Text style={styles.costLine}>
            This answer cost {formatCost(lastCost)} · chat so far{' '}
            {formatCost(plan?.costUsd ?? lastCost)}
          </Text>
        )}
      </ScrollView>

      {isImported ? (
        <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
          <Text style={styles.hint}>This draft is now a journey.</Text>
          {plan?.journeyId != null && (
            <Button
              colorScheme={ColorScheme.primary}
              onPress={() => openJourney(plan.journeyId!)}
            >
              Open journey
            </Button>
          )}
        </View>
      ) : (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <AiModelPicker
            feature='trip_planner'
            choice={modelChoice}
            requestName='answer'
            disabled={isSending}
          />
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={
                chat.length === 0 ? 'Describe your trip…' : 'Your answer…'
              }
              placeholderTextColor={GlobalStyles.colors.inkMuted}
              accessibilityLabel='Message to the planner'
              maxLength={MAX_MESSAGE_LENGTH}
              editable={!isSending}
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
          canImport={!isImported}
          isImporting={isImporting}
          onImport={handleImport}
          onClose={() => setShowDraft(false)}
        />
      )}
    </KeyboardAvoidingView>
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
  working: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    padding: 12,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  workingText: {
    flex: 1,
    alignItems: 'flex-start',
  },
  workingTitle: {
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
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
