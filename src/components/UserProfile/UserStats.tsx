import { ReactElement, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlobalStyles } from '../../constants/styles';
import { Icons, Journey } from '../../models';
import {
  formatDurationToDays,
  getDateProgress,
  parseEndDate,
} from '../../utils';
import IconButton from '../UI/IconButton';
import { CustomCountryContext } from '../../store/custom-country-context';
import { MediumContext } from '../../store/medium-context';
import { fetchAiCosts } from '../../utils/http/user';
import { formatCost } from '../../utils/placeSuggestions';

interface UserStatsProps {
  journeys: Journey[];
}

interface AiCosts {
  totalUsd: number;
  requests: number;
}

/** The AI total as shown in the stats, e.g. "$0.42". */
function formatAiTotal(totalUsd: number): string {
  return totalUsd === 0 ? '$0.00' : formatCost(totalUsd);
}

const UserStats: React.FC<UserStatsProps> = ({ journeys }): ReactElement => {
  const customCountryCtx = useContext(CustomCountryContext);
  const mediumCtx = useContext(MediumContext);
  // Undefined until loaded, and offline: the costs live only in the backend.
  const [aiCosts, setAiCosts] = useState<AiCosts>();

  useEffect(() => {
    let isMounted = true;
    fetchAiCosts().then((result) => {
      if (
        isMounted &&
        result.totalUsd !== undefined &&
        result.requests !== undefined
      ) {
        setAiCosts({ totalUsd: result.totalUsd, requests: result.requests });
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const totalBudget = journeys.reduce(
    (sum, journey) => sum + (journey.costs?.budget || 0),
    0,
  );

  const formattedTotalBudget = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(totalBudget);

  const totalMoneySpent = journeys.reduce(
    (sum, journey) => sum + (journey.costs?.spent_money || 0),
    0,
  );
  const formattedTotalMoneySpent = new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(totalMoneySpent);

  const budgetExceeded = totalMoneySpent > totalBudget;

  let completedTraveldays = 0;
  let plannedTravelDays = 0;
  let completedJourneys = 0;
  let plannedJourneys = 0;
  const countriesList: string[] = [];
  const visitedCountriesList: string[] = [];
  let completedStages = 0;
  let plannedStages = 0;
  const media = mediumCtx.media.length;

  for (const journey of journeys) {
    journey.countries.forEach((country) => {
      countriesList.push(country.name);
    });

    const durationInDays = formatDurationToDays(
      journey.scheduled_start_time,
      journey.scheduled_end_time,
    );
    // 0 for upcoming journeys, capped at the journey's duration
    const elapsedDays =
      getDateProgress(journey.scheduled_start_time, journey.scheduled_end_time)
        ?.currentDay ?? 0;
    completedTraveldays += Math.min(elapsedDays, durationInDays);
    plannedTravelDays += durationInDays;
    plannedJourneys += 1;

    parseEndDate(journey.scheduled_end_time) < new Date()
      ? (completedJourneys += 1)
      : undefined;

    for (const stage of journey.stages ?? []) {
      plannedStages += 1;
      if (parseEndDate(stage.scheduled_end_time) < new Date()) {
        completedStages += 1;
        stage.country && visitedCountriesList.push(stage.country.name);
      }
    }
  }

  const uniqueVisitedCountries = [...new Set(visitedCountriesList)];
  const uniqueCountries = [...new Set(countriesList)];

  const visitedCountries = uniqueVisitedCountries.length;
  const plannedCountries = uniqueCountries.length;

  let plannedPlacesToVisit = 0;
  let visitedPlaces = 0;
  const customCountries = customCountryCtx.customCountries;
  if (customCountries) {
    for (const customCountry of customCountries) {
      if (!customCountry.placesToVisit) {
        continue;
      }
      for (const place of customCountry.placesToVisit) {
        plannedPlacesToVisit += 1;
        place.visited ? (visitedPlaces += 1) : undefined;
      }
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Stats</Text>
      <View style={styles.innerContainer}>
        <View style={styles.element}>
          <IconButton
            icon={Icons.duration}
            onPress={() => {}}
            color={GlobalStyles.colors.inkMuted}
            containerStyle={styles.icon}
          />
          <Text style={styles.text}>
            {completedTraveldays.toString()} / {plannedTravelDays.toString()}{' '}
            days
          </Text>
        </View>
        <View style={styles.element}>
          <Text style={styles.subtitle}>Visited Countries</Text>
          <Text style={styles.text}>
            {visitedCountries.toString()} / {plannedCountries.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <IconButton
            icon={Icons.location}
            onPress={() => {}}
            color={GlobalStyles.colors.inkMuted}
            containerStyle={styles.icon}
          />
          <Text style={styles.text}>
            {visitedPlaces.toString()} / {plannedPlacesToVisit.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <Text style={styles.subtitle}>Journeys</Text>
          <Text style={styles.text}>
            {completedJourneys.toString()} / {plannedJourneys.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <Text style={styles.subtitle}>Stages</Text>
          <Text style={styles.text}>
            {completedStages.toString()} / {plannedStages.toString()}
          </Text>
        </View>
        <View style={styles.element}>
          <IconButton
            icon={Icons.images}
            onPress={() => {}}
            color={GlobalStyles.colors.inkMuted}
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
                ? GlobalStyles.colors.danger
                : GlobalStyles.colors.inkMuted
            }
            containerStyle={styles.icon}
          />
          <Text style={[styles.text, budgetExceeded && styles.errorText]}>
            {formattedTotalMoneySpent} / {formattedTotalBudget}
          </Text>
        </View>
        {aiCosts && (
          <View style={styles.element}>
            <IconButton
              icon={Icons.sparkles}
              onPress={() => {}}
              color={GlobalStyles.colors.inkMuted}
              containerStyle={styles.icon}
            />
            <Text style={styles.text}>{formatAiTotal(aiCosts.totalUsd)}</Text>
            <Text style={styles.subtitle}>
              AI · {aiCosts.requests}{' '}
              {aiCosts.requests === 1 ? 'request' : 'requests'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginHorizontal: 'auto',
    marginTop: 5,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
    marginHorizontal: 20,
    marginTop: 8,
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-evenly',
    flexWrap: 'wrap',
    marginHorizontal: 'auto',
  },
  element: {
    alignItems: 'flex-start',
    gap: 2,
    marginTop: 10,
    marginHorizontal: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    width: '44%',
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
  text: {
    fontSize: 17,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  errorText: {
    color: GlobalStyles.colors.danger,
  },
  icon: {
    marginVertical: 0,
    paddingVertical: 0,
  },
});

export default UserStats;
