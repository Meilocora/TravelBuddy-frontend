import { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { GlobalStyles } from '../../../constants/styles';

interface StageDatesProps {
  startDate: string;
  endDate: string;
  durationError: boolean;
}

const StageDates: React.FC<StageDatesProps> = ({
  startDate,
  endDate,
  durationError = false,
}): ReactElement => {
  return (
    <View style={styles.outerContainer}>
      <View style={styles.innerContainer}>
        <View style={styles.containerRow}>
          <Text style={styles.text}>Starts:</Text>
          <Text style={styles.dateText}>{startDate}</Text>
        </View>
        <View style={styles.containerRow}>
          <Text style={[styles.text, durationError && styles.errorText]}>
            Ends:
          </Text>
          <Text style={[styles.dateText, durationError && styles.errorText]}>
            {endDate}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  innerContainer: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    color: GlobalStyles.colors.ink,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: GlobalStyles.radius.md,
    fontSize: 16,
    marginVertical: 2,
  },
  containerRow: {
    marginVertical: 5.5,
    marginRight: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  text: {
    color: GlobalStyles.colors.ink,
    fontSize: 14,
    flexWrap: 'wrap',
  },
  errorText: {
    color: GlobalStyles.colors.danger,
  },
  dateText: {
    textAlign: 'right',
    color: GlobalStyles.colors.ink,
    fontSize: 14,
    flexWrap: 'wrap',
  },
});

export default StageDates;
