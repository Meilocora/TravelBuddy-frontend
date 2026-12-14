import { ReactElement } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Pressable,
} from 'react-native';

import TextLink from '../TextLink';
import { Icons } from '../../../models';
import { Ionicons } from '@expo/vector-icons';
import { GlobalStyles } from '../../../constants/styles';

interface ElementDetailProps {
  title?: string;
  icon?: Icons;
  value: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
  link?: string;
  onPress?: () => void;
}

const ElementDetail = ({
  title,
  icon,
  value,
  style,
  textStyle,
  link,
  onPress,
}: ElementDetailProps): ReactElement => {
  return (
    <View style={[styles.container, style]}>
      {title ? (
        <Text style={[styles.title]} numberOfLines={1}>
          {title}
        </Text>
      ) : icon ? (
        <Ionicons
          name={icon}
          size={18}
          color={GlobalStyles.colors.inkMuted}
          style={styles.icon}
        />
      ) : undefined}
      {!link && (
        <Pressable onPress={onPress}>
          <Text style={[styles.value, textStyle]} numberOfLines={1}>
            {value}
          </Text>
        </Pressable>
      )}
      {link && (
        <TextLink link={link} textStyle={StyleSheet.flatten([styles.value, textStyle])}
        >
          {value}
        </TextLink>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 96,
    alignItems: 'flex-start',
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  title: {
    fontSize: 12,
    fontWeight: '500',
    color: GlobalStyles.colors.inkMuted,
  },
  icon: {
    marginBottom: 2,
  },
  value: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
});

export default ElementDetail;
