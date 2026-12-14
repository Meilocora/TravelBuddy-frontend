import { ReactElement, useContext, useState } from 'react';
import { Pressable, StyleSheet, View, Text } from 'react-native';

import ElementTitle from '../UI/list/ElementTitle';
import { GlobalStyles } from '../../constants/styles';
import { Icons, Transportation, TransportationType } from '../../models';
import IconButton from '../UI/IconButton';
import { TransportElementInfopoint } from './contentbox/TransportationElement';
import {
  formatAmount,
  formatCountdown,
  formatDateTimeString,
  formatDuration,
  validateIsOverDateTime,
} from '../../utils';
import Link from '../UI/Link';
import { UserContext } from '../../store/user-context';

interface TransportationBoxProps {
  // Arrivals of the stage, sorted by departure (as delivered by the backend)
  transportations: Transportation[];
  stageIsOver: boolean;
  onPressEdit: (transportationId: number) => void;
  customCountryId?: number;
}

const TransportationBox: React.FC<TransportationBoxProps> = ({
  transportations,
  stageIsOver,
  onPressEdit,
  customCountryId,
}): ReactElement => {
  const userCtx = useContext(UserContext);
  const [openInfoBox, setOpenInfoBox] = useState(false);

  const nextTransportation = transportations.find(
    (transportation) =>
      !validateIsOverDateTime(
        transportation.start_time,
        transportation.start_time_offset,
        userCtx.timezoneoffset,
      ),
  );
  const countdown = nextTransportation
    ? formatCountdown(
        nextTransportation.start_time,
        nextTransportation.start_time_offset,
        userCtx.timezoneoffset,
      )
    : undefined;

  const title =
    transportations.length === 1
      ? 'Transportation'
      : `Transportations (${transportations.length})`;

  return (
    <View
      style={[
        styles.outerContainer,
        stageIsOver && styles.inactiveOuterContainer,
      ]}
    >
      <Pressable
        onPress={() => setOpenInfoBox((prevState) => !prevState)}
        android_ripple={{ color: GlobalStyles.colors.primarySoft }}
        style={({ pressed }) => [
          styles.innerContainer,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.mainInfoContainer}>
          <ElementTitle style={styles.title}>{title}</ElementTitle>
          <Text style={styles.comment}>
            {countdown ? `Next departure in: ${countdown}` : 'All departed'}
          </Text>
        </View>
        {openInfoBox &&
          transportations.map((transportation) => (
            <TransportationBoxItem
              key={transportation.id}
              transportation={transportation}
              onPressEdit={onPressEdit}
              customCountryId={customCountryId}
            />
          ))}
      </Pressable>
    </View>
  );
};

interface TransportationBoxItemProps {
  transportation: Transportation;
  onPressEdit: (transportationId: number) => void;
  customCountryId?: number;
}

const TransportationBoxItem: React.FC<TransportationBoxItemProps> = ({
  transportation,
  onPressEdit,
  customCountryId,
}): ReactElement => {
  const duration = formatDuration(
    transportation.start_time,
    transportation.start_time_offset,
    transportation.arrival_time,
    transportation.arrival_time_offset,
  );

  const infoPointsData = [
    {
      subtitle: 'Departure',
      data: `${formatDateTimeString(transportation.start_time)} at ${
        transportation.place_of_departure
      }`,
      location: {
        title: transportation.place_of_departure,
        lat: transportation.departure_latitude,
        lng: transportation.departure_longitude,
      },
    },
    {
      subtitle: 'Arrival',
      data: `${formatDateTimeString(transportation.arrival_time)} at ${
        transportation.place_of_arrival
      }`,
      location: {
        title: transportation.place_of_arrival,
        lat: transportation.arrival_latitude,
        lng: transportation.arrival_longitude,
      },
    },
    {
      subtitle: 'Details',
      data: `${duration} by ${transportation.type} (${formatAmount(
        transportation.transportation_costs,
      )})`,
    },
  ];

  return (
    <View style={styles.itemContainer}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemTitle}>{transportation.type}</Text>
        <IconButton
          icon={Icons.edit}
          color={GlobalStyles.colors.primaryDark}
          onPress={() => onPressEdit(transportation.id)}
          requiresConnection
          style={styles.button}
        />
      </View>
      {infoPointsData.map((infoPoint, index) => (
        <TransportElementInfopoint
          key={index}
          subtitle={infoPoint.subtitle}
          data={infoPoint.data}
          location={infoPoint.location}
          colorScheme='complementary'
          transportationType={transportation.type as TransportationType}
          customCountryId={customCountryId}
        />
      ))}
      {transportation.link && (
        <Link link={transportation.link} style={styles.link} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  outerContainer: {
    width: '100%',
    marginTop: 12,
    borderRadius: GlobalStyles.radius.md,
    overflow: 'hidden',
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  inactiveOuterContainer: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  innerContainer: {
    marginHorizontal: 12,
    marginVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainInfoContainer: {
    width: '100%',
  },
  comment: {
    textAlign: 'center',
    fontSize: 13,
    color: GlobalStyles.colors.primaryText,
  },
  itemContainer: {
    width: '100%',
    marginTop: 8,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.primaryBg,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemTitle: {
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
  },
  pressed: {
    opacity: 0.5,
  },
  button: {
    width: 'auto',
  },
  link: {
    marginHorizontal: 'auto',
  },
});

export default TransportationBox;
