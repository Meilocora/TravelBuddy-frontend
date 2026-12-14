import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ReactElement } from 'react';

import { CustomCountry, StackParamList } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { NavigationProp, useNavigation } from '@react-navigation/native';

interface CountryElementProps {
  country: CustomCountry;
  currentCountry?: boolean;
}

const CountryElement: React.FC<CountryElementProps> = ({
  country,
  currentCountry = false,
}): ReactElement => {
  const navigation = useNavigation<NavigationProp<StackParamList>>();

  function handlePress() {
    navigation.navigate('ManageCustomCountry', {
      countryId: country.id,
    });
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        currentCountry && styles.currentContainer,
        pressed && styles.pressed,
      ]}
      onPress={handlePress}
      accessibilityRole='button'
    >
      <Text style={[styles.text, currentCountry && styles.currentText]}>
        {country.name}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  currentContainer: {
    backgroundColor: GlobalStyles.colors.primary,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.primaryText,
  },
  currentText: {
    color: GlobalStyles.colors.onPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
});

export default CountryElement;
