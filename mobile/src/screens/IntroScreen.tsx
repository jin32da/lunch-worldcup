import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Image, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/Buttons';
import { COLORS } from '../theme';

const APP_LOGO = require('../../assets/logo.png');

interface Props {
  onStart: () => void;
}

export function IntroScreen({ onStart }: Props) {
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 420,
        useNativeDriver: useNative,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [fade, scale]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {/* Top Orange Curved Hero */}
      <View style={styles.heroOuter}>
        <LinearGradient
          colors={[COLORS.primary, '#4593fc']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[styles.heroBg, { paddingTop: Math.max(insets.top, 18) + 18 }]}
        >
          <View style={styles.glowCircle} pointerEvents="none" />

          <View style={styles.topBadge}>
            <Text style={styles.topBadgeText}>TODAY&apos;S LUNCH MATCH</Text>
          </View>

          <Animated.View
            style={[
              styles.logoWrap,
              {
                opacity: fade,
                transform: [{ scale }],
              },
            ]}
          >
            <Image
              source={APP_LOGO}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="점심메뉴 월드컵 로고"
            />
          </Animated.View>
        </LinearGradient>
      </View>

      {/* Bottom Cream Copy & CTA */}
      <View style={[styles.body, { paddingBottom: Math.max(insets.bottom, 20) + 12 }]}>
        <View style={styles.copyBlock}>
          <Text style={styles.title}>점심메뉴 월드컵</Text>
          <Text style={styles.subLight}>매일 반복되는 점심 고민,</Text>
          <Text style={styles.subBold}>두 개 중 하나만 골라 3분 안에 결정해요!</Text>

          <View style={styles.rounds}>
            {(['16강', '8강', '4강'] as const).map((label) => (
              <View key={label} style={styles.roundPill}>
                <Text style={styles.roundPillText}>{label}</Text>
              </View>
            ))}
            <View style={[styles.roundPill, styles.finalPill]}>
              <Text style={styles.finalPillText}>결승</Text>
            </View>
          </View>
        </View>

        <PrimaryButton label="시작하기" onPress={onStart} style={styles.cta} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.bg,
  },
  scroll: {
    flexGrow: 1,
  },
  heroOuter: {
    width: '100%',
    overflow: 'hidden',
  },
  heroBg: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 38,
    borderBottomLeftRadius: 160,
    borderBottomRightRadius: 160,
    position: 'relative',
    overflow: 'hidden',
  },
  glowCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    top: 58,
  },
  topBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 999,
    marginBottom: 16,
  },
  topBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  logoWrap: {
    width: 156,
    height: 156,
    borderRadius: 36,
    overflow: 'hidden',
    alignSelf: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  body: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  copyBlock: {
    alignItems: 'center',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  subLight: {
    fontSize: 16,
    color: COLORS.subText,
    textAlign: 'center',
    lineHeight: 24,
  },
  subBold: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 24,
  },
  rounds: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 26,
    flexWrap: 'wrap',
  },
  roundPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 16,
  },
  roundPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.subText,
  },
  finalPill: {
    backgroundColor: COLORS.vsBg,
    borderColor: COLORS.vsBg,
  },
  finalPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.vsText,
  },
  cta: {
    width: '100%',
    marginTop: 32,
  },
});
