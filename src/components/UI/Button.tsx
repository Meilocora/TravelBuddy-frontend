import { ReactElement } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';

import { GlobalStyles } from '../../constants/styles';
import { ButtonMode, ColorScheme } from '../../models';
import { useIsOffline } from '../../utils/offline/connectivity';
import PressableScale from './PressableScale';

interface ButtonProps {
  children: string;
  onPress: () => void;
  mode?: ButtonMode;
  colorScheme: ColorScheme;
  style?: ViewStyle;
  textStyle?: TextStyle;
  disabled?: boolean;
  /** Writes to the backend: greyed out and disabled while offline. */
  requiresConnection?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  children,
  onPress,
  style,
  mode = ButtonMode.default,
  colorScheme,
  textStyle,
  disabled = false,
  requiresConnection = false,
}): ReactElement => {
  const isOffline = useIsOffline();
  const blockedOffline = requiresConnection && isOffline;
  const isFlat = mode === ButtonMode.flat;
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
    <View
      style={[
        generalStyles.container,
        style && style,
        (blockedOffline || disabled) && generalStyles.inactive,
      ]}
    >
      <PressableScale
        onPress={onPress}
        disabled={disabled || blockedOffline}
        accessibilityRole='button'
        accessibilityState={{ disabled: disabled || blockedOffline }}
        style={[
          generalStyles.button,
          schemeStyles.button,
          isFlat && generalStyles.flat,
        ]}
      >
        <Text
          style={[
            generalStyles.buttonText,
            schemeStyles.buttonText,
            isFlat && schemeStyles.flatText,
            textStyle,
          ]}
        >
          {children}
        </Text>
      </PressableScale>
    </View>
  );
};

const generalStyles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  button: {
    minHeight: 44,
    borderRadius: GlobalStyles.radius.md,
    paddingVertical: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  flat: {
    backgroundColor: 'transparent',
  },
  buttonText: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  inactive: {
    opacity: 0.4,
  },
});

const neutralStyles = StyleSheet.create({
  button: {
    backgroundColor: GlobalStyles.colors.ink,
  },
  buttonText: {
    color: GlobalStyles.colors.surface,
  },
  flatText: {
    color: GlobalStyles.colors.ink,
  },
});

const primaryStyles = StyleSheet.create({
  button: {
    backgroundColor: GlobalStyles.colors.primary,
  },
  buttonText: {
    color: GlobalStyles.colors.onPrimary,
  },
  flatText: {
    color: GlobalStyles.colors.primary,
  },
});

const accentStyles = StyleSheet.create({
  button: {
    backgroundColor: GlobalStyles.colors.accent,
  },
  buttonText: {
    color: GlobalStyles.colors.onAccent,
  },
  flatText: {
    color: GlobalStyles.colors.accentText,
  },
});

/** Tonal button: soft teal surface, for secondary actions. */
const complementaryStyles = StyleSheet.create({
  button: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  buttonText: {
    color: GlobalStyles.colors.primaryText,
  },
  flatText: {
    color: GlobalStyles.colors.primaryText,
  },
});

const errorStyles = StyleSheet.create({
  button: {
    backgroundColor: GlobalStyles.colors.danger,
  },
  buttonText: {
    color: GlobalStyles.colors.surface,
  },
  flatText: {
    color: GlobalStyles.colors.danger,
  },
});

export default Button;
