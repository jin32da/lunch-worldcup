import { Image } from 'react-native';
import { MENU_IMAGES } from '../data/menuImages';
import { MenuItem } from '../types';

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function resolveWebAssetUri(menuName: string): string | null {
  const src = MENU_IMAGES[menuName];
  if (!src) return null;
  if (typeof src === 'string') return src;
  if (typeof src === 'object' && 'uri' in src && typeof src.uri === 'string') return src.uri;
  if (typeof Image.resolveAssetSource === 'function') {
    const resolved = Image.resolveAssetSource(src);
    if (resolved?.uri) return resolved.uri;
  }
  return null;
}

function loadHtmlImage(uri: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = uri;
  });
}

function drawCanvas(
  cv: HTMLCanvasElement,
  menu: MenuItem,
  title: string,
  reasons: string[],
  im: HTMLImageElement | null
) {
  const W = 1080;
  const H = 1350;
  // 앱 화면과 같은 폰트를 써요. (index.html에서 불러온 Google Fonts)
  const TITLE = "'Jua', 'Gowun Dodum', sans-serif";
  const BODY = "'Gowun Dodum', 'Jua', sans-serif";
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return;

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f2f4f6');
  bg.addColorStop(1, '#e5e8eb');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#4e5968';
  g.font = '44px ' + TITLE;
  g.fillText('🍽️ 한끼결정', W / 2, 120);

  g.fillStyle = '#191f28';
  g.font = '72px ' + TITLE;
  g.fillText(title, W / 2, 230);

  const S = 520;
  const x = (W - S) / 2;
  const y = 290;
  g.fillStyle = '#fff';
  roundRect(g, x - 20, y - 20, S + 40, S + 40, 60);
  g.fill();

  if (im) {
    g.save();
    roundRect(g, x, y, S, S, 44);
    g.clip();
    g.drawImage(im, x, y, S, S);
    g.restore();
  } else {
    g.font = '300px serif';
    g.fillStyle = '#191f28';
    g.textBaseline = 'middle';
    g.fillText(menu.e, W / 2, y + S / 2 + 10);
    g.textBaseline = 'alphabetic';
  }

  g.fillStyle = '#191f28';
  g.font = '110px ' + TITLE;
  g.fillText(menu.n, W / 2, y + S + 170);

  g.fillStyle = '#4e5968';
  g.font = '44px ' + BODY;
  g.fillText(`${menu.c} · ${menu.t.join(' · ')}`, W / 2, y + S + 240);

  let yy = y + S + 310;
  g.font = '36px ' + BODY;
  reasons.slice(0, 2).forEach((r) => {
    const w = Math.min(960, g.measureText(r).width + 80);
    g.fillStyle = '#fff';
    roundRect(g, (W - w) / 2, yy - 50, w, 76, 38);
    g.fill();
    g.fillStyle = '#4e5968';
    g.fillText(r, W / 2, yy);
    yy += 96;
  });

  const d = new Date();
  g.fillStyle = '#8b95a1';
  g.font = '34px ' + BODY;
  g.fillText(`${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, W / 2, H - 60);
}

/**
 * 캔버스는 폰트가 로드된 뒤에 그려야 글꼴이 적용돼요.
 * (index.html에서 불러온 Jua·Gowun Dodum을 실제로 받아올 때까지 기다려요)
 */
async function waitForCardFonts(): Promise<void> {
  if (typeof document === 'undefined') return;
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts) return;
  try {
    await Promise.all([
      fonts.load("110px 'Jua'", '한끼결정'),
      fonts.load("44px 'Gowun Dodum'", '한끼결정'),
    ]);
    await fonts.ready;
  } catch {
    // 폰트를 못 받아오면 기본 고딕으로 그려요.
  }
}

function canvasToBlob(cv: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => {
    try {
      cv.toBlob((b) => res(b), 'image/png');
    } catch {
      res(null);
    }
  });
}

export async function renderWebCardBlob(
  menu: MenuItem,
  title: string,
  reasons: string[]
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  await waitForCardFonts();
  const cv = document.createElement('canvas');
  const uri = resolveWebAssetUri(menu.n);
  const im = uri ? await loadHtmlImage(uri) : null;

  drawCanvas(cv, menu, title, reasons, im);
  let blob = await canvasToBlob(cv);
  if (!blob && im) {
    drawCanvas(cv, menu, title, reasons, null);
    blob = await canvasToBlob(cv);
  }
  return blob;
}

/**
 * 카드 이미지를 data URL로 만들어요.
 * 파일 다운로드가 막히는 인앱 WebView(앱인토스 등)에서 이미지를 화면에 띄워
 * 길게 눌러 저장할 수 있게 할 때 사용해요.
 */
export async function renderWebCardDataUrl(
  menu: MenuItem,
  title: string,
  reasons: string[]
): Promise<string | null> {
  const blob = await renderWebCardBlob(menu, title, reasons);
  if (!blob || typeof FileReader === 'undefined') return null;
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    } catch {
      resolve(null);
    }
  });
}
