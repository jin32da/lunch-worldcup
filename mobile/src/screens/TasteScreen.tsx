import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DashedButton, GhostButton } from '../components/Buttons';
import { ScreenHeader } from '../components/ScreenHeader';
import { COLORS, FONTS } from '../theme';
import { TasteData } from '../types';

interface Props {
  taste: TasteData;
  /** 저장된 맛집 수 (나만의 맛집지도 배지) */
  foodMapCount: number;
  onOpenFoodMap: () => void;
  onBack: () => void;
  onReset: () => void;
}

export function TasteScreen({ taste, foodMapCount, onOpenFoodMap, onBack, onReset }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const entries = (o: Record<string, number>) => Object.entries(o).filter(([, v]) => v !== 0);
  const likes = entries(taste.m)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const dislikes = entries(taste.m)
    .filter(([, v]) => v < 0)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 5);
  const cats = entries(taste.c).sort((a, b) => b[1] - a[1]);
  const empty = !likes.length && !dislikes.length;

  const renderRow = ([name, val]: [string, number]) => (
    <View key={name} style={styles.row}>
      <Text style={styles.rowName}>{name}</Text>
      <Text style={[styles.bar, val > 0 ? styles.up : styles.down]}>
        {val > 0 ? '+' : ''}
        {val}
      </Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <ScreenHeader title="내 취향" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>먹고 난 뒤 평가가 쌓이면 후보 구성에 반영돼요.</Text>

        {empty ? (
          <Text style={styles.empty}>
            아직 평가가 없어요.{'\n'}우승 메뉴를 드신 뒤 처음 화면에서 평가해 주세요.
          </Text>
        ) : (
          <>
            {likes.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.grp}>😋 잘 맞는 메뉴</Text>
                {likes.map(renderRow)}
              </View>
            )}
            {dislikes.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.grp}>😕 덜 나오는 메뉴</Text>
                {dislikes.map(renderRow)}
              </View>
            )}
            {cats.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.grp}>카테고리 취향</Text>
                {cats.map(renderRow)}
              </View>
            )}
          </>
        )}

        {confirmOpen ? (
          <View style={styles.confirmBox}>
            <Text style={styles.confirmText}>평가와 취향 기록을 모두 지울까요?</Text>
            <View style={styles.confirmRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmOpen(false)}
                style={({ pressed }) => [
                  styles.confirmBtn,
                  styles.confirmCancel,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.confirmCancelText}>취소</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setConfirmOpen(false);
                  onReset();
                }}
                style={({ pressed }) => [
                  styles.confirmBtn,
                  styles.confirmDelete,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.confirmDeleteText}>지우기</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <GhostButton label="취향 기록 지우기" onPress={() => setConfirmOpen(true)} />
        )}

        <DashedButton
          label={`🗺️ 나만의 맛집지도${foodMapCount > 0 ? ` (${foodMapCount}곳)` : ''}`}
          onPress={onOpenFoodMap}
          style={styles.mapEntry}
        />
        <Text style={styles.mapHint}>
          지도에 내 맛집을 건물로 놓고, 타일을 눌러 메뉴·한줄평을 적어 둘 수 있어요.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  sub: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  empty: {
    fontSize: 15,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginVertical: 28,
    lineHeight: 22,
  },
  mapEntry: {
    marginTop: 12,
  },
  mapHint: {
    fontSize: 12.5,
    fontFamily: FONTS.body,
    color: COLORS.mutedText,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 4,
    lineHeight: 18,
  },
  confirmBox: {
    marginTop: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.danger,
    backgroundColor: COLORS.surface,
  },
  confirmText: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmCancel: {
    backgroundColor: COLORS.bg,
  },
  confirmCancelText: {
    fontSize: 15,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.subText,
  },
  confirmDelete: {
    backgroundColor: COLORS.danger,
  },
  confirmDeleteText: {
    fontSize: 15,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.75,
  },
  section: {
    marginBottom: 8,
  },
  grp: {
    marginTop: 14,
    marginBottom: 8,
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 15,
    color: COLORS.subText,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginVertical: 4,
  },
  rowName: {
    fontSize: 15,
    fontFamily: FONTS.body,
    color: COLORS.text,
  },
  bar: {
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 15,
  },
  up: {
    color: COLORS.up,
  },
  down: {
    color: COLORS.down,
  },
});
