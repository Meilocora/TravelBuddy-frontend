import { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlobalStyles } from '../../../constants/styles';

interface EmptyStateProps {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  disabled?: boolean;
}

/** Dashed placeholder for an empty section, with an optional inline action. */
const EmptyState: React.FC<EmptyStateProps> = ({
  text,
  actionLabel,
  onAction,
  disabled = false,
}): ReactElement => {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{text}</Text>
      {actionLabel && onAction && (
        <Pressable
          onPress={onAction}
          disabled={disabled}
          hitSlop={8}
          accessibilityRole='button'
          style={disabled && styles.disabled}
        >
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.md + 4,
  },
  text: {
    flex: 1,
    fontSize: 14,
    color: GlobalStyles.colors.inkMuted,
  },
  action: {
    fontSize: 14,
    fontWeight: '700',
    color: GlobalStyles.colors.primaryText,
  },
  disabled: {
    opacity: 0.35,
  },
});

export default EmptyState;
