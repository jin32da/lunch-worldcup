import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { MenuArt } from '../components/MenuArt';
import { ROUND_NAMES } from '../data/menu';
import { COLORS, FONTS } from '../theme';
import { MenuItem } from '../types';

interface Props {
  poolLength: number;
  matchIndex: number;
  left: MenuItem;
  right: MenuItem;
  isTeam: boolean;
  excl: Set<string>;
  onPick: (winner: MenuItem, loser: MenuItem) => void;
  onExit: () => void;
}

type Side = 'left' | 'right';

const PICK_DELAY_MS = 480;
const BANNER_HOLD_MS = 950;
const ROUND_STEPS = [16, 8, 4, 2] as const;

interface RoundMeta {
  emoji: string;
  title: string;
  subtitle: string;
  accent: string;
  isFinal?: boolean;
}

const ROUND_META: Record<number, RoundMeta> = {
  16: {
    emoji: '🍽️',
    title: '16강 시작!',
    subtitle: '16개 메뉴 중 오늘의 점심은?',
    accent: '#4593fc',
  },
  8: {
    emoji: '🔥',
    title: '8강 진출!',
    subtitle: '절반이 탈락하고 8개만 남았어요',
    accent: '#1b64da',
  },
  4: {
    emoji: '⚡',
    title: '준결승 · 4강!',
    subtitle: '우승까지 단 두 걸음 남았어요',
    accent: '#1b64da',
  },
  2: {
    emoji: '🏆',
    title: '대망의 결승전!',
    subtitle: '오늘 점심을 결정할 마지막 선택',
    accent: '#191f28',
    isFinal: true,
  },
};

