import { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import { Location, LocationType, Stage, StackParamList } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import {
  formatAmount,
  formatDurationToDays,
  parseEndDate,
} from '../../../utils';

interface StageSummaryProps {
  stage: Stage;
}

/** "01.10.2026" → "01.10." */
function shortDate(date: string): string {
  return date.slice(0, 6);
}

/** Three tiles under the header: dates, accommodation and budget. */
const StageSummary: React.FC<StageSummaryProps> = ({
  stage,
}): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();

  const days = formatDurationToDays(
    stage.scheduled_start_time,
    stage.scheduled_end_time,
  );
  const { budget, spent_money, money_exceeded } = stage.costs;
  const share = budget > 0 ? Math.min(spent_money / budget, 1) : 0;
  const accommodation = stage.accommodation;
  const hasStayLocation = !!(
    accommodation?.latitude && accommodation?.longitude
  );

  function handleShowStay() {
    const location: Location = {
      belonging: 'Undefined',
      locationType: LocationType.accommodation,
      data: {
        name: accommodation.place,
        latitude: accommodation.latitude,
        longitude: accommodation.longitude,
      },
      done: parseEndDate(stage.scheduled_end_time) < new Date(),
    };
    navigation.navigate('ShowMap', {
      location,
      colorScheme: 'complementary',
      customCountryIds: stage.country ? [stage.country.id] : [],
    });
  }

  return (
    <View style={styles.row}>
      <View style={styles.tile}>
        <Text style={styles.label} numberOfLines={1}>
          Dates · {days} {days === 1 ? 'day' : 'days'}
        </Text>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {shortDate(stage.scheduled_start_time)}–
          {shortDate(stage.scheduled_end_time)}
        </Text>
      </View>
      <Pressable
        style={styles.tile}
        onPress={handleShowStay}
        disabled={!hasStayLocation}
        accessibilityRole={hasStayLocation ? 'button' : undefined}
        accessibilityHint={hasStayLocation ? 'Shows the stay on the map' : undefined}
      >
        <Text style={styles.label} numberOfLines={1}>
          {accommodation?.place
            ? accommodation.booked
              ? 'Stay · booked'
              : 'Stay · not booked'
            : 'Stay'}
        </Text>
        <Text
          style={[styles.value, !accommodation?.place && styles.valueMuted]}
          numberOfLines={1}
        >
          {accommodation?.place || 'Not set'}
        </Text>
      </Pressable>
      <View style={styles.tile}>
        <Text style={styles.label} numberOfLines={1}>
          Budget
        </Text>
        <Text
          style={[styles.value, money_exceeded && styles.valueDanger]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatAmount(spent_money)} / {formatAmount(budget)}
        </Text>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${share * 100}%` },
              money_exceeded && styles.fillDanger,
            ]}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    gap: 3,
    padding: 10,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  value: {
    fontSize: 14,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  valueMuted: {
    color: GlobalStyles.colors.inkMuted,
    fontWeight: '600',
  },
  valueDanger: {
    color: GlobalStyles.colors.danger,
  },
  track: {
    height: 4,
    marginTop: 3,
    borderRadius: 2,
    backgroundColor: GlobalStyles.colors.line,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: GlobalStyles.colors.primary,
  },
  fillDanger: {
    backgroundColor: GlobalStyles.colors.danger,
  },
});

export default StageSummary;
