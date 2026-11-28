import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import React, { ComponentRef, useRef } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { GhostButton, PrimaryButton } from '../components/Buttons';
import { MenuArt } from '../components/MenuArt';
import { COLORS } from '../theme';
import { ShareCardParams } from '../types';
import { copyToClipboard } from '../utils/platform';
import { renderWebCardBlob } from '../utils/webShareCard';

interface Props {
  params: ShareCardParams;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export function ShareCardScreen({ params, onBack, onToast }: Props) {
  const { menu, title, reasons } = params;
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  const now = new Date();
  const dateStr = `${now.getFullYear()}.${now.getMonth() + 1}.${now.getDate()}`;
  const fileName = `점심메뉴월드컵_${menu.n}.png`;
  const shareText = `🍽️ ${title} ${menu.n}!\n${reasons.slice(0, 1).join('')}`;

  const captureNativeUri = async (): Promise<string | null> => {
    try {
      if (!cardRef.current) return null;
      return await captureRef(cardRef as Parameters<typeof captureRef>[0], {
        format: 'png',
        quality: 1,
        width: 1080,
        height: 1350,
      });
    } catch {
      return null;
    }
  };

  const handleShare = async () => {
    if (Platform.OS === 'web') {
      const blob = await renderWebCardBlob(menu, title, reasons);
      if (blob && typeof navigator !== 'undefined' && typeof File !== 'undefined') {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], text: shareText });
            return;
          } catch {
            return;
          }
        }
        if (navigator.share) {
          try {
            await navigator.share({ text: shareText });
            return;
          } catch {
            return;
          }
        }
      }
      const copied = await copyToClipboard(shareText);
      if (copied) onToast('공유 문구를 복사했어요 📋');
      return;
    }

    const uri = await captureNativeUri();
    if (uri && (await Sharing.isAvailableAsync())) {
      try {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: title });
        return;
      } catch {
        // fallback below
      }
    }
    try {
      await Share.share({ message: shareText });
    } catch {
      const copied = await copyToClipboard(shareText);
      if (copied) onToast('복사했어요 📋');
    }
  };

  const handleSave = async () => {
    if (Platform.OS === 'web') {
      const blob = await renderWebCardBlob(menu, title, reasons);
      if (!blob || typeof document === 'undefined') {
        onToast('카드를 만들지 못했어요');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onToast('저장했어요 💾');
      return;
    }

    const uri = await captureNativeUri();
    if (!uri) {
      onToast('카드를 만들지 못했어요');
      return;
    }
    const perm = await MediaLibrary.requestPermissionsAsync();
    if (!perm.granted) {
      onToast('갤러리 저장 권한이 필요해요');
      return;
    }
    try {
      await MediaLibrary.saveToLibraryAsync(uri);
      onToast('갤러리에 저장했어요 💾');
    } catch {
      onToast('저장하지 못했어요');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <Text style={styles.h1}>공유 카드</Text>
      <Text style={styles.sub}>이미지로 저장하거나 단톡방에 공유해요.</Text>

      <View ref={cardRef} collapsable={false} style={styles.cardShadow}>
        <LinearGradient colors={[COLORS.bg, COLORS.bgGradEnd]} style={styles.card}>
          <Text style={styles.brand}>🍽️ 점심메뉴 월드컵</Text>
          <Text style={styles.cardTitle}>{title}</Text>

          <View style={styles.artBox}>
            <MenuArt menu={menu} size={156} big />
          </View>

          <Text style={styles.menuName}>{menu.n}</Text>
          <Text style={styles.menuMeta}>
            {menu.c} · {menu.t.join(' · ')}
          </Text>

          <View style={styles.reasonList}>
            {reasons.slice(0, 2).map((r) => (
              <View key={r} style={styles.reasonPill}>
                <Text style={styles.reasonText}>{r}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.date}>{dateStr}</Text>
        </LinearGradient>
      </View>

      <PrimaryButton label="📤 공유하기" onPress={handleShare} />
      <GhostButton label="💾 이미지로 저장" onPress={handleSave} />
      <GhostButton label="돌아가기" onPress={onBack} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  h1: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 6,
  },
  sub: {
    fontSize: 14,
    color: COLORS.subText,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  cardShadow: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  card: {
    width: '100%',
    aspectRatio: 1080 / 1350,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: COLORS.subText,
    fontSize: 14,
    fontWeight: '600',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '800',
  },
  artBox: {
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuName: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '800',
  },
  menuMeta: {
    color: COLORS.subText,
    fontSize: 14,
    fontWeight: '500',
  },
  reasonList: {
    gap: 6,
    alignItems: 'center',
    width: '100%',
  },
  reasonPill: {
    backgroundColor: COLORS.surface,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  reasonText: {
    color: COLORS.subText,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  date: {
    color: COLORS.mutedText,
    fontSize: 12,
    fontWeight: '500',
  },
});
