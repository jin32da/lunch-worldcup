import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS } from '../theme';

interface Props {
  /** 화면 제목 (중앙) */
  title: string;
  /** 좌측 뒤로가기 동작 */
  onBack?: () => void;
  /** 좌측 라벨 (기본 `← 뒤로`, 홈 이동이면 `← 홈으로`) */
  backLabel?: string;
  /** 우측 버튼 라벨 (없으면 대칭 스페이서만) */
  rightLabel?: string;
  onRight?: () => void;
}

/**
 * 모든 화면이 같은 자리에 같은 모양으로 쓰는 공통 상단 헤더.
 * 좌측 `← 뒤로` · 중앙 제목 · 우측 대칭 스페이서(또는 우측 버튼)
 */
export function ScreenHeader({
  title,
  onBack,
  backLabel = '← 뒤로',
  rightLabel,
  onRight,
}: Props) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.side} hitSlop={8}>
          <Text style={styles.sideText}>{backLabel}</Text>
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}

      <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      {rightLabel && onRight ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRight}
          style={[styles.side, styles.sideRight]}
          hitSlop={8}
        >
          <Text style={styles.sideText}>{rightLabel}</Text>
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginBottom: 8,
  },
  side: {
    width: 80,
    justifyContent: 'center',
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  sideText: {
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    fontWeight: '400',
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    textAlign: 'center',
  },
});
