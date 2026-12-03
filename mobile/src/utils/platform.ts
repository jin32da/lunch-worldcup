import * as Clipboard from 'expo-clipboard';
import { Platform } from 'react-native';

/**
 * 웹(특히 인앱 WebView)에서 클립보드 API가 막혔을 때 쓰는 예전 방식의 복사 폴백이에요.
 * JS 대화상자(window.prompt/confirm)는 WebView에서 막히거나 어색해서 쓰지 않아요.
 */
function legacyCopyOnWeb(text: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    if (Platform.OS === 'web') return legacyCopyOnWeb(text);
    return false;
  }
}
