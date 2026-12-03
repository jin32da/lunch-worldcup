import { defineConfig } from '@apps-in-toss/web-framework/config';

/**
 * 앱인토스(Apps in Toss) WebView 미니앱 설정
 *
 * - SDK 3.x 기준 설정 파일이에요. (2.x의 `granite.config.ts` → `apps-in-toss.config.ts`)
 * - 앱 이름/아이콘/카테고리는 앱인토스 콘솔에서 관리해요. (`brand`는 3.x에서 deprecated)
 * - `appName`은 콘솔에 등록한 앱 이름과 같아야 해요. (`intoss://lunch-worldcup` 딥링크로도 쓰여요)
 * - 빌드 산출물 위치는 Expo web export 결과와 같은 `dist`예요.
 */
export default defineConfig({
  appName: 'lunch-worldcup',
  webView: {
    // 당겨서 새로고침/바운스로 화면이 흔들리지 않게 고정해요.
    pullToRefreshEnabled: false,
    bounces: false,
    overScrollMode: 'never',
    // 소리 나는 콘텐츠는 없지만, 자동 재생은 막아 둬요.
    mediaPlaybackRequiresUserAction: true,
  },
  permissions: [
    // 날씨 추천에만 쓰고, 사용자가 '현재 위치로 날씨 보기'를 눌렀을 때만 요청해요.
    { name: 'geolocation', access: 'access' },
    // 결과 코드/공유 문구 복사에 써요.
    { name: 'clipboard', access: 'write' },
  ],
  webBundleDir: 'dist',
});
