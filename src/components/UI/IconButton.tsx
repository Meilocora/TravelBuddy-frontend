import { StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReactElement } from 'react';

import { Icons } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { useIsOffline } from '../../utils/offline/connectivity';
import PressableScale from './PressableScale';

interface IconButtonProps {
  icon: Icons;
  size?: number;
  color?: string;
  containerStyle?: ViewStyle;
  style?: ViewStyle;
  onPress: () => void;
  disabled?: boolean;
  /** Writes to the backend: greyed out and disabled while offline. */
  requiresConnection?: boolean;
  /** What a screen reader announces; icons have no text of their own. */
  accessibilityLabel?: string;
}

const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = 24,
  color = GlobalStyles.colors.ink,
  containerStyle,
  style,
  onPress,
  disabled = false,
  requiresConnection = false,
  accessibilityLabel,
}): ReactElement => {
  const isOffline = useIsOffline();
  const blockedOffline = requiresConnection && isOffline;

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.9}
      hitSlop={8}
      style={[style, blockedOffline && styles.offline]}
      disabled={disabled || blockedOffline}
      accessibilityRole='button'
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || blockedOffline }}
    >
      <View
        style={[
          styles.buttonContainer,
          containerStyle ? containerStyle : undefined,
        ]}
      >
        <Ionicons name={icon} size={size} color={color} />
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    borderRadius: 24,
    padding: 6,
    marginHorizontal: 8,
    marginVertical: 2,
  },
  offline: {
    opacity: 0.35,
  },
});

export default IconButton;
