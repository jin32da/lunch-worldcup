import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, '..');
const distDir = path.join(mobileDir, 'dist');
const htmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('dist/index.html not found. Run `expo export --platform web` first.');
  process.exit(1);
}

// Copy OG preview image from mobile/assets/og-image.png (works even when CI root dir is mobile/)
const ogSrcCandidates = [
  path.join(mobileDir, 'assets', 'og-image.png'),
  path.resolve(mobileDir, '..', 'docs', 'app_logo.png'),
  path.join(mobileDir, 'assets', 'icon.png'),
];
const ogSrc = ogSrcCandidates.find((p) => fs.existsSync(p));
if (ogSrc) {
  fs.copyFileSync(ogSrc, path.join(distDir, 'og-image.png'));
}

// 0) 맛집지도 3D 모듈(pastel-hex-map.js, 약 820KB)은 필요한 화면에서만 동적 로드하므로
//    번들에 넣지 않고 dist/vendor/ 로 그대로 복사해 둡니다.
const vendorSrc = path.join(mobileDir, 'assets', 'vendor', 'pastel-hex-map.js');
if (fs.existsSync(vendorSrc)) {
  const vendorDir = path.join(distDir, 'vendor');
  fs.mkdirSync(vendorDir, { recursive: true });
  fs.copyFileSync(vendorSrc, path.join(vendorDir, 'pastel-hex-map.js'));
  console.log('Copied assets/vendor/pastel-hex-map.js → dist/vendor/pastel-hex-map.js');
} else {
  console.warn('WARN: assets/vendor/pastel-hex-map.js not found; 맛집지도 모듈을 복사하지 못했어요.');
}

let html = fs.readFileSync(htmlPath, 'utf8');

// 1) Set Korean document language
html = html.replace(/<html\s+lang="[^"]*"/i, '<html lang="ko"');

