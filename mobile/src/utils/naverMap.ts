import { Linking, Platform } from 'react-native';
import { isMobileUserAgent, isTossWebView, openExternalUrl } from './bridge';

/**
 * 우승 메뉴명으로 네이버 지도 주변 맛집 검색을 엽니다.
 * - PC 웹: map.naver.com 새 탭
 * - 모바일 웹 / 앱인토스 WebView: m.map.naver.com 새 창
 * - Android / iOS 앱: 네이버 지도 앱(nmap://) 우선 실행 후 미설치 시 모바일 웹 폴백
 */
export async function openNaverMapNearby(menuName: string): Promise<boolean> {
  const query = `${menuName} 맛집`;
  const encoded = encodeURIComponent(query);
  const mobileWebUrl = `https://m.map.naver.com/search2/search.naver?query=${encoded}`;
  const desktopWebUrl = `https://map.naver.com/p/search/${encoded}`;

  if (Platform.OS === 'web') {
    // 앱인토스 WebView는 항상 모바일 화면이에요.
    const targetUrl = isMobileUserAgent() || isTossWebView() ? mobileWebUrl : desktopWebUrl;
    return openExternalUrl(targetUrl);
  }

  // 네이티브 앱에서만 앱 스킴을 시도해요. (웹/WebView에서 nmap:// 호출은 차단돼요)
  const appUrl = `nmap://search?query=${encoded}&appname=lunch-worldcup`;
  try {
    const supported = await Linking.canOpenURL(appUrl);
    if (supported) {
      await Linking.openURL(appUrl);
      return true;
    }
  } catch {
    // 네이버 지도 앱 미설치 시 웹으로 폴백
  }

  try {
    await Linking.openURL(mobileWebUrl);
    return true;
  } catch {
    return false;
  }
}
