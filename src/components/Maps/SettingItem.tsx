import { ReactElement } from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';

import { GlobalStyles } from '../../constants/styles';

interface SettingItemProps {
  children: any;
  onPress: () => void;
  state: boolean;
}

const SettingItem: React.FC<SettingItemProps> = ({
  children,
  onPress,
  state,
}): ReactElement => {
  return (
    <View style={styles.settingContainer}>
      <Text style={styles.settingText}>{children}</Text>
      <Switch
        value={state}
        onValueChange={onPress}
        trackColor={{
          false: GlobalStyles.colors.line,
          true: GlobalStyles.colors.primaryBg,
        }}
        thumbColor={
          state ? GlobalStyles.colors.primary : GlobalStyles.colors.surface
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  settingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
  },
  settingText: {
    flex: 1,
    color: GlobalStyles.colors.ink,
    fontSize: 15,
    marginRight: 12,
  },
});

export default SettingItem;
