import { ReactElement, useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { NavigationProp, useNavigation } from '@react-navigation/native';

import { Indicators, StagesContext } from '../../store/stages-context';
import {
  formatAmount,
  daysUntil,
  formatCountdown,
  formatDuration,
  formatRemainingDays,
  parseEndDate,
  toUtcTimestamp,
} from '../../utils';
import CurrentElement from './CurrentElement';
import {
  ColorScheme,
  Location,
  LocationType,
  StackParamList,
  TransportationType,
} from '../../models';
import { UserContext } from '../../store/user-context';

interface CurrentElementListProps {}

const CurrentElementList: React.FC<
  CurrentElementListProps
> = (): ReactElement => {
  const journeyNavigation = useNavigation<NavigationProp<StackParamList>>();
  const mapNavigation =
    useNavigation<NativeStackNavigationProp<StackParamList>>();

  const userCtx = useContext(UserContext);
  const stagesCtx = useContext(StagesContext);

  const currentJourney = stagesCtx.journeys.find(
    (journey) => journey.currentJourney
  );
  const nextJourney = stagesCtx.findNextJourney();

  const currentStage = stagesCtx.findCurrentStage();
  const currentCountry = currentStage?.country;
  const nextTransportation = stagesCtx.findNextTransportation();
  const connectedStage = stagesCtx.findTransportationsStage(
    nextTransportation?.id || 0
  );

  let content: ReactElement = <></>;

  function handleGoToNextJourney() {
    stagesCtx.setSelectedJourneyId(nextJourney!.id);
    journeyNavigation.navigate('JourneyBottomTabsNavigator', {
      screen: 'Planning',
      params: { journeyId: nextJourney!.id },
    });
  }

  // The briefing of the day; it links on to the journey
  function handleGoToStage() {
    stagesCtx.setSelectedJourneyId(currentJourney!.id);
    journeyNavigation.navigate('DailyBriefing', {
      journeyId: currentJourney!.id,
    });
  }

  function handleShowAccommodation() {
    const location: Location = {
      belonging: 'Undefined',
      locationType: LocationType.accommodation,
      data: {
        name: currentStage?.accommodation.place || '',
        latitude: currentStage?.accommodation.latitude!,
        longitude: currentStage?.accommodation.longitude!,
      },
      done: currentStage
        ? parseEndDate(currentStage.scheduled_end_time) < new Date()
        : false,
    };

    mapNavigation.navigate('ShowMap', {
      location: location,
      colorScheme: 'complementary',
      customCountryIds: currentCountry ? [currentCountry.id] : [],
    });
  }

  function handleShowTransportation() {
    const location: Location = {
      belonging: 'Undefined',
      locationType: LocationType.transportation_departure,
      transportationType: nextTransportation!.type as TransportationType,
      data: {
        name: nextTransportation?.type || '',
        latitude: nextTransportation?.departure_latitude!,
        longitude: nextTransportation?.departure_longitude!,
      },
      done: nextTransportation
        ? toUtcTimestamp(
            nextTransportation.start_time,
            nextTransportation.start_time_offset,
          ) < Date.now()
        : false,
    };

    mapNavigation.navigate('ShowMap', {
      location: location,
      colorScheme: 'complementary',
      customCountryIds: connectedStage?.country
        ? [connectedStage.country.id]
        : [],
    });
  }

  if (!currentJourney) {
    if (nextJourney) {
      const countDown = daysUntil(nextJourney!.scheduled_start_time);
      const description =
        countDown <= 0
          ? 'Starts today'
          : countDown === 1
            ? 'Starts tomorrow'
            : `Starts in ${countDown} days`;

      content = (
        <CurrentElement
          title={nextJourney!.name}
          subtitle='Next Journey'
          description={description}
          indicator={Indicators.nextJourney}
          onPress={handleGoToNextJourney}
        />
      );
    }
  } else {
    const duration = formatRemainingDays(currentStage?.scheduled_end_time);
    const countDownTransportation = formatCountdown(
      nextTransportation?.start_time,
      nextTransportation?.start_time_offset!,
      userCtx.timezoneoffset
    );
    const durationTransportation = formatDuration(
      nextTransportation?.start_time,
      nextTransportation?.start_time_offset,
      nextTransportation?.arrival_time,
      nextTransportation?.arrival_time_offset
    );
    content = (
      <>
        {currentStage && (
          <>
            <CurrentElement
              title={`"${currentStage!.title}"`}
              subtitle='Current Stage'
              description={`${
                currentCountry ? `${currentCountry.name} for ` : ''
              }${duration} days`}
              indicator={Indicators.currentStage}
              onPress={handleGoToStage}
              colorScheme={ColorScheme.complementary}
            />
            {!!currentStage.accommodation?.place && (
              <CurrentElement
                title={`"${currentStage!.accommodation.place}"`}
                subtitle='Current Accommodation'
                description={formatAmount(
                  currentStage.accommodation.costs
                )}
                indicator={Indicators.currentAccommodation}
                onPress={handleShowAccommodation}
                colorScheme={ColorScheme.complementary}
              />
            )}
          </>
        )}
        {nextTransportation && (
          <CurrentElement
            title={`${nextTransportation.type} (${durationTransportation})`}
            subtitle='Next Transportation'
            description={`In ${countDownTransportation}`}
            indicator={Indicators.nextTransportation}
            onPress={handleShowTransportation}
            colorScheme={ColorScheme.complementary}
          />
        )}
      </>
    );
  }

  return <View style={styles.container}>{content}</View>;
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 5,
    zIndex: 2,
  },
});

export default CurrentElementList;
