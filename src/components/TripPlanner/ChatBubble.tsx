import { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlobalStyles } from '../../constants/styles';
import ChatText from './ChatText';

interface ChatBubbleProps {
  role: 'user' | 'assistant';
  text: string;
  /** Shown under the bubble, e.g. "sending…". */
  note?: string;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  role,
  text,
  note,
}): ReactElement => {
  const isUser = role === 'user';
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
      <View
        style={[styles.bubble, isUser ? styles.user : styles.assistant]}
        accessibilityLabel={isUser ? 'Your message' : 'Answer of the planner'}
      >
        {isUser ? (
          <Text style={styles.userText}>{text}</Text>
        ) : (
          <ChatText text={text} />
        )}
      </View>
      {note && <Text style={styles.note}>{note}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    marginVertical: 4,
    maxWidth: '100%',
  },
  rowUser: {
    alignItems: 'flex-end',
  },
  rowAssistant: {
    alignItems: 'flex-start',
  },
  bubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: GlobalStyles.radius.lg,
  },
  user: {
    maxWidth: '85%',
    backgroundColor: GlobalStyles.colors.primary,
    borderBottomRightRadius: 4,
  },
  assistant: {
    maxWidth: '100%',
    backgroundColor: GlobalStyles.colors.surface,
    borderBottomLeftRadius: 4,
    ...GlobalStyles.shadow.card,
  },
  userText: {
    fontSize: 15,
    lineHeight: 21,
    color: GlobalStyles.colors.onPrimary,
  },
  note: {
    marginTop: 2,
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
});

export default ChatBubble;
