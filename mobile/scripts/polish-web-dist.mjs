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

let html = fs.readFileSync(htmlPath, 'utf8');

// 1) Set Korean document language
html = html.replace(/<html\s+lang="[^"]*"/i, '<html lang="ko"');

// 2) Prevent white flash before JS bundle renders
html = html.replace(
  'body {\n        overflow: hidden;\n      }',
  'body {\n        overflow: hidden;\n        background-color: #f2f4f6;\n      }'
);

// 3) Inject SEO + Open Graph meta tags for KakaoTalk / Slack / SNS link previews
const metaTags = [
  '<meta name="description" content="오늘 점심 뭐 먹지? 16강 점심메뉴 월드컵, 3열 슬롯머신, 날씨·취향 맞춤 추천, 팀 점심 투표까지!" />',
  '<meta name="theme-color" content="#f2f4f6" />',
  '<meta property="og:type" content="website" />',
  '<meta property="og:title" content="점심메뉴 월드컵" />',
  '<meta property="og:description" content="오늘 점심 뭐 먹지? 2개 중 하나만 골라 3분 안에 결정해요!" />',
  '<meta property="og:image" content="/og-image.png" />',
].join('\n    ');

if (!html.includes('og:title')) {
  html = html.replace('</title>', `</title>\n    ${metaTags}`);
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('Polished dist/index.html (lang=ko, bg=#fff4e0, SEO/OG tags, og-image.png)');
