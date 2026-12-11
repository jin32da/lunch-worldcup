import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import React, { ComponentRef, useRef, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { GhostButton, PrimaryButton } from '../components/Buttons';
import { MenuArt } from '../components/MenuArt';
import { ScreenHeader } from '../components/ScreenHeader';
import { COLORS, FONTS } from '../theme';
import { ShareCardParams } from '../types';
import { isTossWebView } from '../utils/bridge';
import { copyToClipboard } from '../utils/platform';
import { renderWebCardBlob, renderWebCardDataUrl } from '../utils/webShareCard';

interface Props {
  params: ShareCardParams;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export function ShareCardScreen({ params, onBack, onToast }: Props) {
  const { menu, title, reasons } = params;
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const now = new Date();
  const dateStr = `${now.getFullYear()}.${now.getMonth() + 1}.${now.getDate()}`;
  const fileName = `한끼결정_${menu.n}.png`;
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
            // 사용자가 공유를 취소했거나 지원되지 않아요 → 아래 폴백
          }
        }
      }
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({ text: shareText });
          return;
        } catch {
          // 아래 복사 폴백으로 이어져요.
        }
      }
      const copied = await copyToClipboard(shareText);
      if (copied) onToast('공유 문구를 복사했어요 📋');
      else onToast('공유 문구를 복사하지 못했어요');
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
    if (busy) return;

    if (Platform.OS === 'web') {
      setBusy(true);
      try {
        const blob = await renderWebCardBlob(menu, title, reasons);
        if (!blob || typeof document === 'undefined') {
          onToast('카드를 만들지 못했어요');
          return;
        }

        // 토스 앱(인앱 WebView)에서는 파일 다운로드가 막히는 경우가 많아요.
        // 저장됐다고 잘못 안내하지 않고, 이미지를 띄워 길게 눌러 저장하도록 안내해요.
        if (isTossWebView()) {
          const dataUrl = await renderWebCardDataUrl(menu, title, reasons);
          if (!dataUrl) {
            onToast('카드를 만들지 못했어요');
            return;
          }
          setPreviewUri(dataUrl);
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
        onToast('이미지를 저장했어요 💾');
      } finally {
        setBusy(false);
      }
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
    <View style={styles.root}>
      <ScreenHeader title="공유 카드" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sub}>이미지로 저장하거나 단톡방에 공유해요.</Text>

        <View ref={cardRef} collapsable={false} style={styles.cardShadow}>
          <LinearGradient colors={[COLORS.bg, COLORS.bgGradEnd]} style={styles.card}>
            <Text style={styles.brand}>🍽️ 한끼결정</Text>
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
      </ScrollView>

      {previewUri ? (
        <View style={styles.previewBackdrop}>
          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>이미지를 길게 눌러 저장해 주세요</Text>
            <Text style={styles.previewSub}>
              열린 이미지를 손가락으로 길게 누르면 사진 앱에 저장할 수 있어요.
            </Text>
            {Platform.OS === 'web'
              ? React.createElement('img', {
                  src: previewUri,
                  alt: `${menu.n} 공유 카드`,
                  style: {
                    width: '100%',
                    maxHeight: '58vh',
                    objectFit: 'contain',
                    borderRadius: 16,
                    display: 'block',
                    WebkitTouchCallout: 'default',
                    WebkitUserSelect: 'auto',
                  } as React.CSSProperties,
                })
              : null}
            <PrimaryButton label="닫기" onPress={() => setPreviewUri(null)} />
          </View>
        </View>
      ) : null}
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
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontFamily: FONTS.title,
    fontWeight: '400',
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
    fontFamily: FONTS.title,
    fontWeight: '400',
  },
  menuMeta: {
    color: COLORS.subText,
    fontSize: 14,
    fontFamily: FONTS.body,
    fontWeight: '400',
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
    fontFamily: FONTS.body,
    fontWeight: '400',
    textAlign: 'center',
  },
  date: {
    color: COLORS.mutedText,
    fontSize: 12,
    fontFamily: FONTS.body,
    fontWeight: '400',
  },
  previewBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(25, 31, 40, 0.72)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
  },
  previewTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontFamily: FONTS.title,
    fontWeight: '400',
    textAlign: 'center',
  },
  previewSub: {
    color: COLORS.subText,
    fontSize: 13,
    fontFamily: FONTS.body,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 12,
    lineHeight: 18,
  },
});
