import { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlobalStyles } from '../../../constants/styles';

interface VisitedProgressProps {
  visited: number;
  total: number;
}

/** Bar with "5 of 12 visited". */
const VisitedProgress: React.FC<VisitedProgressProps> = ({
  visited,
  total,
}): ReactElement => {
  const share = total > 0 ? (visited / total) * 100 : 0;

  return (
    <View style={styles.row}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${share}%` }]} />
      </View>
      <Text style={styles.text}>
        {visited} of {total} visited
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: GlobalStyles.colors.line,
  },
  fill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: GlobalStyles.colors.primary,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
    color: GlobalStyles.colors.inkMuted,
  },
});

export default VisitedProgress;
