import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReactElement } from 'react';

import { Icons } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { useIsOffline } from '../../utils/offline/connectivity';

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
}

const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = 24,
  color = GlobalStyles.colors.grayDark,
  containerStyle,
  style,
  onPress,
  disabled = false,
  requiresConnection = false,
}): ReactElement => {
  const isOffline = useIsOffline();
  const blockedOffline = requiresConnection && isOffline;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        pressed && styles.pressed,
        style,
        blockedOffline && styles.offline,
      ]}
      disabled={disabled || blockedOffline}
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
    </Pressable>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    borderRadius: 24,
    padding: 6,
    marginHorizontal: 8,
    marginVertical: 2,
  },
  pressed: {
    opacity: 0.75,
  },
  offline: {
    opacity: 0.35,
  },
});

export default IconButton;
