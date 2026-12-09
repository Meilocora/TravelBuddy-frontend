import { ReactElement, useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlobalStyles } from '../../constants/styles';
import { Icons, Journey } from '../../models';
import {
  formatDurationToDays,
  getDateProgress,
  parseEndDate,
} from '../../utils';
import IconButton from '../UI/IconButton';
import { MediumContext } from '../../store/medium-context';

interface OverviewDetailsProps {
  journey: Journey;
}

const OverviewDetails: React.FC<OverviewDetailsProps> = ({
  journey,
}): ReactElement => {
  const mediumCtx = useContext(MediumContext);

  const moneyAvailable = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(journey.costs.budget);
  const moneyPlanned = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(journey.costs.spent_money);
  const budgetExceeded = journey.costs.spent_money > journey.costs.budget;

  const durationInDays = formatDurationToDays(
    journey.scheduled_start_time,
    journey.scheduled_end_time
  );
  // 0 before the journey starts, today counts as an elapsed day
  const elapsedDays =
    getDateProgress(journey.scheduled_start_time, journey.scheduled_end_time)
      ?.currentDay ?? 0;

  const visitedCountries = new Set<string>();
  const countriesQty = journey.countries.length;
  let completedStagesQty = 0;
  let stagesQty = 0;
  let completedPlacesToVisitQty = 0;
  let placesToVisitQty = 0;
  let completedActivitiesQty = 0;
  let activitiesQty = 0;

  let stageIds: number[] = [];

  for (const stage of journey.stages ?? []) {
    stagesQty += 1;
    stageIds.push(stage.id);
    const stageIsOver = parseEndDate(stage.scheduled_end_time) < new Date();
    if (stageIsOver) {
      completedStagesQty += 1;
      stage.country && visitedCountries.add(stage.country.name);
    }
    for (const place of stage.placesToVisit ?? []) {
      placesToVisitQty += 1;
      place.visited ? (completedPlacesToVisitQty += 1) : undefined;
    }
    for (const _activity of stage.activities ?? []) {
      activitiesQty += 1;
      stageIsOver ? (completedActivitiesQty += 1) : undefined;
    }
  }

  const media = mediumCtx.media.filter(
    (m) => m.stageId && stageIds.includes(m.stageId)
  ).length;

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        <View style={styles.element}>
          <Text style={styles.subtitle}>Countries</Text>
          <Text style={styles.text}>
            {visitedCountries.size.toString()} / {countriesQty.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <Text style={styles.subtitle}>Stages</Text>
          <Text style={styles.text}>
            {completedStagesQty.toString()} / {stagesQty.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <IconButton
            icon={Icons.duration}
            onPress={() => {}}
            color={GlobalStyles.colors.grayMedium}
            containerStyle={styles.icon}
          />
          <Text style={styles.text}>
            {elapsedDays} / {durationInDays} days
          </Text>
        </View>
        <View style={styles.element}>
          <IconButton
            icon={Icons.location}
            onPress={() => {}}
            color={GlobalStyles.colors.grayMedium}
            containerStyle={styles.icon}
          />
          <Text style={styles.text}>
            {completedPlacesToVisitQty.toString()} /{' '}
            {placesToVisitQty.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <IconButton
            icon={Icons.images}
            onPress={() => {}}
            color={GlobalStyles.colors.grayMedium}
            containerStyle={styles.icon}
          />
          <Text style={styles.text}>{media}</Text>
        </View>
        <View style={styles.element}>
          <IconButton
            icon={Icons.currency}
            onPress={() => {}}
            color={
              budgetExceeded
                ? GlobalStyles.colors.error200
                : GlobalStyles.colors.grayMedium
            }
            containerStyle={styles.icon}
          />
          <Text style={[styles.text, budgetExceeded && styles.errorText]}>
            {moneyPlanned} / {moneyAvailable}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginHorizontal: 'auto',
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-evenly',
    flexWrap: 'wrap',
    marginHorizontal: 'auto',
  },
  element: {
    alignItems: 'center',
    marginTop: 10,
    marginHorizontal: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
    width: '40%',
    borderColor: GlobalStyles.colors.grayDark,
    borderWidth: 0.75,
    borderRadius: 10,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: GlobalStyles.colors.grayMedium,
  },
  text: {
    color: GlobalStyles.colors.grayDark,
  },
  errorText: {
    color: GlobalStyles.colors.error200,
  },
  icon: {
    marginVertical: 0,
    paddingVertical: 0,
  },
});

export default OverviewDetails;
