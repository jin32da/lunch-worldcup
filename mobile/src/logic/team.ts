import { MENU } from '../data/menu';
import { MenuItem } from '../types';

export const enc = (i: number): string => i.toString(36).padStart(2, '0');

export const hash4 = (s: string): string => {
  let h = 0;
  for (const ch of s) {
    h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return h.toString(36).slice(-4).padStart(4, '0');
};

export function makeRoomCode(list: MenuItem[]): string {
  return 'lw' + enc(MENU.length) + list.map((m) => enc(MENU.indexOf(m))).join('');
}

export type ParseRoomResult =
  | { ok: true; code: string; list: MenuItem[] }
  | { ok: false; err: 'not_found' | 'len' };

export function parseRoom(text: string): ParseRoomResult {
  const m = (text || '').toLowerCase().match(/lw[0-9a-z]{34}/);
  if (!m) return { ok: false, err: 'not_found' };
  const p = m[0].slice(2);
  if (parseInt(p.slice(0, 2), 36) !== MENU.length) return { ok: false, err: 'len' };
  const list: MenuItem[] = [];
  for (let i = 2; i < 34; i += 2) {
    const v = parseInt(p.slice(i, i + 2), 36);
    if (!(v >= 0 && v < MENU.length)) return { ok: false, err: 'not_found' };
    list.push(MENU[v]);
  }
  return { ok: true, code: m[0], list };
}

export function makeResultCode(
  roomCode: string,
  winner: MenuItem,
  lose: Record<number, MenuItem[]>
): string {
  const runner = (lose[2] || [])[0];
  const semis = lose[4] || [];
  const ids = [winner, runner, semis[0], semis[1]].map((m) => enc(MENU.indexOf(m)));
  return 'lr' + hash4(roomCode.slice(2)) + ids.join('');
}

export interface TallyResult {
  totalFound: number;
  validCount: number;
  excludedCount: number;
  rank: number[];
  top: number[];
  score: Record<number, number>;
  wins: Record<number, number>;
}

export function tallyCodes(rawText: string, roomCode: string | null): TallyResult {
  const text = (rawText || '').toLowerCase();
  const all = text.match(/lr[0-9a-z]{12}/g) || [];
  const roomHash = roomCode ? hash4(roomCode.slice(2)) : null;
  const ok = all.filter((c) => !roomHash || c.slice(2, 6) === roomHash);

  const score: Record<number, number> = {};
  const wins: Record<number, number> = {};

  ok.forEach((c) => {
    const ids = [6, 8, 10, 12].map((i) => parseInt(c.slice(i, i + 2), 36));
    const pts = [3, 2, 1, 1];
    ids.forEach((id, k) => {
      if (!(id >= 0 && id < MENU.length)) return;
      score[id] = (score[id] || 0) + pts[k];
      if (k === 0) wins[id] = (wins[id] || 0) + 1;
    });
  });

  const rank = Object.keys(score)
    .map(Number)
    .sort((a, b) => score[b] - score[a] || (wins[b] || 0) - (wins[a] || 0));

  const top =
    rank.length > 0
      ? rank.filter(
          (i) => score[i] === score[rank[0]] && (wins[i] || 0) === (wins[rank[0]] || 0)
        )
      : [];

  return {
    totalFound: all.length,
    validCount: ok.length,
    excludedCount: all.length - ok.length,
    rank,
    top,
    score,
    wins,
  };
}
