import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Chip, GhostButton, MapButton, PrimaryButton, SlotButton } from '../components/Buttons';
import { MenuArt } from '../components/MenuArt';
import { shuffle } from '../logic/tournament';
import { COLORS, FONTS } from '../theme';
import { MenuItem } from '../types';

interface Props {
  candidates: MenuItem[];
  getReasons: (winner: MenuItem) => string[];
  onConfirmWinner: (winner: MenuItem) => void;
  onFindNearby: (winner: MenuItem) => void;
  onRefreshCandidates: () => void;
  onBack: () => void;
}

const CELL_H = 100;
const WINDOW_H = CELL_H * 2; // 중앙 100% + 위 50% + 아래 50%
const IMG_SIZE = 84;

function centerOffset(index: number): number {
  return -(index - 0.5) * CELL_H;
}

function pickDifferent(candidates: MenuItem[], exclude: MenuItem): MenuItem {
  const others = candidates.filter((m) => m.n !== exclude.n);
  if (others.length === 0) return exclude;
  return others[Math.floor(Math.random() * others.length)];
}

/**
 * 중앙(targetIndex = list.length - 2)에 target이 오고,
 * 바로 위(targetIndex - 1)와 바로 아래(targetIndex + 1)에 다른 메뉴가 절반씩 보이도록 스트립 구성
 */
function buildStrip(
  candidates: MenuItem[],
  startCenter: MenuItem,
  target: MenuItem,
  spinSteps: number
): MenuItem[] {
  const topPad = pickDifferent(candidates, startCenter);
  const list: MenuItem[] = [topPad, startCenter];
  let pool = shuffle(candidates);

  while (list.length < spinSteps + 1) {
    if (pool.length === 0) pool = shuffle(candidates);
    const next = pool.pop()!;
    if (list[list.length - 1].n === next.n && candidates.length > 1) continue;
    list.push(next);
  }

  // target 바로 위 칸이 target과 겹치지 않게 보정
  if (list[list.length - 1].n === target.n && candidates.length > 1) {
    list[list.length - 1] = pickDifferent(candidates, target);
  }

  const bottomPeek = pickDifferent(candidates, target);
  list.push(target);
  list.push(bottomPeek);
  return list;
}

function buildRestStrip(candidates: MenuItem[], center: MenuItem): MenuItem[] {
  const topPeek = pickDifferent(candidates, center);
  const bottomPeek = pickDifferent(candidates, center);
  return [topPeek, center, bottomPeek];
}

