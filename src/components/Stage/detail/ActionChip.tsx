import { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../../../constants/styles';
import { useIsOffline } from '../../../utils/offline/connectivity';
import PressableScale from '../../UI/PressableScale';

interface ActionChipProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  tone?: 'neutral' | 'danger';
  /** Writes to the backend: disabled while offline. */
  requiresConnection?: boolean;
}

/** Small labelled action under an opened list row. */
const ActionChip: React.FC<ActionChipProps> = ({
  icon,
  label,
  onPress,
  tone = 'neutral',
  requiresConnection = false,
}): ReactElement => {
  const isOffline = useIsOffline();
  const disabled = requiresConnection && isOffline;
  const color =
    tone === 'danger'
      ? GlobalStyles.colors.danger
      : GlobalStyles.colors.primaryText;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole='button'
      accessibilityState={{ disabled }}
      style={[
        styles.chip,
        tone === 'danger' && styles.dangerChip,
        disabled && styles.disabled,
      ]}
    >
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  dangerChip: {
    backgroundColor: GlobalStyles.colors.dangerSoft,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.35,
  },
});

export default ActionChip;
