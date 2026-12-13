import { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import IconButton from './IconButton';
import { Icons } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { Medium } from '../../models/media';
import { useIsOffline } from '../../utils/offline/connectivity';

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
    <Animated.View style={styles.outerContainer} entering={FadeInUp}>
      <View
        style={[
          styles.innerContainer,
          color && { borderColor: color },
          blockedOffline && styles.offline,
        ]}
      >
        <IconButton
          icon={icon}
          onPress={onPress}
          size={32}
          color={color ?? GlobalStyles.colors.greenDark}
          disabled={blockedOffline}
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    width: '100%',
    alignItems: 'center',
  },
  innerContainer: {
    borderColor: GlobalStyles.colors.greenDark,
    borderWidth: 1,
    borderRadius: 20,
    elevation: 10,
    backgroundColor: GlobalStyles.colors.greenSoft,
  },
  offline: {
    opacity: 0.35,
  },
});

export default FloatingButton;
