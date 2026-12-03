# 앱인토스(Apps in Toss) WebView 출시 준비 메모

점심메뉴 월드컵을 토스 앱 안의 미니앱으로 올리기 위한 설정과 남은 절차를 정리했어요.
기준 문서(SDK 3.x, 2026-12 확인):

- SDK v3 안내(설정 파일 변경): <https://developers-apps-in-toss.toss.im/documentation/sdk/v3>
- 기존 웹 프로젝트에 SDK 연동: <https://developers-apps-in-toss.toss.im/ai-vibe-coding/tutorials/webview>
- WebView 속성 제어: <https://developers-apps-in-toss.toss.im/documentation/integration/props>
- 외부 URL 열기: <https://developers-apps-in-toss.toss.im/documentation/common/screen/open-url>
- 비게임 출시 가이드(심사 체크리스트): <https://developers-apps-in-toss.toss.im/checklist/app-nongame>
- 미니앱 등록/앱 번들: <https://developers-apps-in-toss.toss.im/guide/operation/console-workspace>
- 미니앱 테스트(QR): <https://developers-apps-in-toss.toss.im/guide/operation/toss>

---

## 1. 지금 저장소에 들어간 것

| 파일 | 내용 |
| --- | --- |
| `apps-in-toss.config.ts` | SDK 3.x 설정 파일 (`appName: 'lunch-worldcup'`, `webBundleDir: 'dist'`, 위치/클립보드 권한, WebView 옵션) |
| `package.json` | `build:ait`(= 웹 빌드 + `ait build`), `deploy:ait`, `dev` 스크립트 추가. 기존 `build:web`은 그대로라 Cloudflare Pages 배포는 영향 없어요 |
| `src/utils/bridge.ts` | 토스 WebView 감지, 외부 링크 열기 공통 처리 |
| `src/utils/naverMap.ts` | WebView에서도 새 창으로 지도 열기, `nmap://` 스킴은 네이티브 앱에서만 |
| `src/screens/ShareCardScreen.tsx` | 인앱 WebView에서 파일 다운로드가 막힐 때 "이미지를 길게 눌러 저장" 안내로 대체(저장됐다고 잘못 안내하지 않음) |
| `src/logic/weather.ts`, `HomeScreen.tsx` | 앱 첫 진입 시 위치 권한 팝업이 자동으로 뜨지 않게 하고, "현재 위치로 날씨 보기"를 눌렀을 때만 권한 요청 |
| `App.tsx` | 화면 이동을 브라우저 히스토리에 반영 → 토스 상단 뒤로가기 버튼/iOS 스와이프/안드로이드 백이 모든 화면에서 동작 |
| `scripts/polish-web-dist.mjs` | 배포 HTML에 핀치 줌 차단 viewport meta 추가 |
| `src/screens/TasteScreen.tsx` | `window.confirm` 대신 앱 안 확인 UI(WebView에서 JS 대화상자가 막히는 문제 회피) |

**중요:** `@apps-in-toss/web-framework`는 아직 `package.json`에 넣지 않았어요.
지금 넣으면 `package-lock.json`이 맞지 않아 Cloudflare Pages의 설치 단계(`npm ci`)가 실패할 수 있어요.
아래 2번처럼 집 PC에서 설치하면 `package.json`과 `package-lock.json`이 함께 갱신돼요.

---

## 2. 집 PC에서 `.ait` 파일 만들기 (정확한 명령)

```bash
# 1) 저장소 폴더로 이동 (본인 경로에 맞게)
cd ~/lunch-worldcup/mobile

# 2) 기존 의존성 설치 (이미 되어 있으면 건너뛰어도 돼요)
npm install

# 3) 앱인토스 SDK 설치 (devDependency로 추가 → 웹 배포에는 영향 없음)
npm install --save-dev @apps-in-toss/web-framework@latest

# 4) 앱 번들 생성 (웹 빌드 → dist → .ait 패키징)
npm run build:ait
```

- 결과물: `mobile/lunch-worldcup.ait` (프로젝트 루트에 생겨요. 압축 해제 기준 100MB 이하)
- `npx ait init`은 **실행하지 마세요.** 이미 `apps-in-toss.config.ts`가 있어서 덮어쓸 수 있어요.
- 웹 배포만 다시 하고 싶을 때는 예전처럼 `npm run build:web`을 쓰면 돼요.
- 3)번으로 바뀐 `package.json`, `package-lock.json`은 함께 커밋해 주세요.

업로드는 콘솔에서 해도 되고, 명령어로도 돼요.

```bash
# 콘솔: 워크스페이스 → '키' 메뉴에서 API 키 발급 후
npx ait deploy --api-key {발급받은 키}
# 또는 한 번 등록해 두고
npx ait token add
npx ait deploy
```

---

## 3. 앱인토스 콘솔 남은 절차