export function DuelScreen({
  poolLength,
  matchIndex,
  left,
  right,
  isTeam,
  excl,
  onPick,
  onExit,
}: Props) {
  const [selected, setSelected] = useState<Side | null>(null);
  const [bannerRound, setBannerRound] = useState<number | null>(null);

  const pickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const leftScale = useRef(new Animated.Value(1)).current;
  const rightScale = useRef(new Animated.Value(1)).current;
  const leftOpacity = useRef(new Animated.Value(1)).current;
  const rightOpacity = useRef(new Animated.Value(1)).current;
  const vsOpacity = useRef(new Animated.Value(1)).current;

  const bannerOpacity = useRef(new Animated.Value(0)).current;
  const bannerScale = useRef(new Animated.Value(0.8)).current;

  const useNative = Platform.OS !== 'web';

  const dismissBanner = useCallback(() => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    Animated.timing(bannerOpacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: useNative,
    }).start(() => {
      setBannerRound(null);
    });
  }, [bannerOpacity, useNative]);

  // 라운드 첫 매치(16강·8강·4강·결승) 시작 시 전환 배너 표시 (약 1초 후 자동 닫힘)
  useEffect(() => {
    if (matchIndex !== 0 || !ROUND_META[poolLength]) return;

    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }

    setBannerRound(poolLength);
    bannerOpacity.setValue(0);
    bannerScale.setValue(0.8);

    Animated.parallel([
      Animated.timing(bannerOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: useNative,
      }),
      Animated.spring(bannerScale, {
        toValue: 1,
        friction: 6,
        tension: 110,
        useNativeDriver: useNative,
      }),
    ]).start();

    bannerTimerRef.current = setTimeout(() => {
      dismissBanner();
    }, BANNER_HOLD_MS);
  }, [poolLength, matchIndex, bannerOpacity, bannerScale, useNative, dismissBanner]);

  // 새 매치로 넘어올 때마다 선택 상태 및 카드 애니메이션 값 초기화
  useEffect(() => {
    setSelected(null);
    leftScale.setValue(1);
    rightScale.setValue(1);
    leftOpacity.setValue(1);
    rightOpacity.setValue(1);
    vsOpacity.setValue(1);
    if (pickTimerRef.current) {
      clearTimeout(pickTimerRef.current);
      pickTimerRef.current = null;
    }
  }, [
    poolLength,
    matchIndex,
    left.n,
    right.n,
    leftScale,
    rightScale,
    leftOpacity,
    rightOpacity,
    vsOpacity,
  ]);

  useEffect(() => {
    return () => {
      if (pickTimerRef.current) clearTimeout(pickTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const handleSelect = (side: Side) => {
    if (selected !== null || bannerRound !== null) return;
    setSelected(side);

    const winScale = side === 'left' ? leftScale : rightScale;
    const loseScale = side === 'left' ? rightScale : leftScale;
    const loseOpacity = side === 'left' ? rightOpacity : leftOpacity;

    Animated.parallel([
      Animated.spring(winScale, {
        toValue: 1.06,
        friction: 6,
        tension: 120,
        useNativeDriver: useNative,
      }),
      Animated.timing(loseScale, {
        toValue: 0.9,
        duration: 220,
        useNativeDriver: useNative,
      }),
      Animated.timing(loseOpacity, {
        toValue: 0.58,
        duration: 220,
        useNativeDriver: useNative,
      }),
      Animated.timing(vsOpacity, {
        toValue: 0.25,
        duration: 180,
        useNativeDriver: useNative,
      }),
    ]).start();

    const winner = side === 'left' ? left : right;
    const loser = side === 'left' ? right : left;
    pickTimerRef.current = setTimeout(() => {
      onPick(winner, loser);
    }, PICK_DELAY_MS);
  };

  const total = poolLength / 2;
  const cur = matchIndex / 2 + 1;
  const progressPct = Math.round((cur / total) * 100);
  const isFinalRound = poolLength === 2;
  const tag = (m: MenuItem) => (isTeam && excl.has(m.n) ? ' · 🚫 못 먹는 메뉴' : '');

  const grayscaleStyle: ViewStyle =
    Platform.OS === 'web'
      ? ({ filter: 'grayscale(100%)' } as ViewStyle)
      : { filter: [{ grayscale: 1 }] };

  const renderCard = (side: Side, item: MenuItem) => {
    const isWinner = selected === side;
    const isLoser = selected !== null && selected !== side;
    const scaleAnim = side === 'left' ? leftScale : rightScale;
    const opacityAnim = side === 'left' ? leftOpacity : rightOpacity;

    return (
      <Animated.View
        style={[
          styles.cardAnim,
          isWinner && styles.winnerLayer,
          isLoser && styles.loserLayer,
          isLoser && grayscaleStyle,
          {
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          disabled={selected !== null || bannerRound !== null}
          style={({ pressed }) => [
            styles.card,
            isFinalRound && styles.cardFinal,
            pressed && selected === null && styles.cardPressed,
            isWinner && styles.cardWinner,
            isLoser && styles.cardLoser,
          ]}
          onPress={() => handleSelect(side)}
        >
          {isWinner && (
            <View style={styles.pickBadge}>
              <Text style={styles.pickBadgeText}>✓ 선택!</Text>
            </View>
          )}
          {isLoser && (
            <View style={styles.elimBadge}>
              <Text style={styles.elimBadgeText}>탈락</Text>
            </View>
          )}

          <MenuArt menu={item} />
          <Text style={[styles.name, isLoser && styles.nameLoser]}>{item.n}</Text>
          <Text
            style={[
              styles.cat,
              isTeam && excl.has(item.n) && styles.catWarn,
              isLoser && styles.catLoser,
            ]}
          >
            {item.c}
            {tag(item)}
          </Text>

          {isLoser && Platform.OS !== 'web' && (
            <View style={styles.loserTint} pointerEvents="none" />
          )}
        </Pressable>
      </Animated.View>
    );
  };

  const activeBanner = bannerRound ? ROUND_META[bannerRound] : null;

  return (
    <View style={styles.root}>
      {/* 상단 헤더 */}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={onExit} style={styles.exitBtn} hitSlop={8}>
          <Text style={styles.exitText}>← 뒤로</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.modeLabel}>
          {isTeam ? '👥 팀 한끼결정' : isFinalRound ? '🏆 결승전' : '🍽️ 한끼결정'}
        </Text>
        <View style={styles.countPill}>
          <Text style={styles.countText}>
            {cur} / {total}
          </Text>
        </View>
      </View>

      {/* 상단 토너먼트 스텝 바 (16강 → 8강 → 4강 → 결승) */}
      <View style={styles.stepRow}>
        {ROUND_STEPS.map((step, i) => {
          const isCurrent = step === poolLength;
          const isDone = step > poolLength;
          const isFinalStep = step === 2;
          return (
            <React.Fragment key={step}>
              <View
                style={[
                  styles.stepChip,
                  isDone && styles.stepChipDone,
                  isCurrent && (isFinalStep ? styles.stepChipFinal : styles.stepChipActive),
                ]}
              >
                <Text
                  style={[
                    styles.stepChipText,
                    isDone && styles.stepChipTextDone,
                    isCurrent && (isFinalStep ? styles.stepChipTextFinal : styles.stepChipTextActive),
                  ]}
                >
                  {isDone ? '✓ ' : ''}
                  {ROUND_NAMES[step]}
                </Text>
              </View>
              {i < ROUND_STEPS.length - 1 && (
                <View style={[styles.stepConnector, isDone && styles.stepConnectorDone]} />
              )}
            </React.Fragment>
          );
        })}
      </View>

      {/* 현재 라운드 매치 진행 바 */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            isFinalRound && styles.progressFillFinal,
            { width: `${progressPct}%` },
          ]}
        />
      </View>

      {/* 대결 아레나 */}
      <View style={styles.arena}>
        {renderCard('left', left)}

        <Animated.View style={[styles.vsWrap, { opacity: vsOpacity }]} pointerEvents="none">
          <View style={[styles.vsCircle, isFinalRound && styles.vsCircleFinal]}>
            <Text style={styles.vsText}>VS</Text>
          </View>
        </Animated.View>

        {renderCard('right', right)}
      </View>

      {/* 라운드 전환 임팩트 배너 오버레이 (1초 자동 닫힘 · 탭 시 즉시 스킵) */}
      {activeBanner && (
        <Animated.View style={[styles.bannerBackdrop, { opacity: bannerOpacity }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="탭하면 바로 시작"
            style={styles.bannerPressArea}
            onPress={dismissBanner}
          >
            <Animated.View
              style={[
                styles.bannerCard,
                activeBanner.isFinal
                  ? styles.bannerCardFinal
                  : { borderColor: activeBanner.accent },
                { transform: [{ scale: bannerScale }] },
              ]}
            >
              <View
                style={[
                  styles.bannerPill,
                  {
                    backgroundColor: activeBanner.isFinal
                      ? COLORS.vsText
                      : COLORS.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.bannerPillText,
                    activeBanner.isFinal && { color: COLORS.vsBg },
                  ]}
                >
                  ROUND OF {bannerRound === 2 ? 'FINAL' : bannerRound}
                </Text>
              </View>
              <Text style={styles.bannerEmoji}>{activeBanner.emoji}</Text>
              <Text
                style={[
                  styles.bannerTitle,
                  activeBanner.isFinal && styles.bannerTitleFinal,
                ]}
              >
                {activeBanner.title}
              </Text>
              <Text
                style={[
                  styles.bannerSub,
                  activeBanner.isFinal && styles.bannerSubFinal,
                ]}
              >
                {activeBanner.subtitle}
              </Text>
              <Text
                style={[
                  styles.bannerSkip,
                  activeBanner.isFinal && styles.bannerSkipFinal,
                ]}
              >
                탭하면 바로 시작
              </Text>
            </Animated.View>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingBottom: 16,
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  exitBtn: {
    width: 72,
  },
  exitText: {
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    fontWeight: '400',
  },
  modeLabel: {
    textAlign: 'center',
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 16,
    color: COLORS.text,
  },
  countPill: {
    minWidth: 72,
    alignItems: 'flex-end',
  },
  countText: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 10,
    fontSize: 12,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.subText,
    overflow: 'hidden',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepChip: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  stepChipDone: {
    backgroundColor: '#e8f3ff',
    borderColor: '#c9e2ff',
  },
  stepChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepChipFinal: {
    backgroundColor: COLORS.vsBg,
    borderColor: COLORS.vsText,
  },
  stepChipText: {
    fontSize: 12,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.subText,
  },
  stepChipTextDone: {
    color: COLORS.primary,
  },
  stepChipTextActive: {
    color: '#ffffff',
    fontWeight: '400',
  },
  stepChipTextFinal: {
    color: COLORS.vsText,
    fontWeight: '400',
  },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: 4,
  },
  stepConnectorDone: {
    backgroundColor: COLORS.accent,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#e5e8eb',
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  progressFillFinal: {
    backgroundColor: COLORS.vsBg,
  },
  arena: {
    flex: 1,
    justifyContent: 'center',
    gap: 14,
    position: 'relative',
  },
  cardAnim: {
    flex: 1,
    maxHeight: 265,
    zIndex: 2,
  },
  winnerLayer: {
    zIndex: 12,
    elevation: 12,
  },
  loserLayer: {
    zIndex: 1,
    elevation: 0,
  },
  card: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    borderWidth: 3,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  cardFinal: {
    borderColor: COLORS.vsText,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    borderColor: COLORS.primary,
  },
  cardWinner: {
    borderWidth: 4,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  cardLoser: {
    backgroundColor: COLORS.bg,
    borderColor: COLORS.exclBorder,
  },
  pickBadge: {
    position: 'absolute',
    top: 12,
    right: 14,
    backgroundColor: COLORS.primary,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    zIndex: 4,
  },
  pickBadgeText: {
    color: '#ffffff',
    fontSize: 13,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  elimBadge: {
    position: 'absolute',
    top: 12,
    right: 14,
    backgroundColor: '#888888',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    zIndex: 4,
  },
  elimBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  loserTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(130, 130, 130, 0.22)',
  },
  name: {
    fontSize: 24,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    marginTop: 6,
  },
  nameLoser: {
    color: '#777777',
  },
  cat: {
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    marginTop: 3,
  },
  catWarn: {
    color: COLORS.danger,
    fontWeight: '400',
  },
  catLoser: {
    color: '#999999',
  },
  vsWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    alignItems: 'center',
    transform: [{ translateY: -27 }],
    zIndex: 6,
  },
  vsCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.vsBg,
    borderWidth: 4,
    borderColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsCircleFinal: {
    borderColor: COLORS.vsText,
  },
  vsText: {
    color: COLORS.vsText,
    fontFamily: FONTS.title,
    fontWeight: '400',
    fontSize: 16,
  },
  bannerBackdrop: {
    position: 'absolute',
    top: 0,
    right: -20,
    bottom: 0,
    left: -20,
    backgroundColor: 'rgba(58, 42, 26, 0.52)',
    zIndex: 40,
    elevation: 20,
  },
  bannerPressArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  bannerCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    borderWidth: 4,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  bannerCardFinal: {
    backgroundColor: COLORS.vsBg,
    borderColor: COLORS.vsText,
  },
  bannerPill: {
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 999,
    marginBottom: 12,
  },
  bannerPillText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: FONTS.body,
    fontWeight: '400',
    letterSpacing: 0.8,
  },
  bannerEmoji: {
    fontSize: 52,
    marginBottom: 6,
  },
  bannerTitle: {
    fontSize: 28,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    textAlign: 'center',
  },
  bannerTitleFinal: {
    color: COLORS.vsText,
  },
  bannerSub: {
    fontSize: 15,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 8,
  },
  bannerSubFinal: {
    color: '#d1d6db',
  },
  bannerSkip: {
    fontSize: 12,
    fontFamily: FONTS.body,
    color: COLORS.mutedText,
    marginTop: 18,
  },
  bannerSkipFinal: {
    color: '#8b95a1',
  },
});
