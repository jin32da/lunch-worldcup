import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, DashedButton, GhostButton, PrimaryButton, SlotButton } from '../components/Buttons';
import { MOODS, WEATHER_OPTS } from '../data/menu';
import { ctxLabel, isFriday, lateLunch } from '../logic/weather';
import { COLORS, FONTS } from '../theme';
import { LogEntry, Mood, WeatherMode, WeatherState } from '../types';

const APP_LOGO = require('../../assets/logo.png');

interface Props {
  picked: Set<Mood>;
  onToggleMood: (mood: Mood) => void;
  weather: WeatherState;
  wMode: WeatherMode;
  onChangeWMode: (mode: WeatherMode) => void;
  pending: LogEntry | null;
  onRate: (r: -1 | 0 | 1) => void;
  hist: string[];
  exclCount: number;
  ratedCount: number;
  onStart: () => void;
  onOpenSlot: () => void;
  onOpenTeam: () => void;
  onOpenSettings: () => void;
  onOpenTaste: () => void;
  onOpenFoodMap: () => void;
  onUseMyLocation: () => void;
  locating: boolean;
}

export function HomeScreen({
  picked,
  onToggleMood,
  weather,
  wMode,
  onChangeWMode,
  pending,
  onRate,
  hist,
  exclCount,
  ratedCount,
  onStart,
  onOpenSlot,
  onOpenTeam,
  onOpenSettings,
  onOpenTaste,
  onOpenFoodMap,
  onUseMyLocation,
  locating,
}: Props) {
  const recent = hist.slice(-3).reverse();
  const tnote = [
    lateLunch() ? '⏰ 늦은 점심: 가벼운 메뉴 가점' : '',
    isFriday() ? '🎉 금요일: 든든한 메뉴 가점' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const where =
    wMode === 'auto' && weather.temp !== null ? ` (${weather.temp}°C, ${weather.place})` : '';

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <View style={styles.heroWrap}>
        <Image
          source={APP_LOGO}
          style={styles.heroLogo}
          resizeMode="contain"
          accessibilityLabel="한끼결정 로고"
        />
      </View>
      <Text accessibilityRole="header" style={styles.h1}>
        한끼결정
      </Text>
      <Text style={styles.sub}>오늘 점심 뭐 먹지? 2개 중 하나만 골라요!</Text>

      {pending ? (
        <View style={styles.rateCard}>
          <Text style={styles.rateQ}>
            🍴 지난번 <Text style={styles.bold}>{pending.n}</Text>, 어땠어요?
          </Text>
          <View style={styles.rateBtns}>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.rBtn, styles.rBtnGood, pressed && styles.pressed]}
              onPress={() => onRate(1)}
            >
              <Text style={[styles.rBtnText, styles.rBtnGoodText]}>😋 만족</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.rBtn, pressed && styles.pressed]}
              onPress={() => onRate(-1)}
            >
              <Text style={styles.rBtnText}>😕 별로</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.rBtn, pressed && styles.pressed]}
              onPress={() => onRate(0)}
            >
              <Text style={[styles.rBtnText, styles.rBtnSkipText]}>안 먹었어요</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Text style={styles.label}>오늘 기분은? (여러 개 선택 가능)</Text>
      <View style={styles.chips}>
        {MOODS.map((m) => (
          <Chip key={m} label={m} active={picked.has(m)} onPress={() => onToggleMood(m)} />
        ))}
      </View>

      <View style={styles.ctxCard}>
        <Text style={styles.ctxLabel}>
          {ctxLabel(weather, wMode)}
          {where}
        </Text>
        <Text style={styles.ctxSub}>{tnote || '오늘 날씨에 맞춰 후보를 구성해요.'}</Text>
        {wMode === 'auto' && weather.place === '서울 기준' ? (
          <Pressable
            accessibilityRole="button"
            onPress={onUseMyLocation}
            disabled={locating}
            hitSlop={6}
            style={({ pressed }) => [styles.locBtn, pressed && styles.pressed]}
          >
            <Text style={styles.locBtnText}>
              {locating ? '📍 현재 위치를 확인하고 있어요…' : '📍 현재 위치로 날씨 보기'}
            </Text>
          </Pressable>
        ) : null}
        <View style={styles.chipsSmall}>
          {WEATHER_OPTS.map(([k, name]) => (
            <Chip key={k} label={name} small active={wMode === k} onPress={() => onChangeWMode(k)} />
          ))}
        </View>
      </View>

      <PrimaryButton icon="🏆" label="월드컵 시작!" onPress={onStart} />
      <SlotButton icon="🎰" label="메뉴 슬롯머신" onPress={onOpenSlot} />
      <DashedButton label="👥 팀원과 같이 하기" onPress={onOpenTeam} style={{ marginTop: 14 }} />
      <DashedButton
        label={`🚫 제외할 음식 설정${exclCount ? ` (${exclCount}개)` : ''}`}
        onPress={onOpenSettings}
      />
      <DashedButton
        label={`📊 내 취향 보기${ratedCount ? ` (평가 ${ratedCount}개)` : ''}`}
        onPress={onOpenTaste}
      />
      <GhostButton label="🗺️ 나만의 맛집지도" onPress={onOpenFoodMap} />

      <View style={styles.histWrap}>
        {recent.length > 0 ? (
          <Text style={styles.histText}>
            지난 우승: <Text style={styles.histBold}>{recent.join(' · ')}</Text>
          </Text>
        ) : (
          <Text style={styles.histText}>아직 우승 기록이 없어요</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  heroWrap: {
    width: 88,
    height: 88,
    borderRadius: 22,
    overflow: 'hidden',
    alignSelf: 'center',
    marginBottom: 6,
  },
  heroLogo: {
    width: '100%',
    height: '100%',
  },
  h1: {
    fontSize: 28,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 4,
  },
  sub: {
    fontSize: 15,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  bold: {
    fontFamily: FONTS.body,
    fontWeight: '400',
    color: COLORS.text,
  },
  rateCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 3,
    borderColor: COLORS.accent,
    borderRadius: 20,
    padding: 14,
    marginBottom: 18,
  },
  rateQ: {
    fontSize: 16,
    fontFamily: FONTS.body,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  rateBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  rBtn: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
  },
  rBtnGood: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  rBtnText: {
    fontSize: 14,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
  },
  rBtnGoodText: {
    color: '#ffffff',
  },
  rBtnSkipText: {
    fontFamily: FONTS.body,
    fontWeight: '400',
    color: COLORS.subText,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 15,
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 10,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chipsSmall: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ctxCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    marginTop: 18,
  },
  ctxLabel: {
    fontFamily: FONTS.body,
    fontWeight: '400',
    fontSize: 14,
    color: COLORS.text,
  },
  ctxSub: {
    fontFamily: FONTS.body,
    color: COLORS.subText,
    fontSize: 13,
    marginTop: 4,
    marginBottom: 10,
  },
  locBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    marginBottom: 10,
  },
  locBtnText: {
    color: COLORS.primary,
    fontSize: 13,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  histWrap: {
    marginTop: 'auto',
    paddingTop: 22,
  },
  histText: {
    fontFamily: FONTS.body,
    color: COLORS.subText,
    fontSize: 14,
  },
  histBold: {
    color: COLORS.text,
    fontFamily: FONTS.body,
    fontWeight: '400',
  },
});