1. **회원가입** — 토스 비즈니스 회원 기반, 만 19세 이상 + 본인 명의 토스 앱 로그인 필요
2. **워크스페이스 만들기** — 사업자당 1개, 제작자 이름(10자 이내, 다른 제작자와 중복 불가) 입력
3. **앱 등록** (`앱 → +등록하기`)
   - 앱 이름(국문): **점심메뉴 월드컵**
   - **appName: `lunch-worldcup`** ← 설정 파일과 반드시 동일. 등록 후 변경 불가
   - 앱 유형: **비게임**
4. **앱 출시 → 등록하기** 에서 나머지 정보 입력
   - 앱 번들: `lunch-worldcup.ait` 업로드
   - 부제 / 상세 설명(접속 → 행동 → 결과 흐름으로 구체적으로)
   - 카테고리(대/중/소 분류), 고객문의 이메일
   - 앱 로고: `assets/icon.png`가 **정사각 600×600 PNG, 불투명 배경**이라 그대로 쓰면 돼요
     (사람 얼굴·토스 아이콘 재사용·둥근 모서리 이미지는 사용 불가)
   - 스크린샷(선택): 세로 636×1048 PNG 최소 3장
5. **토스앱 테스트** — '토스앱 테스트' 버튼의 QR 코드로 최소 1회 테스트(워크스페이스 멤버 + 만 19세 이상만 가능)
6. **검토 요청 → 승인 → 출시하기**
7. 수익화(인앱 광고·결제)를 할 계획이면 **사업자 등록**과 정산 정보를 별도로 준비해야 해요.

---

## 4. 심사 체크리스트 대응 현황 (비게임 출시 가이드 기준)

### 이번에 손본 항목

- **뒤로가기/내비게이션 바**: 화면 전환을 히스토리에 쌓아 토스 뒤로가기 버튼·스와이프·안드로이드 백이 모든 화면에서 동작. 첫 화면(홈)에서 뒤로가면 미니앱을 나가요.
- **외부 링크**: 네이버 지도는 `window.open(url, '_blank')`로만 열어요. (`window.location.href`로 외부 페이지를 여는 방식은 앱인토스 정책상 불가)
- **권한 동의**: 첫 진입 시 위치 권한 팝업이 자동으로 뜨지 않고, "현재 위치로 날씨 보기"를 눌렀을 때만 요청. 거부해도 서울 기준으로 모든 기능이 동작해요.
- **핀치 줌**: 배포 HTML viewport에 `maximum-scale=1, user-scalable=no` 적용(지도 화면 없음).
- **다운로드/공유 폴백**: 인앱 WebView에서 파일 저장이 막히는 경우 "저장했어요"라고 잘못 안내하지 않고, 이미지를 띄워 길게 눌러 저장하도록 안내.
- **JS 대화상자 제거**: 취향 기록 삭제 확인을 `window.confirm` 대신 앱 내 UI로 변경.

### 문제없음으로 확인한 항목

- CSR/SSG만 사용(SSR 없음), iframe 없음, `eval` 없음
- 라이트 모드 고정(`userInterfaceStyle: light`), 한국어 문서(`lang="ko"`)
- HTTPS만 사용(Open-Meteo 날씨 API), WebSocket 없음
- 결제·로그인·광고 없음 → 관련 심사 항목 해당 없음
- 비속어·은어·과장 표현 없음, 다크패턴(강제 바텀시트·오인 유도·가짜 긴급성) 없음
- 로컬 저장은 AsyncStorage(웹에서는 localStorage)만 사용, 민감정보 저장 없음

### 남은 확인 필요

- **실제 토스 앱에서 확인해야 하는 것**: `window.open`으로 지도가 열리는지(iOS는 토스 내부 브라우저로 열림), 공유 시트 동작, 안전영역 여백. QR 테스트 때 꼭 봐 주세요.
- 앱인토스 SDK의 `share`/`openURL`을 직접 쓰려면 2번에서 SDK를 설치한 뒤 아래 5번처럼 바꾸면 돼요.

---

## 5. (선택) SDK 브릿지로 바꾸는 방법

지금은 SDK를 정적 import하지 않아요. SDK가 설치되지 않은 환경(Cloudflare Pages 웹 배포)에서 빌드가 깨지지 않게 하려고, 웹 표준 API + 런타임 감지로 처리했어요.

SDK 설치 후 네이티브 브릿지를 쓰고 싶으면 두 곳만 바꾸면 돼요.

```ts
// src/utils/bridge.ts 상단
import { Device } from '@apps-in-toss/web-framework';

export async function openExternalUrl(url: string): Promise<boolean> {
  if (isTossWebView()) {
    try {
      await Device.openURL(url); // 토스 앱 기본 브라우저/연결 앱으로 열기
      return true;
    } catch {
      // 지원하지 않는 버전이면 아래 웹 방식으로 폴백
    }
  }
  // ... 기존 로직 유지
}
```

```ts
// src/screens/ShareCardScreen.tsx 공유 처리
import { Share as TossShare } from '@apps-in-toss/web-framework';
// 토스 안에서만: await TossShare.sendMessage({ message: shareText });
```

바꾼 뒤에는 `npm run build:web`이 정상인지 한 번 더 확인해 주세요(설치된 상태에서는 문제 없어요).
