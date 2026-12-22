import { ComponentRef, ReactElement, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../../constants/styles';
import { Icons } from '../../models';
import { useIsOffline } from '../../utils/offline/connectivity';
import IconButton from './IconButton';

export interface HeaderMenuItem {
  icon: Icons;
  label: string;
  onPress: () => void;
  /** Needs the backend: greyed out and disabled while offline. */
  requiresConnection?: boolean;
}

interface HeaderMenuProps {
  items: HeaderMenuItem[];
  color?: string;
}

interface Anchor {
  top: number;
  right: number;
}

/**
 * A "more" button for a screen header that opens a small menu of labelled
 * actions below it. Keeps the header narrow, so the title has room.
 */
const HeaderMenu: React.FC<HeaderMenuProps> = ({
  items,
  color,
}): ReactElement | null => {
  const isOffline = useIsOffline();
  const { width: windowWidth } = useWindowDimensions();
  const buttonRef = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  function open() {
    const button = buttonRef.current;
    if (!button) {
      return;
    }
    // Place the menu right below the button, aligned to its right edge
    button.measureInWindow((x, y, width, height) => {
      setAnchor({ top: y + height, right: x + width });
    });
  }

  function close() {
    setAnchor(null);
  }

  function select(item: HeaderMenuItem) {
    close();
    item.onPress();
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <View ref={buttonRef} collapsable={false}>
        <IconButton
          icon={Icons.more}
          color={color}
          size={24}
          onPress={open}
          accessibilityLabel='More actions'
        />
      </View>
      <Modal
        visible={anchor !== null}
        transparent
        animationType='fade'
        onRequestClose={close}
      >
        <Pressable
          style={styles.backdrop}
          onPress={close}
          accessibilityLabel='Close menu'
        >
          {anchor && (
            // Swallows taps on the card (e.g. on a disabled item), so only
            // a tap outside closes the menu
            <Pressable
              onPress={() => {}}
              accessible={false}
              style={[
                styles.menu,
                {
                  top: anchor.top,
                  // Right edge of the menu under the right edge of the button
                  right: Math.max(8, windowWidth - anchor.right),
                },
              ]}
            >
              {items.map((item) => {
                const disabled = !!item.requiresConnection && isOffline;
                return (
                  <Pressable
                    key={item.label}
                    onPress={() => select(item)}
                    disabled={disabled}
                    style={({ pressed }) => [
                      styles.item,
                      pressed && styles.itemPressed,
                      disabled && styles.itemDisabled,
                    ]}
                    accessibilityRole='menuitem'
                    accessibilityLabel={item.label}
                    accessibilityState={{ disabled }}
                  >
                    <Ionicons
                      name={item.icon}
                      size={20}
                      color={GlobalStyles.colors.ink}
                    />
                    <Text style={styles.label}>{item.label}</Text>
                    {disabled && <Text style={styles.hint}>offline</Text>}
                  </Pressable>
                );
              })}
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  menu: {
    position: 'absolute',
    minWidth: 200,
    paddingVertical: 6,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.raised,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  itemPressed: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  itemDisabled: {
    opacity: 0.4,
  },
  label: {
    flex: 1,
    fontSize: 16,
    color: GlobalStyles.colors.ink,
  },
  hint: {
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
});

export default HeaderMenu;
