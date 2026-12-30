import { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';

interface WrappingHeaderTitleProps {
  children: string;
  tintColor?: string;
}

/**
 * A header title that wraps to a second line instead of running under the
 * header's buttons; a title too long even for two lines gets a little
 * smaller, then is cut off. Use it as `headerTitle` together with
 * `headerTitleContainerStyle: { maxWidth }`, which keeps it clear of the
 * buttons.
 */
const WrappingHeaderTitle = ({
  children,
  tintColor,
}: WrappingHeaderTitleProps): ReactElement => (
  <Text
    numberOfLines={2}
    adjustsFontSizeToFit
    minimumFontScale={0.8}
    ellipsizeMode='tail'
    accessibilityRole='header'
    style={[styles.title, tintColor ? { color: tintColor } : null]}
  >
    {children}
  </Text>
);

const styles = StyleSheet.create({
  title: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
});

export default WrappingHeaderTitle;
