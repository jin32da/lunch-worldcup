import * as Clipboard from 'expo-clipboard';
import { Alert, Platform } from 'react-native';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.prompt) {
      window.prompt('아래 글을 복사해서 보내 주세요', text);
    }
    return false;
  }
}

export function confirmAction(title: string, message: string, onConfirm: () => void): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: '취소', style: 'cancel' },
    { text: '확인', style: 'destructive', onPress: onConfirm },
  ]);
}
