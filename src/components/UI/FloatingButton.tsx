import { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import IconButton from './IconButton';
import { Icons } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { Medium } from '../../models/media';
import { useIsOffline } from '../../utils/offline/connectivity';
import { Motion } from '../../constants/motion';

interface FloatingButtonProps {
  onPress: (media?: Medium[]) => void;
  icon: Icons;
  color?: string;
  /** Writes to the backend: greyed out and disabled while offline. */
  requiresConnection?: boolean;
}

const FloatingButton: React.FC<FloatingButtonProps> = ({
  onPress,
  icon,
  color,
  requiresConnection = false,
}): ReactElement => {
  const isOffline = useIsOffline();
  const blockedOffline = requiresConnection && isOffline;

  return (
    <Animated.View
      style={styles.outerContainer}
      entering={ZoomIn.springify()
        .damping(Motion.spring.damping)
        .stiffness(Motion.spring.stiffness)}
    >
      <View
        style={[
          styles.innerContainer,
          color && { backgroundColor: color },
          blockedOffline && styles.offline,
        ]}
      >
        <IconButton
          icon={icon}
          onPress={onPress}
          size={28}
          color={GlobalStyles.colors.onAccent}
          disabled={blockedOffline}
          containerStyle={styles.icon}
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
  innerContainer: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.accent,
    ...GlobalStyles.shadow.raised,
  },
  icon: {
    margin: 0,
    padding: 0,
  },
  offline: {
    opacity: 0.35,
  },
});

export default FloatingButton;
