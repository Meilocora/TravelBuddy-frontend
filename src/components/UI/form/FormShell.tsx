import { ReactElement } from 'react';
import { StyleSheet, View, Text } from 'react-native';

import { GlobalStyles } from '../../../constants/styles';

interface FormShellProps {
  title: string;
  children: React.ReactNode;
}

const FormShell: React.FC<FormShellProps> = ({
  title,
  children,
}): ReactElement => {
  return (
    <View style={styles.formContainer}>
      <Text style={styles.header}>{title}</Text>
      <View>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  formContainer: {
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 16,
    borderRadius: 24,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  header: {
    fontSize: 20,
    textAlign: 'center',
    color: GlobalStyles.colors.ink,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
});

export default FormShell;
