import { MENU } from '../data/menu';
import { LogEntry, MenuItem, Mood, TasteData, WeatherMode, WeatherState } from '../types';
import { ctxBonus, ctxReasons, timeBonus } from './weather';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// 같은 카테고리끼리 붙는 쌍이 가장 적은 배치를 선택
export function pair(arr: MenuItem[]): MenuItem[] {
  let best = [...arr];
  let bestScore = 99;
  for (let t = 0; t < 80 && bestScore > 0; t++) {
    const a = shuffle(arr);
    let s = 0;
    for (let i = 0; i < a.length; i += 2) {
      if (a[i].c === a[i + 1].c) s++;
    }
    if (s < bestScore) {
      bestScore = s;
      best = a;
    }
  }
  return best;
}

export function buildPool(params: {
  excl: Set<string>;
  hist: string[];
  taste: TasteData;
  picked: Set<Mood>;
  weather: WeatherState;
  wMode: WeatherMode;
}): MenuItem[] {
  const { excl, hist, taste, picked, weather, wMode } = params;
  const recent = hist.slice(-3);

  const scored = MENU.filter((x) => !excl.has(x.n))
    .map((x) => {
      let s = x.t.filter((t) => picked.has(t)).length * 10 + Math.random() * 6;
      if (recent.includes(x.n)) s -= 7;
      s += (taste.m[x.n] || 0) * 4;
      s += (taste.c[x.c] || 0) * 1;
      s += x.t.reduce((a, g) => a + (taste.t[g] || 0), 0) * 0.5;
      s += ctxBonus(x, weather, wMode) + timeBonus(x);
      return { x, s };
    })
    .sort((a, b) => b.s - a.s);

  const top = scored.slice(0, 11).map((o) => o.x);
  const mix = shuffle(scored.slice(11).map((o) => o.x)).slice(0, 5);
  return pair(shuffle([...top, ...mix]));
}

// 슬롯머신용 후보 15개 구성 (월드컵과 동일한 기분·날씨·시간·취향·제외 규칙 반영)
export function buildSlotPool(params: {
  excl: Set<string>;
  hist: string[];
  taste: TasteData;
  picked: Set<Mood>;
  weather: WeatherState;
  wMode: WeatherMode;
}): MenuItem[] {
  const { excl, hist, taste, picked, weather, wMode } = params;
  const recent = hist.slice(-3);

  const scored = MENU.filter((x) => !excl.has(x.n))
    .map((x) => {
      let s = x.t.filter((t) => picked.has(t)).length * 10 + Math.random() * 6;
      if (recent.includes(x.n)) s -= 7;
      s += (taste.m[x.n] || 0) * 4;
      s += (taste.c[x.c] || 0) * 1;
      s += x.t.reduce((a, g) => a + (taste.t[g] || 0), 0) * 0.5;
      s += ctxBonus(x, weather, wMode) + timeBonus(x);
      return { x, s };
    })
    .sort((a, b) => b.s - a.s);

  const top = scored.slice(0, 10).map((o) => o.x);
  const mix = shuffle(scored.slice(10).map((o) => o.x)).slice(0, 5);
  return shuffle([...top, ...mix]);
}

export function getPendingRating(log: LogEntry[]): LogEntry | null {
  const x = log[log.length - 1];
  return x && x.r === undefined && Date.now() - x.d < 36 * 3600 * 1000 ? x : null;
}

export function applyRatingToTaste(taste: TasteData, menuName: string, r: -1 | 1): TasteData {
  const m = MENU.find((z) => z.n === menuName);
  if (!m) return taste;
  const next: TasteData = {
    m: { ...taste.m },
    c: { ...taste.c },
    t: { ...taste.t },
  };
  next.m[m.n] = clamp((next.m[m.n] || 0) + r, -3, 3);
  next.c[m.c] = clamp((next.c[m.c] || 0) + r, -4, 4);
  m.t.forEach((g) => {
    next.t[g] = clamp((next.t[g] || 0) + r, -4, 4);
  });
  return next;
}

export function buildWinReasons(params: {
  winner: MenuItem;
  taste: TasteData;
  picked: Set<Mood>;
  weather: WeatherState;
  wMode: WeatherMode;
}): string[] {
  const { winner, taste, picked, weather, wMode } = params;
  const hit = winner.t.filter((t) => picked.has(t));
  const reasons: string[] = [];
  if ((taste.m[winner.n] || 0) > 0) reasons.push('예전에 만족하셨던 메뉴예요');
  if (hit.length) reasons.push(`오늘 기분(${hit.join('·')})에 맞는 메뉴예요`);
  reasons.push(...ctxReasons(winner, weather, wMode));
  if (!reasons.length) {
    reasons.push(
      picked.size === 0
        ? '기분 선택 없이 골고루 뽑았어요'
        : '기분과는 다르지만 대결에서 이긴 의외의 메뉴예요'
    );
  }
  return reasons;
}
