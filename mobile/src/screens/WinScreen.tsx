import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GhostButton, MapButton, PrimaryButton } from '../components/Buttons';
import { MenuArt } from '../components/MenuArt';
import { COLORS, FONTS } from '../theme';
import { MenuItem } from '../types';

interface Props {
  winner: MenuItem;
  reasons: string[];
  onShareCard: () => void;
  onFindNearby: () => void;
  onAgain: () => void;
  onHome: () => void;
}

export function WinScreen({ winner, reasons, onShareCard, onFindNearby, onAgain, onHome }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <Text accessibilityRole="header" style={styles.round}>
        오늘의 점심 우승!
      </Text>
      <View style={styles.artWrap}>
        <MenuArt menu={winner} big />
      </View>
      <Text style={styles.name}>{winner.n}</Text>
      <Text style={styles.sub}>{winner.c} · 맛있게 드세요 😋</Text>

      <View style={styles.reasons}>
        {reasons.slice(0, 2).map((r) => (
          <View key={r} style={styles.why}>
            <Text style={styles.whyText}>{r}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.note}>
        다 드신 뒤 처음 화면에서 평가해 주시면{'\n'}다음 추천에 반영돼요.
      </Text>

      <PrimaryButton label="🖼️ 공유 카드 만들기" onPress={onShareCard} style={styles.fullBtn} />
      <MapButton
        label={`📍 주변 ${winner.n} 맛집 찾기 (네이버 지도)`}
        onPress={onFindNearby}
        style={styles.fullBtn}
      />
      <GhostButton label="다시 하기" onPress={onAgain} style={styles.fullBtn} />
      <GhostButton label="홈으로" onPress={onHome} style={styles.fullBtn} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 24,
  },
  round: {
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 20,
    color: COLORS.text,
  },
  artWrap: {
    marginVertical: 10,
  },
  name: {
    fontSize: 32,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    marginTop: 4,
  },
  sub: {
    color: COLORS.subText,
    fontSize: 15,
    fontFamily: FONTS.body,
    marginTop: 4,
    marginBottom: 16,
  },
  reasons: {
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  why: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  whyText: {
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    textAlign: 'center',
  },
  note: {
    color: COLORS.subText,
    fontSize: 13,
    fontFamily: FONTS.body,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 19,
  },
  fullBtn: {
    width: '100%',
  },
});
