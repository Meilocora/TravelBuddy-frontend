import { ReactElement } from 'react';
import { Linking, StyleSheet, Text, TextStyle, View } from 'react-native';

import { GlobalStyles } from '../../constants/styles';
import { ChatSpan, parseChatText } from '../../utils/chatText';

interface ChatTextProps {
  text: string;
  color?: string;
}

function renderSpans(spans: ChatSpan[], color: string): ReactElement[] {
  return spans.map((span, index) => {
    if (span.url) {
      const url = span.url;
      return (
        <Text
          key={index}
          style={styles.link}
          onPress={() => Linking.openURL(url)}
          accessibilityRole='link'
        >
          {span.text}
        </Text>
      );
    }
    const style: TextStyle | undefined = span.bold
      ? { fontWeight: '700', color }
      : undefined;
    return (
      <Text key={index} style={style}>
        {span.text}
      </Text>
    );
  });
}

/** Claude's answer with headings, lists, bold text and tappable links. */
const ChatText: React.FC<ChatTextProps> = ({
  text,
  color = GlobalStyles.colors.ink,
}): ReactElement => {
  const blocks = parseChatText(text);
  return (
    <View style={styles.root}>
      {blocks.map((block, index) => {
        const content = renderSpans(block.spans, color);
        if (block.kind === 'heading') {
          return (
            <Text key={index} style={[styles.heading, { color }]}>
              {content}
            </Text>
          );
        }
        if (block.kind === 'bullet' || block.kind === 'numbered') {
          return (
            <View key={index} style={styles.listItem}>
              <Text style={[styles.text, styles.marker, { color }]}>
                {block.kind === 'bullet' ? '•' : `${block.marker}.`}
              </Text>
              <Text style={[styles.text, styles.listText, { color }]}>
                {content}
              </Text>
            </View>
          );
        }
        return (
          <Text key={index} style={[styles.text, { color }]}>
            {content}
          </Text>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 6,
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
  },
  heading: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  listItem: {
    flexDirection: 'row',
    gap: 6,
  },
  marker: {
    minWidth: 14,
  },
  listText: {
    flex: 1,
  },
  link: {
    color: GlobalStyles.colors.primary,
    textDecorationLine: 'underline',
  },
});

export default ChatText;
