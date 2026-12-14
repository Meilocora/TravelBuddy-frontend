import { memo, ReactElement, useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import Animated, { FadeInUp, FadeOut } from 'react-native-reanimated';

import { GlobalStyles } from '../../../constants/styles';

interface InputProps {
  label: string;
  maxLength: number;
  style?: ViewStyle;
  textInputConfig?: TextInputProps;
  invalid?: boolean;
  errors?: string[];
  isEditing?: boolean;
  mandatory?: boolean;
  customInputStyles?: TextStyle;
}

const Input: React.FC<InputProps> = ({
  label,
  maxLength,
  style,
  textInputConfig,
  invalid = false,
  errors,
  isEditing = true,
  mandatory = false,
  customInputStyles,
}): ReactElement => {
  const safeTextInputConfig: TextInputProps = {
    ...(textInputConfig || {}),
    value: textInputConfig?.value ?? '',
  };

  const [isFocused, setIsFocused] = useState(false);

  const inputStyles: StyleProp<TextStyle>[] = [styles.input];

  if (isFocused) {
    inputStyles.push(styles.focusedInput);
  }

  // this boolean is used later to give not multiline inputs tha numberOfLines={1} prop
  const isMultiline = safeTextInputConfig?.multiline || false;

  if (safeTextInputConfig && safeTextInputConfig.multiline) {
    inputStyles.push(styles.inputMultiline);
  }

  if (invalid) {
    inputStyles.push(styles.invalidInput);
  }

  if (
    safeTextInputConfig &&
    (safeTextInputConfig.value === undefined || !safeTextInputConfig.value)
  ) {
    safeTextInputConfig.value = '';
  }

  return (
    <Animated.View style={[styles.inputContainer, style]}>
      <Text style={[styles.label, invalid && styles.invalidLabel]}>
        {label}
        {mandatory && ' *'}
      </Text>
      {isMultiline ? (
        <TextInput
          style={[inputStyles, customInputStyles]}
          editable={!!isEditing}
          autoCorrect={false}
          autoCapitalize='none'
          autoComplete='off'
          {...safeTextInputConfig}
          selectionColor={GlobalStyles.colors.primary}
          underlineColorAndroid='transparent'
          maxLength={maxLength}
          placeholderTextColor={GlobalStyles.colors.inkMuted}
          onFocus={(event) => {
            setIsFocused(true);
            safeTextInputConfig.onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            safeTextInputConfig.onBlur?.(event);
          }}
        />
      ) : (
        <TextInput
          style={[inputStyles, customInputStyles]}
          editable={!!isEditing}
          autoCorrect={false}
          autoCapitalize='none'
          autoComplete='off'
          numberOfLines={1}
          {...safeTextInputConfig}
          selectionColor={GlobalStyles.colors.primary}
          underlineColorAndroid='transparent'
          maxLength={maxLength}
          placeholderTextColor={GlobalStyles.colors.inkMuted}
          onFocus={(event) => {
            setIsFocused(true);
            safeTextInputConfig.onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            safeTextInputConfig.onBlur?.(event);
          }}
        />
      )}
      {errors &&
        errors.map((error, index) => (
          <Animated.Text
            style={styles.invalidInfo}
            key={error}
            entering={FadeInUp.duration(250).delay(index * 60)}
            exiting={FadeOut.duration(50)}
          >
            {error.replace(', ', '')}
          </Animated.Text>
        ))}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    flex: 1,
    marginHorizontal: 4,
    marginVertical: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: GlobalStyles.colors.inkMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    color: GlobalStyles.colors.ink,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: GlobalStyles.radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    fontSize: 16,
    marginVertical: 2,
  },
  focusedInput: {
    borderColor: GlobalStyles.colors.primary,
    backgroundColor: GlobalStyles.colors.surface,
  },
  inputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  invalidLabel: {
    color: GlobalStyles.colors.danger,
  },
  invalidInput: {
    backgroundColor: GlobalStyles.colors.dangerSoft,
    borderColor: GlobalStyles.colors.danger,
  },
  invalidInfo: {
    color: GlobalStyles.colors.danger,
    fontSize: 13,
    marginTop: 2,
    flexWrap: 'wrap',
  },
});

// Make sure the compoennt is only reexecuted by the Form, when the errors or editing state change
function areEqual(prevProps: InputProps, nextProps: InputProps): boolean {
  const prevVal = prevProps.textInputConfig?.value;
  const nextVal = nextProps.textInputConfig?.value;

  return (
    prevProps.errors === nextProps.errors &&
    prevProps.isEditing === nextProps.isEditing &&
    prevVal === nextVal
  );
}
export default memo(Input, areEqual);
