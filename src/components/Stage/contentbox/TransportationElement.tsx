import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  ButtonMode,
  ColorScheme,
  Location,
  LocationType,
  MapLocation,
  StackParamList,
  Transportation,
  TransportationType,
} from '../../../models';
import Button from '../../UI/Button';
import { GlobalStyles } from '../../../constants/styles';
import {
  formatAmount,
  formatDateTimeString,
  formatDuration,
  validateIsOverDateTime,
} from '../../../utils';
import Link from '../../UI/Link';
import TextLink from '../../UI/TextLink';
import { useContext } from 'react';
import { UserContext } from '../../../store/user-context';

interface TransportElementInfopointProps {
  subtitle: string;
  data: string;
  location?: MapLocation;
  colorScheme: 'accent' | 'complementary';
  transportationType: TransportationType;
  done?: boolean;
  customCountryId?: number;
}

export const TransportElementInfopoint: React.FC<
  TransportElementInfopointProps
> = ({
  subtitle,
  data,
  location,
  colorScheme,
  transportationType,
  done,
  customCountryId,
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<StackParamList>>();

  function handleShowLocation() {
    const mapLocation: Location = {
      belonging: 'Undefined',
      locationType:
        `transportation_${subtitle.toLowerCase()}` as unknown as LocationType,
      data: {
        name: location?.title!,
        latitude: location?.lat!,
        longitude: location?.lng!,
      },
      transportationType: transportationType,
      done: done ? done : false,
    };
    navigation.navigate('ShowMap', {
      location: mapLocation,
      colorScheme: colorScheme,
      customCountryIds: customCountryId ? [customCountryId] : [],
    });
  }

  return (
    <View style={infoPointStyles.innerContainer}>
      <View style={infoPointStyles.subtitleContainer}>
        {location ? (
          <TextLink
            onPress={handleShowLocation}
            textStyle={infoPointStyles.locationLink}
          >
            {subtitle}:
          </TextLink>
        ) : (
          <Text style={infoPointStyles.subtitle}>{subtitle}:</Text>
        )}
      </View>
      <View style={infoPointStyles.data}>
        <Text>{data}</Text>
      </View>
    </View>
  );
};

const infoPointStyles = StyleSheet.create({
  innerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 3,
  },
  subtitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '30%',
  },
  subtitle: {
    fontWeight: 'bold',
  },
  data: {
    width: '70%',
    overflow: 'hidden',
  },
  locationLink: {
    color: 'blue',
    fontWeight: 'bold',
    textDecorationLine: 'underline',
  },
});

interface TransportationElementProps {
  // Arrivals of the stage, sorted by departure (as delivered by the backend)
  transportations: Transportation[];
  handleAdd: () => void;
  handleEdit: (id: number) => void;
  stageIsOver?: boolean;
  customCountryId?: number;
}

const TransportationElement: React.FC<TransportationElementProps> = ({
  transportations,
  handleAdd,
  handleEdit,
  customCountryId,
}) => {
  return (
    <View style={styles.container}>
      {transportations.length === 0 && (
        <Text style={styles.infoText}>No transportation found...</Text>
      )}
      {transportations.map((transportation, index) => (
        <View
          key={transportation.id}
          style={[styles.itemContainer, index > 0 && styles.itemSeparator]}
        >
          <TransportationItem
            transportation={transportation}
            handleEdit={handleEdit}
            customCountryId={customCountryId}
          />
        </View>
      ))}
      <View style={styles.buttonContainer}>
        <Button
          onPress={handleAdd}
          colorScheme={ColorScheme.complementary}
          mode={ButtonMode.flat}
        >
          Add Transportation
        </Button>
      </View>
    </View>
  );
};

interface TransportationItemProps {
  transportation: Transportation;
  handleEdit: (id: number) => void;
  customCountryId?: number;
}

const TransportationItem: React.FC<TransportationItemProps> = ({
  transportation,
  handleEdit,
  customCountryId,
}) => {
  const userCtx = useContext(UserContext);

  const duration = formatDuration(
    transportation.start_time,
    transportation.start_time_offset,
    transportation.arrival_time,
    transportation.arrival_time_offset,
  );
  const doneStart = validateIsOverDateTime(
    transportation.start_time,
    transportation.start_time_offset,
    userCtx.timezoneoffset,
  );
  const doneArrival = validateIsOverDateTime(
    transportation.arrival_time,
    transportation.arrival_time_offset,
    userCtx.timezoneoffset,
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
      done: doneStart,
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
      done: doneArrival,
    },
    {
      subtitle: 'Details',
      data: `${duration} by ${transportation.type} (${formatAmount(
        transportation.transportation_costs,
      )})`,
    },
  ];

  return (
    <>
      {infoPointsData.map((infoPoint, index) => (
        <TransportElementInfopoint
          key={index}
          subtitle={infoPoint.subtitle}
          data={infoPoint.data}
          location={infoPoint.location}
          colorScheme='complementary'
          transportationType={transportation.type as TransportationType}
          done={infoPoint.done}
          customCountryId={customCountryId}
        />
      ))}
      {transportation.link && (
        <Link link={transportation.link} style={styles.link} />
      )}
      <View style={styles.buttonContainer}>
        <Button
          onPress={() => handleEdit(transportation.id)}
          colorScheme={ColorScheme.complementary}
        >
          Edit
        </Button>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  infoContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  infoText: {
    fontSize: 16,
    textAlign: 'center',
  },
  itemContainer: {
    width: '100%',
  },
  itemSeparator: {
    borderTopWidth: 1,
    borderTopColor: GlobalStyles.colors.primaryText,
    paddingTop: 6,
  },
  container: {
    flex: 1,
    flexDirection: 'column',
    flexWrap: 'wrap',
  },
  link: {
    marginHorizontal: 'auto',
    marginVertical: 0,
    paddingVertical: 0,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
  },
  icon: {
    marginVertical: 0,
    paddingVertical: 0,
  },
});

export default TransportationElement;
