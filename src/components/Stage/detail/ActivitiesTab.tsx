import { ReactElement, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import {
  Activity,
  Icons,
  Location,
  LocationType,
  Stage,
  StackParamList,
} from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { layoutTransition, Motion } from '../../../constants/motion';
import { formatAmount, parseEndDate, validateIsOver } from '../../../utils';
import { useIsOffline } from '../../../utils/offline/connectivity';
import ActionChip from './ActionChip';
import EmptyState from './EmptyState';

interface ActivitiesTabProps {
  stage: Stage;
  onAdd: () => void;
  onEdit: (activityId: number) => void;
  onDelete: (activityId: number) => void;
}

/** Activities of the stage; a tap opens details and actions. */
const ActivitiesTab: React.FC<ActivitiesTabProps> = ({
  stage,
  onAdd,
  onEdit,
  onDelete,
}): ReactElement => {
  const isOffline = useIsOffline();
  const [openId, setOpenId] = useState<number | null>(null);
  const activities = stage.activities ?? [];
  const isOver = validateIsOver(stage.scheduled_end_time);

  if (activities.length === 0) {
    return (
      <EmptyState
        text={
          isOver
            ? 'No activities were planned for this stage.'
            : `Nothing planned in ${stage.title} yet.`
        }
        actionLabel={isOver ? undefined : '+ Add'}
        onAction={onAdd}
        disabled={isOffline}
      />
    );
  }

  return (
    <View style={styles.container}>
      {activities.map((activity) => (
        <ActivityCard
          key={activity.id}
          activity={activity}
          stage={stage}
          isOpen={openId === activity.id}
          onToggleOpen={() =>
            setOpenId((current) =>
              current === activity.id ? null : activity.id!,
            )
          }
          onEdit={() => onEdit(activity.id!)}
          onDelete={() => onDelete(activity.id!)}
        />
      ))}
    </View>
  );
};

interface ActivityCardProps {
  activity: Activity;
  stage: Stage;
  isOpen: boolean;
  onToggleOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  stage,
  isOpen,
  onToggleOpen,
  onEdit,
  onDelete,
}): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const hasLocation = !!(activity.latitude && activity.longitude);

  function handleShowOnMap() {
    const location: Location = {
      belonging: 'Undefined',
      locationType: LocationType.activity,
      data: {
        name: activity.place,
        latitude: activity.latitude!,
        longitude: activity.longitude!,
      },
      done: parseEndDate(stage.scheduled_end_time) < new Date(),
    };
    navigation.navigate('ShowMap', {
      location,
      colorScheme: 'complementary',
      customCountryIds: stage.country ? [stage.country.id] : [],
    });
  }

  function handleDelete() {
    Alert.alert(
      'Delete activity?',
      `"${activity.name}" will be removed from this stage.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ],
    );
  }

  return (
    <Animated.View layout={layoutTransition} style={styles.card}>
      <Pressable
        onPress={onToggleOpen}
        accessibilityRole='button'
        accessibilityState={{ expanded: isOpen }}
        style={styles.cardMain}
      >
        <View style={styles.iconBox}>
          <Ionicons
            name={Icons.activity}
            size={20}
            color={GlobalStyles.colors.primary}
          />
        </View>
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={isOpen ? undefined : 2}>
            {activity.name}
          </Text>
          {!!activity.place && (
            <Text style={styles.place} numberOfLines={1}>
              {activity.place}
            </Text>
          )}
        </View>
        <View style={styles.meta}>
          <Text style={styles.costs}>
            {activity.costs > 0 ? formatAmount(activity.costs) : 'Free'}
          </Text>
          <Text
            style={[styles.badge, activity.booked ? styles.booked : styles.open]}
          >
            {activity.booked ? 'Booked' : 'Not booked'}
          </Text>
        </View>
      </Pressable>
      {isOpen && (
        <Animated.View
          entering={FadeIn.duration(Motion.duration.base)}
          style={styles.details}
        >
          {!!activity.description && (
            <Text style={styles.description}>{activity.description}</Text>
          )}
          <View style={styles.actions}>
            {hasLocation && (
              <ActionChip
                icon='map-outline'
                label='Map'
                onPress={handleShowOnMap}
              />
            )}
            {!!activity.link && (
              <ActionChip
                icon='link-outline'
                label='Link'
                onPress={() => Linking.openURL(activity.link)}
              />
            )}
            <ActionChip
              icon='create-outline'
              label='Edit'
              onPress={onEdit}
              requiresConnection
            />
            <ActionChip
              icon='trash-outline'
              label='Delete'
              tone='danger'
              onPress={handleDelete}
              requiresConnection
            />
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  card: {
    padding: 14,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: GlobalStyles.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  text: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  place: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  meta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  costs: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: GlobalStyles.radius.pill,
    overflow: 'hidden',
  },
  booked: {
    color: GlobalStyles.colors.primaryText,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  open: {
    color: GlobalStyles.colors.accentText,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  details: {
    gap: 10,
    marginTop: 12,
    paddingLeft: 52,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: GlobalStyles.colors.ink,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default ActivitiesTab;
