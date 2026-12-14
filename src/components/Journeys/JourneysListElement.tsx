import { View, StyleSheet, Text } from 'react-native';
import { ReactElement, useContext, useState } from 'react';
import { useNavigation, NavigationProp } from '@react-navigation/native';

import { ColorScheme, CustomCountry, Icons, Journey } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import {
  formatAmount,
  formatDateString,
  formatDurationToDays,
  validateIsOver,
} from '../../utils';
import CustomProgressBar from '../UI/CustomProgressBar';
import { StackParamList } from '../../models';
import ElementTitle from '../UI/list/ElementTitle';
import DetailArea, { ElementDetailInfo } from '../UI/list/DetailArea';
import IconButton from '../UI/IconButton';
import ElementComment from '../UI/list/ElementComment';
import { StagesContext } from '../../store/stages-context';
import CountryElement from '../UI/CountryElement';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { MediumContext } from '../../store/medium-context';
import LocalMediaList from '../Images/LocalMediaList';
import PressableScale from '../UI/PressableScale';

interface JourneyListElementProps {
  journey: Journey;
}

const JourneyListElement: React.FC<JourneyListElementProps> = ({
  journey,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);
  const mediumCtx = useContext(MediumContext);

  const [showMedia, setshowMedia] = useState(false);

  const moneyAvailable = formatAmount(journey.costs.budget);
  const moneyPlanned = formatAmount(journey.costs.spent_money);
  const startDate = formatDateString(journey.scheduled_start_time);
  const endDate = formatDateString(journey.scheduled_end_time);
  const durationInDays = formatDurationToDays(
    journey.scheduled_start_time,
    journey.scheduled_end_time,
  );
  let currentCountry: string;
  let countryList: CustomCountry[] = [];
  const stages = journey.stages ?? [];
  const stagesQty = stages.length;
  const stageIds: number[] = stages.map((stage) => stage.id);
  // Countries in the order of the stages, then the remaining journey countries
  for (const stage of stages) {
    if (stage.country && !countryList.some((c) => c.id === stage.country!.id)) {
      countryList.push(stage.country);
    }
    if (stage.currentStage && stage.country) {
      currentCountry = stage.country.name;
    }
  }

  for (const country of journey.countries) {
    if (!countryList.some((c) => c.name == country.name)) {
      countryList.push(country);
    }
  }

  const isOver = validateIsOver(journey.scheduled_end_time);
  const hasMedia = mediumCtx.hasMedia('Stages', undefined, stageIds);

  const elementDetailInfo: ElementDetailInfo[] = [
    { icon: Icons.duration, value: `${durationInDays} days` },
    {
      icon: Icons.currency,
      value: `${moneyPlanned} / ${moneyAvailable}`,
      textStyle: journey.costs.money_exceeded
        ? { color: GlobalStyles.colors.danger }
        : undefined,
    },
    { title: 'Stages', value: stagesQty.toString() },
  ];

  const navigationJourneyBottomTabs =
    useNavigation<NavigationProp<StackParamList>>();

  function handleOnPress() {
    stagesCtx.setSelectedJourneyId(journey.id);
    navigationJourneyBottomTabs.navigate('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: { journeyId: journey.id },
    });
  }

  const manageJourneyNavigation =
    useNavigation<BottomTabNavigationProp<StackParamList>>();

  function handleEdit() {
    manageJourneyNavigation.navigate('ManageJourney', {
      journeyId: journey.id,
    });
  }

  return (
    <>
      <LocalMediaList
        visible={showMedia}
        handleClose={() => setshowMedia(false)}
        stageIds={stageIds}
      />
      <PressableScale
        onPress={handleOnPress}
        accessibilityRole='button'
        accessibilityLabel={`Open ${journey.name}`}
        style={[styles.card, isOver && styles.cardOver]}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <ElementTitle>{journey.name}</ElementTitle>
            <ElementComment content={`${startDate} – ${endDate}`} />
          </View>
          <View style={styles.actions}>
            {journey.currentJourney && (
              <Text style={[styles.badge, styles.badgeOngoing]}>Ongoing</Text>
            )}
            {isOver && (
              <Text style={[styles.badge, styles.badgeOver]}>Completed</Text>
            )}
            {hasMedia && (
              <IconButton
                icon={Icons.images}
                color={GlobalStyles.colors.inkMuted}
                onPress={() => setshowMedia(true)}
                containerStyle={styles.iconButton}
              />
            )}
            <IconButton
              icon={Icons.edit}
              color={GlobalStyles.colors.inkMuted}
              onPress={handleEdit}
              requiresConnection
              containerStyle={styles.iconButton}
            />
          </View>
        </View>
        <DetailArea elementDetailInfo={elementDetailInfo} />
        {countryList.length > 0 && (
          <View style={styles.countryRow}>
            {countryList.map((country) => (
              <CountryElement
                country={country}
                currentCountry={country.name === currentCountry}
                key={`${country.id}+${journey.id}`}
              />
            ))}
          </View>
        )}
        <CustomProgressBar
          startDate={journey.scheduled_start_time}
          endDate={journey.scheduled_end_time}
          colorScheme={ColorScheme.primary}
          style={styles.progress}
        />
      </PressableScale>
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: 8,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  cardOver: {
    opacity: 0.65,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  headerText: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    margin: 0,
    padding: 6,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: GlobalStyles.radius.pill,
    overflow: 'hidden',
  },
  badgeOngoing: {
    color: GlobalStyles.colors.accentText,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  badgeOver: {
    color: GlobalStyles.colors.inkMuted,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  countryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  progress: {
    width: '100%',
    marginTop: 14,
    marginBottom: 0,
  },
});

export default JourneyListElement;