export function SlotMachineScreen({
  candidates,
  getReasons,
  onConfirmWinner,
  onFindNearby,
  onRefreshCandidates,
  onBack,
}: Props) {
  const [spinning, setSpinning] = useState(false);
  const [locked, setLocked] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [stoppedMenus, setStoppedMenus] = useState<[MenuItem, MenuItem, MenuItem] | null>(null);
  const [jackpot, setJackpot] = useState<MenuItem | null>(null);
  const [lastJackpotName, setLastJackpotName] = useState<string | null>(null);
  const [missStreak, setMissStreak] = useState(0);
  const [isReach, setIsReach] = useState(false);

  const [strips, setStrips] = useState<[MenuItem[], MenuItem[], MenuItem[]]>(() => {
    if (candidates.length >= 3) {
      return [
        buildRestStrip(candidates, candidates[0]),
        buildRestStrip(candidates, candidates[1]),
        buildRestStrip(candidates, candidates[2]),
      ];
    }
    if (candidates.length > 0) {
      return [
        buildRestStrip(candidates, candidates[0]),
        buildRestStrip(candidates, candidates[0]),
        buildRestStrip(candidates, candidates[0]),
      ];
    }
    return [[], [], []];
  });

  const y1 = useRef(new Animated.Value(centerOffset(1))).current;
  const y2 = useRef(new Animated.Value(centerOffset(1))).current;
  const y3 = useRef(new Animated.Value(centerOffset(1))).current;
  const winPop = useRef(new Animated.Value(1)).current;

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const animsRef = useRef<Animated.CompositeAnimation[]>([]);
  const useNative = Platform.OS !== 'web';

  const clearAll = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    animsRef.current.forEach((a) => a.stop());
    animsRef.current = [];
  };

  // 후보 15개가 새로 뽑히면 슬롯 초기화
  useEffect(() => {
    clearAll();
    setSpinning(false);
    setLocked([false, false, false]);
    setStoppedMenus(null);
    setJackpot(null);
    setMissStreak(0);
    setIsReach(false);
    y1.setValue(centerOffset(1));
    y2.setValue(centerOffset(1));
    y3.setValue(centerOffset(1));
    winPop.setValue(1);
    if (candidates.length >= 3) {
      setStrips([
        buildRestStrip(candidates, candidates[0]),
        buildRestStrip(candidates, candidates[1]),
        buildRestStrip(candidates, candidates[2]),
      ]);
    } else if (candidates.length > 0) {
      setStrips([
        buildRestStrip(candidates, candidates[0]),
        buildRestStrip(candidates, candidates[0]),
        buildRestStrip(candidates, candidates[0]),
      ]);
    }
  }, [candidates, y1, y2, y3, winPop]);

  useEffect(() => {
    return () => clearAll();
  }, []);

  const handleSpin = () => {
    if (spinning || candidates.length === 0) return;
    clearAll();

    // 체감 슬롯 확률 곡선: 1회차 8% -> 점진 상승 (평균 4~5회 내외, 최대 8회 천장)
    const chances = [0.08, 0.12, 0.18, 0.25, 0.35, 0.5, 0.7];
    const winChance = missStreak >= chances.length ? 1 : chances[missStreak];
    const isWin = Math.random() < winChance;

    const pickPool =
      lastJackpotName && candidates.length > 1
        ? candidates.filter((m) => m.n !== lastJackpotName)
        : candidates;

    let t1: MenuItem;
    let t2: MenuItem;
    let t3: MenuItem;

    if (isWin || candidates.length === 1) {
      const winner = pickPool[Math.floor(Math.random() * pickPool.length)];
      t1 = winner;
      t2 = winner;
      t3 = winner;
    } else {
      // 불일치 시 40% 확률로 1·2열 일치(리치) 연출, 60%는 3열 모두 다른 음식
      const shuffled = shuffle(candidates);
      t1 = shuffled[0];
      if (Math.random() < 0.4) {
        t2 = t1;
        t3 = shuffled[1];
      } else {
        t2 = shuffled[1];
        t3 = shuffled[2] || shuffled[0];
      }
    }

    // 현재 중앙에 떠 있는 메뉴에서 자연스럽게 이어서 회전 시작
    const cur1 = stoppedMenus?.[0] || candidates[0];
    const cur2 = stoppedMenus?.[1] || candidates[1] || candidates[0];
    const cur3 = stoppedMenus?.[2] || candidates[2] || candidates[0];

    const s1 = buildStrip(candidates, cur1, t1, 16);
    const s2 = buildStrip(candidates, cur2, t2, 22);
    const s3 = buildStrip(candidates, cur3, t3, 28);

    setStrips([s1, s2, s3]);
    setSpinning(true);
    setLocked([false, false, false]);
    setStoppedMenus(null);
    setJackpot(null);
    setIsReach(false);

    y1.setValue(centerOffset(1));
    y2.setValue(centerOffset(1));
    y3.setValue(centerOffset(1));
    winPop.setValue(1);

    const easeSlot = Easing.bezier(0.12, 0.88, 0.22, 1);

    const a1 = Animated.timing(y1, {
      toValue: centerOffset(s1.length - 2),
      duration: 980,
      easing: easeSlot,
      useNativeDriver: useNative,
    });
    const a2 = Animated.timing(y2, {
      toValue: centerOffset(s2.length - 2),
      duration: 1680,
      easing: easeSlot,
      useNativeDriver: useNative,
    });
    const a3 = Animated.timing(y3, {
      toValue: centerOffset(s3.length - 2),
      duration: 2480,
      easing: easeSlot,
      useNativeDriver: useNative,
    });

    animsRef.current = [a1, a2, a3];
    a1.start();
    a2.start();
    a3.start();

    timersRef.current = [
      setTimeout(() => {
        setLocked([true, false, false]);
      }, 980),
      setTimeout(() => {
        setLocked([true, true, false]);
        if (t1.n === t2.n) setIsReach(true);
      }, 1680),
      setTimeout(() => {
        setLocked([true, true, true]);
        setSpinning(false);
        setIsReach(false);
        setStoppedMenus([t1, t2, t3]);

        if (t1.n === t2.n && t2.n === t3.n) {
          setJackpot(t1);
          setLastJackpotName(t1.n);
          setMissStreak(0);
          winPop.setValue(0.93);
          Animated.spring(winPop, {
            toValue: 1,
            friction: 5,
            tension: 130,
            useNativeDriver: useNative,
          }).start();
        } else {
          setMissStreak((prev) => prev + 1);
        }
      }, 2510),
    ];
  };

  const reelAnims = [y1, y2, y3];
  const reasons = jackpot ? getReasons(jackpot) : [];
  const isMiss = !spinning && stoppedMenus !== null && jackpot === null;

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* 상단 헤더 */}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backBtn} hitSlop={8}>
          <Text style={styles.backText}>← 홈으로</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.headerTitle}>🎰 메뉴 슬롯머신</Text>
        <View style={styles.backBtn} />
      </View>

      <Text style={styles.sub}>
        후보 {candidates.length}개 중 가운데 줄에 같은 음식 3개가 맞으면 당첨!
      </Text>

      {/* 클래식 드럼형 3열 슬롯머신 본체 */}
      <Animated.View
        style={[
          styles.cabinet,
          jackpot && styles.cabinetJackpot,
          { transform: [{ scale: winPop }] },
        ]}
      >
        <View style={styles.cabinetTop}>
          <View style={styles.dots}>
            {locked.map((on, i) => (
              <View key={i} style={[styles.dot, on && styles.dotOn]} />
            ))}
          </View>
          <Text style={[styles.cabinetBadge, isReach && styles.cabinetBadgeReach]}>
            {jackpot
              ? '🎉 3연속 일치 · 당첨!'
              : isReach
              ? '🔥 2열 일치! 마지막 열…'
              : spinning
              ? 'SPINNING…'
              : isMiss
              ? '😅 아깝네요, 한 번 더!'
              : '3 MATCH JACKPOT'}
          </Text>
          <View style={styles.dots}>
            {locked.map((on, i) => (
              <View key={i} style={[styles.dot, on && styles.dotOn]} />
            ))}
          </View>
        </View>

        {/* 드럼 윈도우 + 좌우 중앙 페이라인 포인터 */}
        <View style={styles.drumStage}>
          <Text style={[styles.payArrowLeft, jackpot && styles.payArrowActive]}>▶</Text>
          <Text style={[styles.payArrowRight, jackpot && styles.payArrowActive]}>◀</Text>

          <View style={styles.reelsRow}>
            {strips.map((strip, colIdx) => {
              const isLocked = locked[colIdx];
              return (
                <View
                  key={colIdx}
                  style={[
                    styles.reelFrame,
                    isLocked && styles.reelFrameLocked,
                    jackpot && styles.reelFrameJackpot,
                  ]}
                >
                  <View style={styles.reelWindow}>
                    <Animated.View style={{ transform: [{ translateY: reelAnims[colIdx] }] }}>
                      {strip.map((item, rowIdx) => (
                        <View key={`${colIdx}-${item.n}-${rowIdx}`} style={styles.reelCell}>
                          <MenuArt menu={item} size={IMG_SIZE} />
                        </View>
                      ))}
                    </Animated.View>

                    {/* 상단 드럼 원통 그림자 (위쪽 절반 메뉴 음영) */}
                    <LinearGradient
                      colors={['rgba(38, 24, 12, 0.56)', 'rgba(38, 24, 12, 0.16)', 'rgba(38, 24, 12, 0)']}
                      locations={[0, 0.55, 1]}
                      style={styles.topShade}
                      pointerEvents="none"
                    />

                    {/* 하단 드럼 원통 그림자 (아래쪽 절반 메뉴 음영) */}
                    <LinearGradient
                      colors={['rgba(38, 24, 12, 0)', 'rgba(38, 24, 12, 0.16)', 'rgba(38, 24, 12, 0.56)']}
                      locations={[0, 0.45, 1]}
                      style={styles.bottomShade}
                      pointerEvents="none"
                    />

                    {/* 중앙 당첨 기준선 (위·아래 라인) */}
                    <View
                      style={[
                        styles.centerGuide,
                        isLocked && styles.centerGuideLocked,
                        jackpot && styles.centerGuideJackpot,
                      ]}
                      pointerEvents="none"
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* 릴 하단 정지 표시등 */}
        <View style={styles.reelIndicators}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.indicatorItem}>
              <Text style={[styles.indicatorText, locked[i] && styles.indicatorTextOn]}>
                {locked[i] ? `● ${i + 1}열 정지` : `○ ${i + 1}열`}
              </Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* 결과 안내 영역 */}
      {isMiss && stoppedMenus && (
        <View style={styles.missBox}>
          <Text style={styles.missTitle}>아쉽게 불일치했어요. 가운데 줄 3개가 같아야 선택돼요</Text>
          <Text style={styles.missDetail}>
            {stoppedMenus[0].n} · {stoppedMenus[1].n} · {stoppedMenus[2].n}
          </Text>
        </View>
      )}

      {jackpot && (
        <View style={styles.winBox}>
          <Text style={styles.winLabel}>🎉 오늘의 점심 당첨!</Text>
          <Text style={styles.winName}>{jackpot.n}</Text>
          <Text style={styles.winMeta}>
            {jackpot.c} · {jackpot.t.join(' · ')}
          </Text>
          <View style={styles.reasons}>
            {reasons.slice(0, 2).map((r) => (
              <View key={r} style={styles.why}>
                <Text style={styles.whyText}>{r}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 액션 버튼 */}
      {!jackpot ? (
        <PrimaryButton
          icon="🎰"
          label={
            spinning
              ? '슬롯 돌아가는 중…'
              : isMiss
              ? '다시 돌리기!'
              : '슬롯 돌리기!'
          }
          onPress={handleSpin}
          style={[styles.fullBtn, spinning && styles.disabledBtn]}
        />
      ) : (
        <>
          <PrimaryButton
            label={`✅ ${jackpot.n}(으)로 선택 확정!`}
            onPress={() => onConfirmWinner(jackpot)}
            style={styles.fullBtn}
          />
          <MapButton
            label={`📍 주변 ${jackpot.n} 맛집 찾기 (네이버 지도)`}
            onPress={() => onFindNearby(jackpot)}
            style={styles.fullBtn}
          />
          <SlotButton
            icon="🎰"
            label="한 번 더 돌리기"
            onPress={handleSpin}
            style={styles.fullBtn}
          />
        </>
      )}

      <GhostButton
        label="🔄 새 15개 후보 뽑기"
        onPress={() => {
          if (!spinning) onRefreshCandidates();
        }}
        style={[styles.fullBtn, spinning && styles.disabledBtn]}
      />

      {/* 현재 슬롯 후보 15개 목록 */}
      <View style={styles.poolSection}>
        <Text style={styles.poolTitle}>오늘의 슬롯 후보 ({candidates.length}개)</Text>
        <View style={styles.poolChips}>
          {candidates.map((m) => (
            <Chip key={m.n} label={`${m.e} ${m.n}`} small active={jackpot?.n === m.n} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  backBtn: {
    width: 78,
  },
  backText: {
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    fontWeight: '400',
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    textAlign: 'center',
  },
  sub: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    textAlign: 'center',
    marginBottom: 14,
  },
  cabinet: {
    backgroundColor: COLORS.vsBg,
    borderRadius: 26,
    paddingVertical: 15,
    paddingHorizontal: 14,
    borderWidth: 3,
    borderColor: '#6b533a',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  cabinetJackpot: {
    borderColor: COLORS.vsText,
    borderWidth: 4,
  },
  cabinetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  dots: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6b533a',
  },
  dotOn: {
    backgroundColor: COLORS.vsText,
  },
  cabinetBadge: {
    color: COLORS.vsText,
    fontSize: 13,
    fontFamily: FONTS.title,
    fontWeight: '400',
    letterSpacing: 0.6,
  },
  cabinetBadgeReach: {
    color: '#ff9b52',
  },
  drumStage: {
    position: 'relative',
    paddingHorizontal: 8,
  },
  payArrowLeft: {
    position: 'absolute',
    left: -5,
    top: WINDOW_H / 2 - 9,
    fontSize: 14,
    color: '#d9a84e',
    zIndex: 10,
  },
  payArrowRight: {
    position: 'absolute',
    right: -5,
    top: WINDOW_H / 2 - 9,
    fontSize: 14,
    color: '#d9a84e',
    zIndex: 10,
  },
  payArrowActive: {
    color: COLORS.vsText,
  },
  reelsRow: {
    flexDirection: 'row',
    gap: 7,
  },
  reelFrame: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#b9935a',
    overflow: 'hidden',
  },
  reelFrameLocked: {
    borderColor: COLORS.accent,
  },
  reelFrameJackpot: {
    borderColor: COLORS.vsText,
    borderWidth: 3.5,
  },
  reelWindow: {
    height: WINDOW_H,
    overflow: 'hidden',
    position: 'relative',
  },
  reelCell: {
    height: CELL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: CELL_H * 0.56,
    zIndex: 4,
  },
  bottomShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: CELL_H * 0.56,
    zIndex: 4,
  },
  centerGuide: {
    position: 'absolute',
    top: CELL_H * 0.5,
    left: 0,
    right: 0,
    height: CELL_H,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: 'rgba(255, 138, 61, 0.45)',
    zIndex: 5,
  },
  centerGuideLocked: {
    borderColor: 'rgba(255, 107, 44, 0.85)',
  },
  centerGuideJackpot: {
    borderTopWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: COLORS.vsText,
  },
  reelIndicators: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 8,
  },
  indicatorItem: {
    flex: 1,
    alignItems: 'center',
  },
  indicatorText: {
    fontSize: 11,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.slotLabel,
  },
  indicatorTextOn: {
    color: COLORS.vsText,
  },
  missBox: {
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  missTitle: {
    fontSize: 14,
    fontFamily: FONTS.body,
    fontWeight: '400',
    color: COLORS.text,
  },
  missDetail: {
    fontSize: 13,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    marginTop: 4,
  },
  winBox: {
    marginTop: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 3,
    borderColor: COLORS.primary,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  winLabel: {
    fontSize: 14,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.primary,
  },
  winName: {
    fontSize: 28,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.text,
    marginTop: 4,
  },
  winMeta: {
    fontSize: 14,
    fontFamily: FONTS.body,
    color: COLORS.subText,
    marginTop: 2,
  },
  reasons: {
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  why: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  whyText: {
    color: COLORS.subText,
    fontSize: 13,
    fontFamily: FONTS.body,
    fontWeight: '400',
    textAlign: 'center',
  },
  fullBtn: {
    width: '100%',
  },
  disabledBtn: {
    opacity: 0.6,
  },
  poolSection: {
    marginTop: 22,
  },
  poolTitle: {
    fontSize: 14,
    fontFamily: FONTS.title,
    fontWeight: '400',
    color: COLORS.subText,
    marginBottom: 10,
  },
  poolChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
});
