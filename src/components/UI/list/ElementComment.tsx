import { ReactElement } from 'react';
import { Text, StyleSheet } from 'react-native';
import { GlobalStyles } from '../../../constants/styles';

interface ElementCommentProps {
  content: string;
}

const ElementComment: React.FC<ElementCommentProps> = ({
  content,
}): ReactElement => {
  return <Text style={styles.comment}>{content}</Text>;
};

const styles = StyleSheet.create({
  comment: {
    fontSize: 13,
    marginTop: 2,
    color: GlobalStyles.colors.inkMuted,
  },
});

export default ElementComment;
