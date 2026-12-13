import React, { ReactElement, useContext, useState } from 'react';
import { View, StyleSheet, Pressable, Text } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import {
  ColorScheme,
  Icons,
  JourneyBottomTabsParamsList,
  Stage,
  StackParamList,
} from '../../models';
import ElementTitle from '../UI/list/ElementTitle';
import ElementComment from '../UI/list/ElementComment';
import {
  formatAmount,
  formatDateString,
  formatDuration,
  formatDurationToDays,
  validateIsOver,
} from '../../utils';
import { GlobalStyles } from '../../constants/styles';
import ContentBox from './contentbox/ContentBox';
import IconButton from '../UI/IconButton';
import DetailArea, { ElementDetailInfo } from '../UI/list/DetailArea';
import AccommodationBox from './AccommodationBox';
import TransportationBox from './TransportationBox';
import CustomProgressBar from '../UI/CustomProgressBar';
import BoatIcon from '../../../assets/boat.svg';
import CarIcon from '../../../assets/car.svg';
import BusIcon from '../../../assets/bus.svg';
import PlaneIcon from '../../../assets/plane.svg';
import TrainIcon from '../../../assets/train.svg';
import OtherIcon from '../../../assets/other.svg';
import { MediumContext } from '../../store/medium-context';
import LocalMediaList from '../Images/LocalMediaList';

const iconMap: { [key: string]: React.FC<any> } = {
  boat: BoatIcon,
  car: CarIcon,
  bus: BusIcon,
  plane: PlaneIcon,
  train: TrainIcon,
  other: OtherIcon,
};

interface StageListElementProps {
  journeyId: number;
  stage: Stage;
  onLongPress: () => void;
  isActive: boolean;
}

