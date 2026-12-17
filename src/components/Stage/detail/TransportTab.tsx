import { ReactElement, useContext } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import {
  Journey,
  Location,
  LocationType,
  Stage,
  StackParamList,
  Transportation,
  TransportationType,
} from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import {
  formatAmount,
  formatDuration,
  formatDurationToDays,
  validateIsOverDateTime,
} from '../../../utils';
import { UserContext } from '../../../store/user-context';
import { useIsOffline } from '../../../utils/offline/connectivity';
import PressableScale from '../../UI/PressableScale';
import { getTransportIcon } from '../transportIcons';
import ActionChip from './ActionChip';
import EmptyState from './EmptyState';

interface TransportTabProps {
  stage: Stage;
  journey?: Journey;
  /** Add (no id) or edit a transportation; it belongs to the stage it arrives at. */
  onManage: (stageId: number, transportationId?: number) => void;
}

/** "01.10.2026 17:05" → { time: "17:05", date: "01.10." } */
function splitDateTime(value: string): { time: string; date: string } {
  const [date = '', time = ''] = value.split(/\s/);
  return { time, date: date.slice(0, 6) };
}

/**
 * Arrival into the stage and departure from it. A stage only stores the
 * transportation that arrives there, so the departure is the arrival of the
 * next stage.
 */
const TransportTab: React.FC<TransportTabProps> = ({
  stage,
  journey,
  onManage,
}): ReactElement => {
  const isOffline = useIsOffline();
  const arrivals = stage.transportations ?? [];
  const nextStage = journey?.stages?.find(
    (other) => other.position === stage.position + 1,
  );
  const departures = nextStage?.transportations ?? [];
  const days = formatDurationToDays(
    stage.scheduled_start_time,
    stage.scheduled_end_time,
  );

  return (
    <View style={styles.container}>
      <Text style={styles.section}>Arrival</Text>
      {arrivals.length === 0 ? (
        <EmptyState
          text={`How do you get to ${stage.title}?`}
          actionLabel='+ Add'
          onAction={() => onManage(stage.id)}
          disabled={isOffline}
        />
      ) : (
        arrivals.map((transportation) => (
          <TransportCard
            key={transportation.id}
            transportation={transportation}
            kind='Arrival'
            countryId={stage.country?.id}
            onPress={() => onManage(stage.id, transportation.id)}
          />
        ))
      )}

      <View style={styles.stay}>
        <Ionicons
          name='time-outline'
          size={16}
          color={GlobalStyles.colors.inkMuted}
        />
        <Text style={styles.stayText}>
          {days} {days === 1 ? 'day' : 'days'} in {stage.title}
        </Text>
      </View>

      <Text style={styles.section}>Departure</Text>
      {!nextStage ? (
        <EmptyState text='Last stage of the journey: no departure to plan.' />
      ) : departures.length === 0 ? (
        <EmptyState
          text={`How do you get on to ${nextStage.title}?`}
          actionLabel='+ Add'
          onAction={() => onManage(nextStage.id)}
          disabled={isOffline}
        />
      ) : (
        departures.map((transportation) => (
          <TransportCard
            key={transportation.id}
            transportation={transportation}
            kind='Departure'
            countryId={nextStage.country?.id}
            onPress={() => onManage(nextStage.id, transportation.id)}
          />
        ))
      )}
    </View>
  );
};

interface TransportCardProps {
  transportation: Transportation;
  kind: 'Arrival' | 'Departure';
  countryId?: number;
  onPress: () => void;
}

