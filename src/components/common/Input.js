import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  leftIcon,
  rightIcon,
  onRightIconPress,
  secureTextEntry = false,
  multiline = false,
  numberOfLines = 1,
  editable = true,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  style,
  inputStyle,
  ...props
}) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

  const isPassword = secureTextEntry;
  const resolvedRightIcon = isPassword
    ? hidden
      ? 'eye-outline'
      : 'eye-off-outline'
    : rightIcon;

  const handleRightPress = () => {
    if (isPassword) {
      setHidden((prev) => !prev);
      return;
    }
    if (onRightIconPress) {
      onRightIconPress();
    }
  };

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Text
          style={[
            theme.typography.bodySmallMedium,
            { color: theme.colors.textPrimary, marginBottom: 6 },
          ]}
        >
          {label}
        </Text>
      ) : null}
      <View
        style={[
          styles.field,
          {
            minHeight: multiline ? 96 : 48,
            borderRadius: theme.radii.md,
            backgroundColor: editable
              ? theme.colors.inputBackground
              : theme.colors.surfaceAlt,
            borderColor,
            alignItems: multiline ? 'flex-start' : 'center',
            paddingVertical: multiline ? 12 : 0,
          },
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={18}
            color={focused ? theme.colors.primary : theme.colors.textMuted}
            style={[styles.leftIcon, multiline ? styles.multilineIcon : null]}
          />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry={isPassword ? hidden : false}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            theme.typography.body,
            {
              color: theme.colors.textPrimary,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            inputStyle,
          ]}
          {...props}
        />
        {resolvedRightIcon ? (
          <Pressable
            onPress={handleRightPress}
            hitSlop={10}
            style={styles.rightIconBtn}
            disabled={!isPassword && !onRightIconPress}
          >
            <Ionicons
              name={resolvedRightIcon}
              size={19}
              color={theme.colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.danger, marginTop: 4 },
          ]}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, marginTop: 4 },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  field: {
    flexDirection: 'row',
    borderWidth: 1.5,
    paddingHorizontal: 14,
  },
  leftIcon: {
    marginRight: 10,
  },
  multilineIcon: {
    marginTop: 2,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  rightIconBtn: {
    marginLeft: 8,
    padding: 2,
  },
});