const StageListElement: React.FC<StageListElementProps> = ({
  journeyId,
  stage,
  onLongPress,
  isActive,
}): ReactElement => {
  const navigation =
    useNavigation<NativeStackNavigationProp<JourneyBottomTabsParamsList>>();
  const mapNavigation =
    useNavigation<BottomTabNavigationProp<JourneyBottomTabsParamsList>>();
  const countryNavigation = useNavigation<NavigationProp<StackParamList>>();

  const mediumCtx = useContext(MediumContext);

  const [isOpen, setIsOpen] = useState(false);
  const [showMedia, setShowMedia] = useState(false);

  const customCountryId = stage.country?.id;
  const transportations = stage.transportations ?? [];

  const startDate = formatDateString(stage.scheduled_start_time);
  const endDate = formatDateString(stage.scheduled_end_time);
  const durationInDays = formatDurationToDays(
    stage.scheduled_start_time,
    stage.scheduled_end_time,
  );
  const moneyAvailable = formatAmount(stage.costs.budget);
  const moneyPlanned = formatAmount(stage.costs.spent_money);
  const isOver = validateIsOver(stage.scheduled_end_time);
  const hasMedia = mediumCtx.hasMedia('Stage', stage.id);

  const elementDetailInfo: ElementDetailInfo[] = [
    {
      icon: Icons.duration,
      value: `${durationInDays} days`,
    },
    {
      icon: Icons.currency,
      value: `${moneyPlanned} / ${moneyAvailable}`,
      textStyle: stage.costs.money_exceeded
        ? { color: GlobalStyles.colors.error200, fontWeight: 'bold' }
        : undefined,
    },
  ];
  if (stage.country) {
    elementDetailInfo.push({
      icon: Icons.country,
      value: stage.country.name,
      onPress: handlePressCountryName,
    });
  }

  function handlePressCountryName() {
    if (customCountryId) {
      countryNavigation.navigate('ManageCustomCountry', {
        countryId: customCountryId,
      });
    }
  }

  function handleEdit() {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageStage',
      params: { journeyId: journeyId, stageId: stage.id },
    });
  }

  function handleEditTransportation(transportationId: number) {
    navigation.navigate('StageStackNavigator', {
      screen: 'ManageTransportation',
      params: {
        journeyId: journeyId,
        stageId: stage.id,
        transportationId: transportationId,
      },
    });
  }

  function handleTapMap() {
    mapNavigation.navigate('Map', { stage: stage });
  }

  return (
    <>
      <LocalMediaList
        visible={showMedia}
        handleClose={() => setShowMedia(false)}
        stageId={stage.id}
      />
      <View
        style={[
          styles.outerContainer,
          isOver && styles.inactiveOuterContainer,
          stage.currentStage && styles.currentOuterContainer,
        ]}
      >
        <View style={styles.buttonsContainer}>
          <IconButton
            icon={Icons.mapFilled}
            color={GlobalStyles.colors.purpleAccent}
            onPress={handleTapMap}
            containerStyle={styles.icon}
          />
          <IconButton
            icon={Icons.edit}
            color={GlobalStyles.colors.purpleAccent}
            onPress={handleEdit}
            requiresConnection
            containerStyle={styles.icon}
          />
          {hasMedia && (
            <IconButton
              icon={Icons.images}
              color={GlobalStyles.colors.purpleAccent}
              onPress={() => setShowMedia(true)}
              containerStyle={styles.icon}
            />
          )}
          {!isOpen ? (
            <IconButton
              icon={Icons.openDetails}
              onPress={() => setIsOpen(true)}
              color={GlobalStyles.colors.purpleAccent}
              containerStyle={styles.icon}
              size={30}
            />
          ) : (
            <IconButton
              icon={Icons.closeDetails}
              onPress={() => setIsOpen(false)}
              color={GlobalStyles.colors.purpleAccent}
              containerStyle={styles.icon}
              size={30}
            />
          )}
        </View>
        <Pressable
          onLongPress={onLongPress}
          style={({ pressed }) => pressed && styles.pressed}
          android_ripple={{ color: GlobalStyles.colors.purpleAccent }}
        >
          <View
            style={[
              styles.innerContainer,
              isActive && styles.activeInnerContainer,
            ]}
          >
            <View style={styles.headerContainer}>
              <ElementTitle>{`${stage.position.toString()}. ${
                stage.title
              }`}</ElementTitle>
            </View>
            <ElementComment content={`${startDate} - ${endDate}`} />
            {isOpen && (
              <>
                <DetailArea elementDetailInfo={elementDetailInfo} />
                {transportations.length > 0 && (
                  <TransportationBox
                    transportations={transportations}
                    stageIsOver={isOver}
                    onPressEdit={handleEditTransportation}
                    customCountryId={customCountryId}
                  />
                )}
                {stage.accommodation?.place && (
                  <AccommodationBox
                    stage={stage}
                    customCountryId={customCountryId}
                  />
                )}
                <ContentBox journeyId={journeyId} stage={stage} />
              </>
            )}
            {!isOpen && (
              <View style={styles.roughDetailsContainer}>
                {stage.accommodation?.place && (
                  <View style={styles.roughDetailsRow}>
                    <IconButton
                      icon={Icons.place}
                      onPress={() => {}}
                      color={GlobalStyles.colors.grayMedium}
                      size={18}
                      containerStyle={styles.icon}
                    />
                    <Text style={styles.text} numberOfLines={2}>
                      {stage.accommodation.place}
                    </Text>
                  </View>
                )}
                {transportations.map((transportation) => {
                  const IconComponent =
                    iconMap[transportation.type.toString().toLowerCase()] ||
                    OtherIcon;
                  const transportDuration = formatDuration(
                    transportation.start_time,
                    transportation.start_time_offset,
                    transportation.arrival_time,
                    transportation.arrival_time_offset,
                  );
                  return (
                    <View
                      style={styles.roughDetailsRow}
                      key={transportation.id}
                    >
                      <IconComponent
                        width={18}
                        height={18}
                        fill={GlobalStyles.colors.grayMedium}
                      />
                      <Text
                        style={{ marginLeft: 4 }}
                      >{`(${transportDuration})`}</Text>
                    </View>
                  );
                })}
              </View>
            )}
            <CustomProgressBar
              startDate={stage.scheduled_start_time}
              endDate={stage.scheduled_end_time}
              colorScheme={ColorScheme.complementary}
            />
          </View>
        </Pressable>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    borderColor: GlobalStyles.colors.purpleDark,
    borderWidth: 2,
    borderRadius: 20,
    marginHorizontal: 20,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    elevation: 4,
    shadowColor: GlobalStyles.colors.grayDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  currentOuterContainer: {
    borderColor: 'gold',
    elevation: 10,
    shadowColor: 'gold',
  },
  inactiveOuterContainer: {
    borderColor: GlobalStyles.colors.grayMedium,
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.6,
  },
  innerContainer: {
    backgroundColor: GlobalStyles.colors.purpleSoft,
    justifyContent: 'center',
    padding: 10,
  },
  activeInnerContainer: {
    opacity: 0.6,
  },
  headerContainer: {
    flex: 1,
    width: '80%',
    marginRight: '15%',
    justifyContent: 'center',
  },
  iconContainer: {
    flex: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonsContainer: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'center',
    zIndex: 1,
    right: 4,
    top: 5,
    flexWrap: 'wrap',
    width: 70,
  },
  icon: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    marginHorizontal: 0,
    marginVertical: 0,
  },
  roughDetailsContainer: {
    marginTop: 12,
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-evenly',
    flexWrap: 'wrap',
  },
  roughDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    maxWidth: '80%',
    flexWrap: 'wrap',
  },
});

export default StageListElement;
