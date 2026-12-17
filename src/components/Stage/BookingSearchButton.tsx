import { ReactElement } from 'react';
import { Alert, Linking } from 'react-native';

import { ButtonMode, ColorScheme, Stage } from '../../models';
import { getBookingSearchUrl } from '../../utils/booking';
import Button from '../UI/Button';

interface BookingSearchButtonProps {
  stage: Stage;
}

/** Opens the Booking.com search for the stage; hidden if nothing is to book. */
const BookingSearchButton: React.FC<BookingSearchButtonProps> = ({
  stage,
}): ReactElement | null => {
  const url = getBookingSearchUrl(stage);
  if (!url) {
    return null;
  }

  async function handlePress() {
    try {
      await Linking.openURL(url!);
    } catch {
      Alert.alert('Could not open Booking.com', 'Please try again later.');
    }
  }

  return (
    <Button
      onPress={handlePress}
      colorScheme={ColorScheme.primary}
      mode={ButtonMode.flat}
      requiresConnection
    >
      Search on Booking.com
    </Button>
  );
};

export default BookingSearchButton;
