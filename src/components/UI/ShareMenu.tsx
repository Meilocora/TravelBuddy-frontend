import { ReactElement, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GlobalStyles } from '../../constants/styles';
import { Icons } from '../../models';
import { ShareOptions, pdfFileName } from '../../utils/tripShare';
import {
  createPdf,
  savePdf,
  sharePdf,
  shareTextViaWhatsApp,
} from '../../utils/shareTrip';

const WHATSAPP_GREEN = '#25D366';

type Action = 'whatsapp' | 'savePdf' | 'sharePdf';

interface ShareMenuProps {
  visible: boolean;
  /** Name of the journey or stage; title of the menu and of the PDF. */
  title: string;
  buildText: (options: ShareOptions) => string;
  buildHtml: (options: ShareOptions) => string;
  onClose: () => void;
}

/**
 * Bottom sheet with the ways to share a journey or stage: a WhatsApp
 * message, or a PDF to save or to send. Works offline, everything is built
 * from the data on the device.
 */
const ShareMenu: React.FC<ShareMenuProps> = ({
  visible,
  title,
  buildText,
  buildHtml,
  onClose,
}): ReactElement => {
  const [includeCosts, setIncludeCosts] = useState(false);
  const [busy, setBusy] = useState<Action | null>(null);
  const [message, setMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  function handleClose() {
    if (busy) {
      return;
    }
    setMessage(null);
    onClose();
  }

  async function run(action: Action) {
    const options = { includeCosts };
    setBusy(action);
    setMessage(null);
    try {
      if (action === 'whatsapp') {
        await shareTextViaWhatsApp(buildText(options));
        onClose();
        return;
      }
      const pdf = await createPdf(buildHtml(options), pdfFileName(title));
      if (action === 'sharePdf') {
        await sharePdf(pdf, title);
        return;
      }
      const result = await savePdf(pdf, title);
      if (result === 'saved') {
        setMessage({ text: `Saved as "${pdf.name}"`, isError: false });
      }
    } catch (error) {
      console.error('Sharing failed', error);
      setMessage({
        text:
          action === 'whatsapp'
            ? 'Could not open WhatsApp.'
            : 'Could not create the PDF.',
        isError: true,
      });
    } finally {
      setBusy(null);
    }
  }

  function renderAction(
    action: Action,
    icon: Icons,
    label: string,
    hint: string,
    iconColor: string,
  ) {
    const isBusy = busy === action;
    return (
      <Pressable
        key={action}
        onPress={() => run(action)}
        disabled={busy !== null}
        style={({ pressed }) => [
          styles.action,
          pressed && styles.actionPressed,
          busy !== null && !isBusy && styles.actionDisabled,
        ]}
        accessibilityRole='button'
        accessibilityLabel={label}
      >
        <View
          style={[styles.actionIcon, { backgroundColor: `${iconColor}1A` }]}
        >
          {isBusy ? (
            <ActivityIndicator color={iconColor} />
          ) : (
            <Ionicons name={icon} size={22} color={iconColor} />
          )}
        </View>
        <View style={styles.actionText}>
          <Text style={styles.actionLabel}>{label}</Text>
          <Text style={styles.actionHint}>{hint}</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType='fade'
      onRequestClose={handleClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={handleClose}
        accessibilityLabel='Close'
      >
        {/* Presses inside the sheet must not close it */}
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.handle} />
          <Text style={styles.title}>Share</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {title}
          </Text>

          {renderAction(
            'whatsapp',
            Icons.whatsapp,
            'Send via WhatsApp',
            'Overview as a message',
            WHATSAPP_GREEN,
          )}
          {renderAction(
            'savePdf',
            Icons.documentDownload,
            'Save as PDF',
            'Choose a folder, e.g. Downloads',
            GlobalStyles.colors.primary,
          )}
          {renderAction(
            'sharePdf',
            Icons.share,
            'Share PDF',
            'Send the PDF to WhatsApp, mail, Drive …',
            GlobalStyles.colors.accent,
          )}

          <View style={styles.option}>
            <View style={styles.actionText}>
              <Text style={styles.actionLabel}>Include costs</Text>
              <Text style={styles.actionHint}>Budgets and prices</Text>
            </View>
            <Switch
              value={includeCosts}
              onValueChange={setIncludeCosts}
              disabled={busy !== null}
              trackColor={{
                true: GlobalStyles.colors.primaryBg,
                false: GlobalStyles.colors.line,
              }}
              thumbColor={
                includeCosts
                  ? GlobalStyles.colors.primary
                  : GlobalStyles.colors.surface
              }
              accessibilityLabel='Include costs'
            />
          </View>

          {message && (
            <Text
              style={[styles.message, message.isError && styles.errorMessage]}
            >
              {message.text}
            </Text>
          )}

          <Pressable
            onPress={handleClose}
            disabled={busy !== null}
            style={styles.closeButton}
            accessibilityRole='button'
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(16, 32, 43, 0.45)',
  },
  sheet: {
    backgroundColor: GlobalStyles.colors.surface,
    borderTopLeftRadius: GlobalStyles.radius.lg,
    borderTopRightRadius: GlobalStyles.radius.lg,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: GlobalStyles.colors.line,
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  subtitle: {
    fontSize: 14,
    color: GlobalStyles.colors.inkMuted,
    marginBottom: 12,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: GlobalStyles.radius.md,
  },
  actionPressed: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  actionDisabled: {
    opacity: 0.4,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  actionText: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: GlobalStyles.colors.ink,
  },
  actionHint: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    paddingHorizontal: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
  },
  message: {
    marginTop: 12,
    fontSize: 14,
    color: GlobalStyles.colors.primaryText,
    textAlign: 'center',
  },
  errorMessage: {
    color: GlobalStyles.colors.danger,
  },
  closeButton: {
    marginTop: 16,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  closeText: {
    fontSize: 16,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
  },
});

export default ShareMenu;