const TransportCard: React.FC<TransportCardProps> = ({
  transportation,
  kind,
  countryId,
  onPress,
}): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();
  const userCtx = useContext(UserContext);
  const isOffline = useIsOffline();

  const Icon = getTransportIcon(transportation.type);
  const start = splitDateTime(transportation.start_time);
  const arrival = splitDateTime(transportation.arrival_time);
  const duration = formatDuration(
    transportation.start_time,
    transportation.start_time_offset,
    transportation.arrival_time,
    transportation.arrival_time_offset,
  );
  const isDone = validateIsOverDateTime(
    transportation.arrival_time,
    transportation.arrival_time_offset,
    userCtx.timezoneoffset,
  );

  function handleShowOnMap(end: 'departure' | 'arrival') {
    const isDeparture = end === 'departure';
    const location: Location = {
      belonging: 'Undefined',
      locationType: isDeparture
        ? LocationType.transportation_departure
        : LocationType.transportation_arrival,
      transportationType: transportation.type as TransportationType,
      data: {
        name: isDeparture
          ? transportation.place_of_departure
          : transportation.place_of_arrival,
        latitude: (isDeparture
          ? transportation.departure_latitude
          : transportation.arrival_latitude)!,
        longitude: (isDeparture
          ? transportation.departure_longitude
          : transportation.arrival_longitude)!,
      },
      done: isDone,
    };
    navigation.navigate('ShowMap', {
      location,
      colorScheme: 'complementary',
      customCountryIds: countryId ? [countryId] : [],
    });
  }

  const hasDepartureLocation = !!(
    transportation.departure_latitude && transportation.departure_longitude
  );
  const hasArrivalLocation = !!(
    transportation.arrival_latitude && transportation.arrival_longitude
  );

  return (
    <PressableScale
      onPress={onPress}
      disabled={isOffline}
      scaleTo={0.98}
      accessibilityRole='button'
      accessibilityLabel={`${kind} by ${transportation.type} from ${transportation.place_of_departure} to ${transportation.place_of_arrival}. Edit`}
      style={[styles.card, isDone && styles.cardDone]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <Icon width={22} height={22} fill={GlobalStyles.colors.primary} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.kind}>
            {kind} · {transportation.type}
          </Text>
          <Text style={styles.route} numberOfLines={2}>
            {transportation.place_of_departure} →{' '}
            {transportation.place_of_arrival}
          </Text>
        </View>
        {transportation.transportation_costs > 0 && (
          <Text style={styles.costs}>
            {formatAmount(transportation.transportation_costs)}
          </Text>
        )}
      </View>

      <View style={styles.times}>
        <View>
          <Text style={styles.time}>{start.time}</Text>
          <Text style={styles.date}>{start.date}</Text>
        </View>
        <View style={styles.line}>
          <View style={styles.dash} />
          {duration && <Text style={styles.duration}>{duration}</Text>}
          <View style={styles.dash} />
        </View>
        <View style={styles.timeEnd}>
          <Text style={styles.time}>{arrival.time}</Text>
          <Text style={styles.date}>{arrival.date}</Text>
        </View>
      </View>

      {(hasDepartureLocation || hasArrivalLocation || transportation.link) && (
        <View style={styles.actions}>
          {hasDepartureLocation && (
            <ActionChip
              icon='location-outline'
              label='From'
              onPress={() => handleShowOnMap('departure')}
            />
          )}
          {hasArrivalLocation && (
            <ActionChip
              icon='location'
              label='To'
              onPress={() => handleShowOnMap('arrival')}
            />
          )}
          {transportation.link && (
            <ActionChip
              icon='link-outline'
              label='Booking'
              onPress={() => Linking.openURL(transportation.link!)}
            />
          )}
        </View>
      )}
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  section: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '800',
    color: GlobalStyles.colors.primaryText,
  },
  stay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  stayText: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  cardDone: {
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: GlobalStyles.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  headerText: {
    flex: 1,
  },
  kind: {
    fontSize: 11,
    fontWeight: '700',
    color: GlobalStyles.colors.inkMuted,
  },
  route: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  costs: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.inkMuted,
  },
  times: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  time: {
    fontSize: 20,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  date: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  timeEnd: {
    alignItems: 'flex-end',
  },
  line: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dash: {
    flex: 1,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: GlobalStyles.colors.line,
  },
  duration: {
    fontSize: 11,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

export default TransportTab;
