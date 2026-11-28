import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { COLORS } from '../theme';

interface ButtonProps {
  label: string;
  icon?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export function PrimaryButton({ label, icon, onPress, style, compact = false }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        compact && styles.primaryCompact,
        pressed && styles.primaryPressed,
        style,
      ]}
    >
      {icon ? <Text style={styles.btnIcon}>{icon}</Text> : null}
      <Text style={[styles.primaryText, compact && styles.primaryTextCompact]}>{label}</Text>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, style }: ButtonProps) {
  return (
    <Pressable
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
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.primaryShadow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnIcon: {
    fontSize: 26,
    lineHeight: 30,
  },
  primaryCompact: {
    marginTop: 10,
    paddingVertical: 13,
  },
  primaryPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  primaryText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
  },
  primaryTextCompact: {
    fontSize: 16,
  },
  ghost: {
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '600',
  },
  mapBtn: {
    marginTop: 12,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 18,
    backgroundColor: '#03c75a',
    borderBottomWidth: 5,
    borderBottomColor: '#029b46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  mapBtnText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  slotBtn: {
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 18,
    backgroundColor: COLORS.vsBg,
    borderBottomWidth: 5,
    borderBottomColor: '#1f150c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  slotBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  slotBtnText: {
    color: COLORS.vsText,
    fontSize: 18,
    fontWeight: '800',
  },
  dashed: {
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashedText: {
    fontSize: 15,
    color: COLORS.subText,
    fontWeight: '600',
  },
  pressedFade: {
    opacity: 0.75,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 2,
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
    fontWeight: '500',
  },
  chipTextSmall: {
    fontSize: 13,
  },
  chipTextOn: {
    color: '#ffffff',
    fontWeight: '700',
  },
  chipTextEx: {
    color: COLORS.exclText,
    textDecorationLine: 'line-through',
  },
  chipTextWarn: {
    color: COLORS.danger,
    fontWeight: '700',
  },
});
