import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { COLORS, FONTS } from '../theme';

interface ButtonProps {
  label: string;
  icon?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  /** 필수 입력이 비었을 때처럼 누를 수 없는 상태 */
  disabled?: boolean;
}

export function PrimaryButton({
  label,
  icon,
  onPress,
  style,
  compact = false,
  disabled = false,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        compact && styles.primaryCompact,
        disabled && styles.primaryDisabled,
        pressed && !disabled && styles.primaryPressed,
        style,
      ]}
    >
      {icon ? <Text style={styles.btnIcon}>{icon}</Text> : null}
      <Text
        style={[
          styles.primaryText,
          compact && styles.primaryTextCompact,
          disabled && styles.primaryTextDisabled,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.ghost, pressed && styles.pressedFade, style]}
    >
      <Text style={styles.ghostText}>{label}</Text>
    </Pressable>
  );
}

export function MapButton({ label, onPress, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.mapBtn, pressed && styles.mapBtnPressed, style]}
    >
      <Text style={styles.mapBtnText}>{label}</Text>
    </Pressable>
  );
}

export function SlotButton({ label, icon, onPress, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.slotBtn, pressed && styles.slotBtnPressed, style]}
    >
      {icon ? <Text style={styles.btnIcon}>{icon}</Text> : null}
      <Text style={styles.slotBtnText}>{label}</Text>
    </Pressable>
  );
}

export function DashedButton({ label, onPress, style }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.dashed, pressed && styles.pressedFade, style]}
    >
      <Text style={styles.dashedText}>{label}</Text>
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  onPress?: () => void;
  active?: boolean;
  excluded?: boolean;
  warn?: boolean;
  small?: boolean;
}

export function Chip({
  label,
  onPress,
  active = false,
  excluded = false,
  warn = false,
  small = false,
}: ChipProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.chip,
        small && styles.chipSmall,
        active && styles.chipOn,
        excluded && styles.chipEx,
        warn && styles.chipWarn,
        pressed && onPress && styles.pressedFade,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          small && styles.chipTextSmall,
          active && styles.chipTextOn,
          excluded && styles.chipTextEx,
          warn && styles.chipTextWarn,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    marginTop: 22,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnIcon: {
    fontSize: 22,
    lineHeight: 26,
  },
  primaryCompact: {
    marginTop: 10,
    paddingVertical: 13,
  },
  primaryDisabled: {
    backgroundColor: COLORS.border,
  },
  primaryTextDisabled: {
    color: COLORS.mutedText,
  },
  primaryPressed: {
    backgroundColor: COLORS.primaryShadow,
    opacity: 0.92,
  },
  primaryText: {
    color: '#ffffff',
    fontSize: 17,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  primaryTextCompact: {
    fontSize: 15,
  },
  ghost: {
    marginTop: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    fontSize: 16,
    color: COLORS.subText,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  mapBtn: {
    marginTop: 10,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: COLORS.naver,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBtnPressed: {
    opacity: 0.88,
  },
  mapBtnText: {
    color: COLORS.naverText,
    fontSize: 16,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  slotBtn: {
    marginTop: 10,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: COLORS.vsBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  slotBtnPressed: {
    opacity: 0.88,
  },
  slotBtnText: {
    color: COLORS.vsText,
    fontSize: 16,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  dashed: {
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.exclBorder,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashedText: {
    fontSize: 15,
    color: COLORS.subText,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  pressedFade: {
    opacity: 0.75,
  },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 15,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipSmall: {
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  chipOn: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipEx: {
    backgroundColor: COLORS.exclBg,
    borderColor: COLORS.exclBorder,
  },
  chipWarn: {
    borderColor: COLORS.danger,
  },
  chipText: {
    fontSize: 15,
    color: COLORS.text,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  chipTextSmall: {
    fontSize: 13,
  },
  chipTextOn: {
    color: '#ffffff',
    fontWeight: '400',
  },
  chipTextEx: {
    color: COLORS.exclText,
    textDecorationLine: 'line-through',
  },
  chipTextWarn: {
    color: COLORS.danger,
    fontWeight: '400',
  },
});
