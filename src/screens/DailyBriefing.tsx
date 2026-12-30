import { ReactElement, useContext, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Button from '../components/UI/Button';
import InfoText from '../components/UI/InfoText';
import {
  ButtonMode,
  ColorScheme,
  Icons,
  StackParamList,
  Transportation,
} from '../models';
import { GlobalStyles } from '../constants/styles';
import { StagesContext } from '../store/stages-context';
import {
  formatAmount,
  formatCountdown,
  formatDuration,
} from '../utils/formatting';
import {
  buildDailyBriefing,
  DailyBriefing as Briefing,
} from '../utils/dailyBriefing';

interface DailyBriefingProps {
  navigation: NativeStackNavigationProp<StackParamList, 'DailyBriefing'>;
  route: RouteProp<StackParamList, 'DailyBriefing'>;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "Tuesday, 4 May" */
export function longDate(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "10:00" of "04.05.2027 10:00" */
function time(dateTime: string): string {
  return dateTime.trim().split(/\s+/)[1] ?? '';
}

/** "4.5. 10:00" */
function dayAndTime(dateTime: string): string {
  const [day, clock = ''] = dateTime.trim().split(/\s+/);
  const [d, m] = day.split('.').map(Number);
  return `${d}.${m}. ${clock}`;
}

const Section: React.FC<{
  icon: Icons;
  title: string;
  children: React.ReactNode;
}> = ({ icon, title, children }) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <Ionicons name={icon} size={20} color={GlobalStyles.colors.primary} />
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
    {children}
  </View>
);

const Badge: React.FC<{ ok: boolean; children: string }> = ({
  ok,
  children,
}) => (
  <Text style={[styles.badge, ok ? styles.badgeOk : styles.badgeOpen]}>
    {children}
  </Text>
);

const TransportationRow: React.FC<{
  transportation: Transportation;
  label: string;
  now: Date;
}> = ({ transportation, label, now }) => {
  const countdown = formatCountdown(
    transportation.start_time,
    transportation.start_time_offset,
    undefined,
    now.getTime(),
  );
  const duration = formatDuration(
    transportation.start_time,
    transportation.start_time_offset,
    transportation.arrival_time,
    transportation.arrival_time_offset,
  );
  const departed = countdown === 'already departed';
  return (
    <View style={[styles.row, departed && styles.done]}>
      <Text style={styles.rowTime}>{label}</Text>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>
          {transportation.place_of_departure} →{' '}
          {transportation.place_of_arrival}
        </Text>
        <Text style={styles.muted}>
          {transportation.type}
          {duration ? ` · ${duration}` : ''}
          {departed ? ' · departed' : countdown ? ` · in ${countdown}` : ''}
        </Text>
      </View>
    </View>
  );
};

function stageLine(briefing: Briefing): string {
  const { stage, leavingStage, dayOfStage } = briefing;
  if (!stage) {
    return 'No stage planned for today';
  }
  if (leavingStage) {
    return `Travel day: ${leavingStage.title} → ${stage.title}`;
  }
  const country = stage.country?.name ? `, ${stage.country.name}` : '';
  return `${stage.title}${country} · day ${dayOfStage} of ${stage.duration_days}`;
}

const DailyBriefing: React.FC<DailyBriefingProps> = ({
  navigation,
  route,
}): ReactElement => {
  const { journeyId } = route.params;
  const stagesCtx = useContext(StagesContext);
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(() => new Date());

  // Countdowns and "today" stay current while the screen is open
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const journey = stagesCtx.findJourney(journeyId);
  const briefing = journey ? buildDailyBriefing(journey, now) : null;

  if (!journey || !briefing) {
    return (
      <View style={styles.root}>
        <InfoText content='This journey does not take place today.' />
      </View>
    );
  }

  const { money } = briefing;
  const things = briefing.activities.length + briefing.placesToVisit.length;
  const hasMoves =
    briefing.transportationsToday.length > 0 ||
    briefing.transportationsTomorrow.length > 0 ||
    !!briefing.nextTransportation;

  function openJourney() {
    stagesCtx.setSelectedJourneyId(journeyId);
    navigation.navigate('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: { journeyId },
    });
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={styles.hero}>
        <Text style={styles.date}>{longDate(now)}</Text>
        <Text style={styles.heroTitle}>{stageLine(briefing)}</Text>
        <Text style={styles.heroMuted}>
          Day {briefing.dayOfJourney} of {briefing.totalDays} · {journey.name}
          {briefing.isLastDay ? ' · last day' : ''}
        </Text>
      </View>

      {briefing.reminders.length > 0 && (
        <View style={styles.reminders} accessibilityLabel='Reminders'>
          {briefing.reminders.map((reminder) => (
            <View key={reminder} style={styles.reminder}>
              <Ionicons
                name={Icons.warning}
                size={18}
                color={GlobalStyles.colors.accentText}
              />
              <Text style={styles.reminderText}>{reminder}</Text>
            </View>
          ))}
        </View>
      )}

      {hasMoves && (
        <Section icon={Icons.train} title='On the move'>
          {briefing.transportationsToday.map((item) => (
            <TransportationRow
              key={item.id}
              transportation={item}
              label={time(item.start_time)}
              now={now}
            />
          ))}
          {briefing.transportationsTomorrow.length > 0 && (
            <Text style={styles.subheading}>Tomorrow</Text>
          )}
          {briefing.transportationsTomorrow.map((item) => (
            <TransportationRow
              key={item.id}
              transportation={item}
              label={time(item.start_time)}
              now={now}
            />
          ))}
          {briefing.nextTransportation && (
            <>
              <Text style={styles.subheading}>Next departure</Text>
              <TransportationRow
                transportation={briefing.nextTransportation}
                label={dayAndTime(briefing.nextTransportation.start_time)}
                now={now}
              />
            </>
          )}
        </Section>
      )}

      <Section icon={Icons.bed} title='Tonight'>
        {briefing.tonight ? (
          <>
            <View style={styles.inline}>
              <Text style={[styles.rowTitle, styles.flex]}>
                {briefing.tonight.accommodation.place}
              </Text>
              <Badge ok={briefing.tonight.accommodation.booked}>
                {briefing.tonight.accommodation.booked
                  ? 'Booked'
                  : 'Not booked'}
              </Badge>
            </View>
            {briefing.leavingStage && (
              <Text style={styles.muted}>
                New stay in {briefing.tonight.stage.title}
              </Text>
            )}
            {!!briefing.tonight.accommodation.link && (
              <Button
                mode={ButtonMode.flat}
                colorScheme={ColorScheme.primary}
                onPress={() =>
                  Linking.openURL(briefing.tonight!.accommodation.link)
                }
                requiresConnection
              >
                Open booking link
              </Button>
            )}
          </>
        ) : (
          <Text style={styles.muted}>
            {briefing.isLastDay
              ? 'Last day of the journey: no stay tonight.'
              : 'No stay entered for tonight.'}
          </Text>
        )}
        {briefing.stageTomorrow && (
          <Text style={styles.muted}>
            Tomorrow you move on to {briefing.stageTomorrow.title}.
          </Text>
        )}
      </Section>

      <Section icon={Icons.wallet} title='Money'>
        <View style={styles.inline}>
          <Text style={styles.flex}>Spent today</Text>
          <Text style={styles.amount}>{formatAmount(money.spentToday)}</Text>
        </View>
        {money.left >= 0 ? (
          <View style={styles.inline}>
            <Text style={styles.flex}>
              Left for {money.daysLeft} {money.daysLeft === 1 ? 'day' : 'days'}
            </Text>
            <Text style={styles.amount}>{formatAmount(money.left)}</Text>
          </View>
        ) : (
          <Text style={styles.over}>
            Over budget by {formatAmount(-money.left)}
          </Text>
        )}
        {money.perDay !== null && money.left > 0 && (
          <Text style={styles.muted}>
            About {formatAmount(money.perDay)} a day
          </Text>
        )}
      </Section>

      <Section
        icon={Icons.placesToVisit}
        title={briefing.stage ? `In ${briefing.stage.title}` : 'Plans'}
      >
        {things === 0 && (
          <Text style={styles.muted}>
            {briefing.placesTotal > 0
              ? 'All places of this stage are visited.'
              : 'No activities or places planned for this stage.'}
          </Text>
        )}
        {briefing.activities.map((activity) => (
          <View key={`activity-${activity.id}`} style={styles.inline}>
            <Ionicons
              name={Icons.activity}
              size={16}
              color={GlobalStyles.colors.inkMuted}
            />
            <Text style={styles.flex}>{activity.name}</Text>
            {activity.booked && <Badge ok>Booked</Badge>}
          </View>
        ))}
        {briefing.placesToVisit.length > 0 && (
          <Text style={styles.subheading}>
            Places to visit ({briefing.placesVisited} of {briefing.placesTotal}{' '}
            visited)
          </Text>
        )}
        {briefing.placesToVisit.map((place) => (
          <View key={`place-${place.id}`} style={styles.inline}>
            <Ionicons
              name={place.favorite ? Icons.star : Icons.placesToVisit}
              size={16}
              color={
                place.favorite
                  ? GlobalStyles.colors.favorite
                  : GlobalStyles.colors.inkMuted
              }
              accessibilityLabel={place.favorite ? 'Favorite' : undefined}
            />
            <Text style={styles.flex}>{place.name}</Text>
          </View>
        ))}
      </Section>

      <View style={styles.actions}>
        <Button
          colorScheme={ColorScheme.primary}
          onPress={openJourney}
          style={styles.flex}
        >
          Open journey
        </Button>
        <Button
          mode={ButtonMode.flat}
          colorScheme={ColorScheme.primary}
          onPress={() => navigation.navigate('TripPlanChat', { journeyId })}
          style={styles.flex}
          requiresConnection
        >
          Change with AI
        </Button>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: GlobalStyles.colors.bg,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  hero: {
    padding: 18,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.primary,
    gap: 4,
  },
  date: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.primarySoft,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: GlobalStyles.colors.onPrimary,
  },
  heroMuted: {
    fontSize: 14,
    color: GlobalStyles.colors.primarySoft,
  },
  reminders: {
    padding: 14,
    gap: 8,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  reminder: {
    flexDirection: 'row',
    gap: 8,
  },
  reminderText: {
    flex: 1,
    fontSize: 14,
    color: GlobalStyles.colors.accentText,
  },
  card: {
    padding: 16,
    gap: 8,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  subheading: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '700',
    color: GlobalStyles.colors.inkMuted,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  done: {
    opacity: 0.5,
  },
  rowTime: {
    minWidth: 48,
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  muted: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flex: {
    flex: 1,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  over: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.danger,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: GlobalStyles.radius.pill,
    overflow: 'hidden',
  },
  badgeOk: {
    color: GlobalStyles.colors.primaryText,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  badgeOpen: {
    color: GlobalStyles.colors.accentText,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
});

export default DailyBriefing;
