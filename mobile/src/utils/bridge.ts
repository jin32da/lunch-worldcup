import { Linking, Platform } from 'react-native';

/**
 * 실행 환경 감지와 외부 링크 열기를 담당해요.
 *
 * 앱인토스 WebView는 웹 페이지를 그대로 실행하되 네이티브 브릿지(`window.ReactNativeWebView`)를 주입해요.
 * 이 파일은 SDK 설치 여부와 무관하게 동작해야 해요. (`@apps-in-toss/web-framework`를 정적 import하면
 * 아직 설치되지 않은 환경, 예를 들어 Cloudflare Pages 웹 배포 빌드가 깨져요.)
 */

/** 브라우저(웹)에서 실행 중인지 */
export function isWebRuntime(): boolean {
  return Platform.OS === 'web';
}

/** 토스 앱(앱인토스 WebView) 안에서 실행 중인지 */
export function isTossWebView(): boolean {
  if (!isWebRuntime() || typeof window === 'undefined') return false;
  const w = window as unknown as {
    ReactNativeWebView?: unknown;
    __appsInTossConstants?: unknown;
  };
  if (w.ReactNativeWebView) return true;
  if (w.__appsInTossConstants) return true;
  if (typeof navigator !== 'undefined' && /TossApp|Toss\//i.test(navigator.userAgent || '')) {
    return true;
  }
  return false;
}

/** 모바일 기기(브라우저 UA 기준)인지 */
export function isMobileUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

/**
 * 외부 URL을 사용자에게 보여 줘요.
 *
 * - 네이티브 앱: `Linking.openURL`
 * - 웹/앱인토스 WebView: `window.open(url, '_blank')`
 *   → 앱인토스 정책상 `window.location.href`로 외부 페이지를 여는 방식은 허용되지 않아요.
 *     (새 창 열기만 허용) 그래서 어떤 경우에도 현재 화면을 외부 페이지로 이동시키지 않아요.
 */
export async function openExternalUrl(url: string): Promise<boolean> {
  if (!isWebRuntime()) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined') return false;

  // 1) 새 창/탭으로 열기
  try {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (opened) return true;
  } catch {
    // 팝업 차단 등 → 아래 폴백 시도
  }

  // 2) 팝업이 막혔을 때의 폴백: 앵커 클릭도 새 창 요청으로 처리돼요.
  //    (window.location 이동은 앱인토스 정책 위반이라 쓰지 않아요.)
  try {
    if (typeof document === 'undefined') return false;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}