// 1-1) 앱인토스 심사 가이드: 지도처럼 확대·축소가 꼭 필요한 화면이 아니면 핀치 줌을 막아요.
//      (앱인토스 WebView는 기본으로 줌이 열려 있어 viewport meta로 막아야 해요)
const viewportMeta =
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />';
const viewportPattern = /<meta\s+name=["']viewport["'][^>]*>/i;
if (viewportPattern.test(html)) {
  html = html.replace(viewportPattern, viewportMeta);
} else if (/<head[^>]*>/i.test(html)) {
  html = html.replace(/<head[^>]*>/i, (m) => `${m}\n    ${viewportMeta}`);
} else {
  console.warn('WARN: <head> not found; viewport meta not injected.');
}

// 2) Prevent white flash before JS bundle renders
html = html.replace(
  'body {\n        overflow: hidden;\n      }',
  'body {\n        overflow: hidden;\n        background-color: #f2f4f6;\n      }'
);

// 2-1) Load web fonts (Jua: 제목·버튼, Gowun Dodum: 본문).
//      폰트를 바꿀 땐 여기 URL과 src/theme.ts의 FONTS만 고치면 돼요.
const fontLinks = [
  '<link rel="preconnect" href="https://fonts.googleapis.com" />',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap" />',
].join('\n    ');
if (!html.includes('fonts.googleapis.com/css2')) {
  if (/<\/title>/i.test(html)) {
    html = html.replace(/<\/title>/i, (m) => `${m}\n    ${fontLinks}`);
  } else if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n    ${fontLinks}`);
  } else {
    console.warn('WARN: <head> not found; Google Fonts link not injected.');
  }
}

// 2-2) 앱 이름은 `한끼결정`으로 고정해요. (app.json 값이 바뀌어도 제목이 흔들리지 않게)
html = html.replace(/<title>[^<]*<\/title>/i, '<title>한끼결정</title>');

// 3) Inject SEO + Open Graph meta tags for KakaoTalk / Slack / SNS link previews
const metaTags = [
  '<meta name="description" content="오늘 점심 뭐 먹지? 한끼결정에서 16강 대결·슬롯머신·팀 투표로 3분 만에 정해요!" />',
  '<meta name="theme-color" content="#f2f4f6" />',
  '<meta property="og:type" content="website" />',
  '<meta property="og:title" content="한끼결정" />',
  '<meta property="og:description" content="오늘 점심 뭐 먹지? 2개 중 하나만 골라 3분 안에 결정해요!" />',
  '<meta property="og:image" content="/og-image.png" />',
].join('\n    ');

if (!html.includes('og:title')) {
  html = html.replace('</title>', `</title>\n    ${metaTags}`);
}

// 4) Inject a branded loading screen inside #root.
// React clears #root as soon as it mounts, so this only shows while the JS bundle loads.
const bootCss = `<style id="lunch-boot-style">
      .lw-boot {
        width: 100%;
        height: 100%;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0;
        background-color: #f2f4f6;
        font-family: 'Gowun Dodum', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .lw-boot-logo {
        width: 76px;
        height: 76px;
        border-radius: 20px;
        object-fit: cover;
        box-shadow: 0 6px 18px rgba(25, 31, 40, 0.08);
      }
      .lw-boot-title {
        margin-top: 18px;
        color: #191f28;
        font-family: 'Jua', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
        font-size: 20px;
        font-weight: 400;
        letter-spacing: -0.3px;
        line-height: 1.4;
      }
      .lw-boot-sub {
        margin-top: 6px;
        color: #4e5968;
        font-family: 'Gowun Dodum', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
        font-size: 14px;
        font-weight: 400;
        letter-spacing: -0.2px;
      }
      .lw-boot-spinner {
        margin-top: 28px;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 3px solid rgba(49, 130, 246, 0.18);
        border-top-color: #3182f6;
        animation: lw-boot-spin 0.7s linear infinite;
      }
      @keyframes lw-boot-spin {
        to { transform: rotate(360deg); }
      }
      @media (prefers-reduced-motion: reduce) {
        .lw-boot-spinner { animation-duration: 1.6s; }
      }
    </style>`;

const bootHtml = `<div class="lw-boot" role="status" aria-live="polite" aria-label="오늘의 점심을 준비하고 있어요">
      <img class="lw-boot-logo" src="/og-image.png" width="76" height="76" alt="" />
      <div class="lw-boot-title">한끼결정</div>
      <div class="lw-boot-sub">오늘의 점심을 준비하고 있어요</div>
      <div class="lw-boot-spinner" aria-hidden="true"></div>
    </div>`;

if (html.includes('lw-boot')) {
  console.log('Boot loading screen already present, skipping injection.');
} else {
  // Match the empty root element Expo emits, tolerant of attribute order, extra
  // attributes, whitespace and self-closing variants across `expo export` versions.
  const rootPattern = /<div\b([^>]*\bid=["']root["'][^>]*)>\s*<\/div>/i;
  if (rootPattern.test(html)) {
    html = html.replace(rootPattern, (_m, attrs) => `<div${attrs}>${bootHtml}</div>`);
  } else if (/<div\b[^>]*\bid=["']root["'][^>]*>/i.test(html)) {
    // Root already has children (or an unexpected shape): still inject our screen
    // as its first child so a partially rendered tree is never left blank.
    html = html.replace(/(<div\b[^>]*\bid=["']root["'][^>]*>)/i, `$1${bootHtml}`);
    console.warn('WARN: #root was not empty; boot screen injected as first child.');
  } else {
    console.warn('WARN: #root element not found in dist/index.html; boot screen not injected.');
  }

  if (!html.includes('lunch-boot-style')) {
    html = html.replace('</head>', `  ${bootCss}\n  </head>`);
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log(
  'Polished dist/index.html (lang=ko, bg=#f2f4f6, Google Fonts Jua/Gowun Dodum, SEO/OG tags, og-image.png, boot loader)'
);
