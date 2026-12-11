import { Platform } from 'react-native';

/**
 * 폰트는 이 두 줄만 바꾸면 앱 전체에 반영돼요.
 * (웹은 `scripts/polish-web-dist.mjs`가 넣는 Google Fonts 링크, 앱은 시스템 폰트를 써요)
 */
const TITLE_FAMILY = 'Jua'; // 제목·버튼·음식명 등 포인트 텍스트
const BODY_FAMILY = 'Gowun Dodum'; // 설명·부제·태그 등 본문 텍스트

/** 두 폰트 모두 400 굵기만 있어서, 굵은 글씨는 브라우저가 합성해 뭉개져요. → fontWeight는 '400'으로 둬요. */
const FALLBACK_STACK =
  "'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif";

export const FONTS = {
  /** 제목·버튼·음식명·배지 등 포인트 텍스트 */
  title: Platform.select({ web: `'${TITLE_FAMILY}', ${FALLBACK_STACK}`, default: undefined }),
  /** 설명·부제·태그·안내문 등 본문 텍스트 */
  body: Platform.select({ web: `'${BODY_FAMILY}', ${FALLBACK_STACK}`, default: undefined }),
} as const;

export const COLORS = {
  bg: '#f2f4f6',
  bgGradEnd: '#e5e8eb',
  surface: '#ffffff',
  text: '#191f28',
  subText: '#4e5968',
  mutedText: '#8b95a1',
  /** 입력 placeholder — 흰 배경에서 WCAG AA(4.62:1)를 넘는 회색 */
  placeholderText: '#6b7684',
  border: '#e5e8eb',
  /** 주 버튼·파란 텍스트 — 흰 글자 대비 5.41:1, #f2f4f6 위 4.91:1 */
  primary: '#1b64da',
  /** 눌린 상태 — 흰 글자 대비 6.96:1 */
  primaryShadow: '#1554bb',
  accent: '#1b64da',
  vsBg: '#191f28',
  vsText: '#ffffff',
  exclBg: '#f2f4f6',
  exclBorder: '#d1d6db',
  exclText: '#8b95a1',
  danger: '#f04452',
  up: '#1b64da',
  down: '#6b7684',
  toastBg: '#191f28',
  /** 네이버 지도 버튼 — 브랜드 그린 위 글자는 어두운 잉크(6.56:1) */
  naver: '#03c75a',
  naverText: '#0b2e1a',
  /** 슬롯머신 캐비닛 위 금색 라벨 — #191f28 위 6.11:1 */
  slotLabel: '#b09a7a',
} as const;
