import { ReactElement, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../constants/styles';
import { ColorScheme, Icons, StackParamList, TripPlanSummary } from '../models';
import { deleteTripPlan, fetchTripPlans } from '../utils/http/trip_planner';
import { formatCost } from '../utils/placeSuggestions';
import Button from '../components/UI/Button';
import FloatingButton from '../components/UI/FloatingButton';
import IconButton from '../components/UI/IconButton';

interface TripPlansProps {
  navigation: NativeStackNavigationProp<StackParamList, 'TripPlans'>;
}

function updatedOn(plan: TripPlanSummary): string {
  const date = new Date(plan.updatedAt);
  return `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
}

export function statusText(plan: TripPlanSummary): string {
  if (plan.status === 'imported') return 'Created as a journey';
  if (plan.status === 'applied') return 'Changes applied';
  // A turn in the background outranks the draft
  if (plan.turnStatus === 'running') return 'Planner is working…';
  if (plan.turnStatus === 'failed') return 'Last message failed';
  if (plan.kind === 'edit')
    return plan.hasDraft ? 'Changes ready' : 'In planning';
  return plan.hasDraft ? 'Draft ready' : 'In planning';
}

/** The chats with the trip planner, newest first. */
const TripPlans: React.FC<TripPlansProps> = ({ navigation }): ReactElement => {
  const [plans, setPlans] = useState<TripPlanSummary[] | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    const response = await fetchTripPlans();
    if (response.plans) {
      setPlans(response.plans);
      setError(undefined);
    } else {
      setError(response.error ?? 'Could not load your trip plans!');
    }
  }

  // Reload when coming back from a chat, which may have changed a plan
  useFocusEffect(
    useCallback(() => {
      load();
    }, []),
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function handleDelete(plan: TripPlanSummary) {
    Alert.alert(
      'Delete this chat?',
      plan.status === 'imported' || plan.kind === 'edit'
        ? `"${plan.title}" is deleted. The journey stays as it is.`
        : `"${plan.title}" and its draft are deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const response = await deleteTripPlan(plan.id);
            if (response.error) {
              Alert.alert('Could not delete the chat', response.error);
              return;
            }
            setPlans((current) =>
              current?.filter((item) => item.id !== plan.id),
            );
          },
        },
      ],
    );
  }

  if (plans === undefined) {
    return (
      <View style={styles.centered}>
        {error ? (
          <>
            <Text style={styles.error}>{error}</Text>
            <Button colorScheme={ColorScheme.primary} onPress={load}>
              Reload
            </Button>
          </>
        ) : (
          <ActivityIndicator
            size='large'
            color={GlobalStyles.colors.primary}
            accessibilityLabel='Loading your trip plans'
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <FlatList
        data={plans}
        keyExtractor={(plan) => String(plan.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[GlobalStyles.colors.primary]}
            tintColor={GlobalStyles.colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name={Icons.sparkles}
              size={36}
              color={GlobalStyles.colors.primary}
            />
            <Text style={styles.emptyTitle}>No trip plans yet</Text>
            <Text style={styles.hint}>
              Tell Claude about your next trip. It researches and writes a draft
              journey you can check and then create.
            </Text>
            <Button
              colorScheme={ColorScheme.primary}
              onPress={() => navigation.navigate('TripPlanChat', {})}
              requiresConnection
            >
              Plan a trip
            </Button>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              navigation.navigate('TripPlanChat', { planId: item.id })
            }
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole='button'
            accessibilityLabel={item.title}
          >
            <View style={styles.rowText}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text
                style={[
                  styles.status,
                  item.hasDraft && styles.statusDraft,
                  item.status !== 'planning' && styles.statusImported,
                ]}
              >
                {statusText(item)}
              </Text>
              <Text style={styles.hint}>
                {updatedOn(item)} · cost {formatCost(item.costUsd)}
              </Text>
            </View>
            <IconButton
              icon={Icons.delete}
              size={22}
              color={GlobalStyles.colors.inkMuted}
              onPress={() => handleDelete(item)}
              requiresConnection
              accessibilityLabel={`Delete ${item.title}`}
            />
          </Pressable>
        )}
      />
      {plans.length > 0 && (
        <FloatingButton
          icon={Icons.add}
          onPress={() => navigation.navigate('TripPlanChat', {})}
          requiresConnection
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
  list: {
    flexGrow: 1,
    gap: 10,
    padding: 16,
    paddingBottom: 96,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  hint: {
    color: GlobalStyles.colors.inkMuted,
    textAlign: 'left',
    fontSize: 13,
  },
  error: {
    color: GlobalStyles.colors.dangerDark,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  pressed: {
    opacity: 0.85,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  status: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  statusDraft: {
    color: GlobalStyles.colors.accentText,
  },
  statusImported: {
    color: GlobalStyles.colors.primaryText,
  },
});

export default TripPlans;
