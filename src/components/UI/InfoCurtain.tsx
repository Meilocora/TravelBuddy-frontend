import { ReactElement, useState } from 'react';
import { Text, StyleSheet, Pressable } from 'react-native';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';

import { GlobalStyles } from '../../constants/styles';
import { ColorScheme } from '../../models';

interface InfoCurtainProps {
  info: string;
  colorScheme?: ColorScheme;
}

const InfoCurtain: React.FC<InfoCurtainProps> = ({
  info,
  colorScheme = ColorScheme.primary,
}): ReactElement => {
  const [showInfo, setShowInfo] = useState(true);

  let schemeStyles = primaryStyles;

  if (colorScheme === ColorScheme.accent) {
    schemeStyles = accentStyles;
  } else if (colorScheme === ColorScheme.complementary) {
    schemeStyles = complementaryStyles;
  } else if (colorScheme === ColorScheme.error) {
    schemeStyles = errorStyles;
  } else if (colorScheme === ColorScheme.neutral) {
    schemeStyles = neutralStyles;
  }

  return (
    <>
      {showInfo && (
        <Animated.View entering={SlideInUp} exiting={SlideOutUp.duration(200)}>
          <Pressable
            style={[styles.container, schemeStyles.container]}
            onPress={() => setShowInfo(!showInfo)}
          >
            <Text style={[styles.text, schemeStyles.text]}>{info}</Text>
          </Pressable>
        </Animated.View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: GlobalStyles.radius.lg,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});

const neutralStyles = StyleSheet.create({
  container: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  text: {
    color: GlobalStyles.colors.ink,
  },
});

const primaryStyles = StyleSheet.create({
  container: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  text: {
    color: GlobalStyles.colors.primaryText,
  },
});

const accentStyles = StyleSheet.create({
  container: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  text: {
    color: GlobalStyles.colors.primaryText,
  },
});

const complementaryStyles = StyleSheet.create({
  container: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  text: {
    color: GlobalStyles.colors.primaryText,
  },
});

const errorStyles = StyleSheet.create({
  container: {
    backgroundColor: GlobalStyles.colors.dangerDark,
  },
  text: {
    color: GlobalStyles.colors.dangerSoft,
  },
});

export default InfoCurtain;
