import Phaser from 'phaser';
import { INK } from './art/draw';

export { INK };

// Logische Spielgröße. Die Höhe ist fest, die Breite passt sich dem Seitenverhältnis
// des Geräts an (initView), damit das Spiel den ganzen Bildschirm füllt – ohne
// Ränder und ohne gestreckte Grafik.
export const H = 480;
export let W = 1040;
const W_MIN = 860; // 16:9 (iPhone SE) ≈ 853
const W_MAX = 1300; // sehr breite Geräte
/**
 * Sicherheitsränder (Notch, Dynamic Island, Home-Balken) in logischen Spielpixeln.
 * Bedienelemente und Texte halten sich daran, die Hintergrundgrafik reicht bis zum Rand.
 */
export const SAFE = { l: 0, r: 0, t: 0, b: 0 };

/** Muss einmal im Querformat aufgerufen werden, bevor das Phaser-Spiel erstellt wird. */
export function initView() {
  const iw = Math.max(window.innerWidth, window.innerHeight);
  const ih = Math.max(1, Math.min(window.innerWidth, window.innerHeight));
  W = Math.round(Math.min(W_MAX, Math.max(W_MIN, (H * iw) / ih)));

  // Safe-Area-Insets (CSS env()) per Messfühler auslesen
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const px = (v: string) => parseFloat(v) || 0;
  const f = W / iw; // logische Pixel pro CSS-Pixel
  SAFE.t = Math.round(px(cs.paddingTop) * f);
  SAFE.r = Math.round(px(cs.paddingRight) * f);
  SAFE.b = Math.round(px(cs.paddingBottom) * f);
  SAFE.l = Math.round(px(cs.paddingLeft) * f);
  probe.remove();
}

/** Linker/rechter Abstand für Bedienelemente: mind. `min`, sonst hinter dem Notch */
export const marginL = (min = 18) => Math.max(min, SAFE.l + 12);
export const marginR = (min = 18) => Math.max(min, SAFE.r + 12);
// Render-Auflösungsfaktor: Das Canvas ist K-mal größer, die Kamera zoomt um K.
// So bleiben Grafiken und Texte auf dem iPhone-Retina-Display scharf.
export const K = 2;
export const GROUND_Y = 398;

// Fredoka (Fließtext, Buttons) und Lilita One (Titel, Zahlen) – siehe main.ts
export const FONT = "Fredoka, 'Trebuchet MS', Verdana, Arial, sans-serif";
export const FONT_BOLD = "'Lilita One', 'Arial Black', Impact, sans-serif";

export function setupCamera(scene: Phaser.Scene) {
  const cam = scene.cameras.main;
  cam.setZoom(K);
  cam.centerOn(W / 2, H / 2);
  cam.setBackgroundColor('#12122a');
}

export function txt(
  scene: Phaser.Scene,
  x: number,
  y: number,
  s: string,
  size: number,
  color = '#ffffff',
  extra: Phaser.Types.GameObjects.Text.TextStyle = {}
): Phaser.GameObjects.Text {
  // Lilita One gibt es nur in einem Schnitt: kein künstliches Fett erzwingen
  const family = extra.fontFamily ?? FONT;
  return scene.add.text(x, y, s, {
    fontFamily: family,
    fontSize: `${size}px`,
    fontStyle: family === FONT_BOLD ? 'normal' : 'bold',
    color,
    resolution: K,
    ...extra
  });
}


export interface TexOpts {
  /** Umrissbreite in logischen Pixeln (0 = kein Umriss) */
  outline?: number;
  /** Umrissfarbe */
  ink?: string;
}

/**
 * Welche Texturen einen Comic-Umriss bekommen (Breite in logischen Pixeln).
 * Zentral geregelt, damit der Look an einer Stelle abgestimmt werden kann.
 */
const OUTLINE_RULES: Array<[RegExp, number]> = [
  [/^p_(partition|chairback|desk|wheel_ring|wheel_stand|plant|cooler|shelf|cabinet|fridge|coffeebar|lamp|door|door_open)$/, 1.8],
  [/^ob_(?!shadow|papers_sheet)/, 1.8],
  [/_(head|head2|torso|arm|leg)$/, 1.3],
  [/^it_(coin|boost)$/, 1.5]
];

function outlineFor(key: string): number {
  for (const [re, w] of OUTLINE_RULES) if (re.test(key)) return w;
  return 0;
}

/** Zusätzlicher Rand (logische Pixel) um Texturen mit Umriss – pic() gleicht ihn beim Platzieren aus */
const PAD = new Map<string, number>();

/**
 * Zeichnet einen dunklen Comic-Umriss um die sichtbare Form (Alpha > 35 %).
 * Arbeitet direkt auf den Pixeln: Der Umriss ist sauber und gleichmäßig breit,
 * weiche Schatten oder Glimmer werden nicht mit umrandet.
 */
function addOutline(cnv: HTMLCanvasElement, r: number, ink: string) {
  const w = cnv.width;
  const h = cnv.height;
  const ctx = cnv.getContext('2d')!;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const n = w * h;
  const m = new Uint8Array(n);
  // Kräftigere Farben und etwas mehr Kontrast (Comic-Look)
  const SAT = 1.22;
  const CON = 1.07;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const a = d[p + 3];
    m[i] = a > 90 ? 1 : 0;
    if (a === 0) continue;
    const l = 0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2];
    for (let k = 0; k < 3; k++) {
      const v = l + (d[p + k] - l) * SAT;
      d[p + k] = Math.max(0, Math.min(255, (v - 128) * CON + 128));
    }
  }

  // Kandidaten: Pixel im Abstand <= R (Rechteck-Dilatation, getrennt in x und y)
  const R = Math.ceil(r + 0.5);
  const tmp = new Uint8Array(n);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let last = -1e9;
    for (let x = 0; x < w; x++) {
      if (m[row + x]) last = x;
      if (x - last <= R) tmp[row + x] = 1;
    }
    last = 1e9;
    for (let x = w - 1; x >= 0; x--) {
      if (m[row + x]) last = x;
      if (last - x <= R) tmp[row + x] = 1;
    }
  }
  const cand = new Uint8Array(n);
  for (let x = 0; x < w; x++) {
    let last = -1e9;
    for (let y = 0; y < h; y++) {
      if (tmp[y * w + x]) last = y;
      if (y - last <= R) cand[y * w + x] = 1;
    }
    last = 1e9;
    for (let y = h - 1; y >= 0; y--) {
      if (tmp[y * w + x]) last = y;
      if (last - y <= R) cand[y * w + x] = 1;
    }
  }

  // Kreis-Offsets nach Abstand sortiert
  const offs: Array<[number, number, number]> = [];
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist <= r + 0.5) offs.push([dx, dy, dist]);
    }
  }
  offs.sort((a, b) => a[2] - b[2]);

  const col = parseInt(ink.slice(1), 16);
  const ir = (col >> 16) & 255;
  const ig = (col >> 8) & 255;
  const ib = col & 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (m[i] || !cand[i]) continue;
      let best = 1e9;
      for (let k = 0; k < offs.length; k++) {
        const o = offs[k];
        const xx = x + o[0];
        const yy = y + o[1];
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (m[yy * w + xx]) {
          best = o[2];
          break;
        }
      }
      if (best > r + 0.5) continue;
      const oa = Math.min(1, r + 0.5 - best); // weicher Rand
      const p = i * 4;
      const ca = d[p + 3] / 255;
      const ra = ca + oa * (1 - ca);
      if (ra <= 0) continue;
      d[p] = (d[p] * ca + ir * oa * (1 - ca)) / ra;
      d[p + 1] = (d[p + 1] * ca + ig * oa * (1 - ca)) / ra;
      d[p + 2] = (d[p + 2] * ca + ib * oa * (1 - ca)) / ra;
      d[p + 3] = ra * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts?: TexOpts
) {
  if (scene.textures.exists(key)) return;
  const ol = opts?.outline ?? outlineFor(key);
  const pad = ol > 0 ? Math.ceil(ol) + 1 : 0;
  const tex = scene.textures.createCanvas(key, Math.ceil((w + pad * 2) * K), Math.ceil((h + pad * 2) * K));
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.scale(K, K);
  ctx.translate(pad, pad);
  draw(ctx, w, h);
  if (ol > 0) {
    PAD.set(key, pad);
    addOutline(tex.getCanvas(), ol * K, opts?.ink ?? INK);
  }
  tex.refresh();
}

export function pic(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  ox = 0.5,
  oy = 0.5
): Phaser.GameObjects.Image {
  const im = scene.add.image(x, y, key);
  im.setScale(1 / K);
  const pad = PAD.get(key);
  if (pad) {
    // Umriss-Rand: Ursprung so verschieben, dass die Form selbst an der alten Stelle bleibt
    const tw = im.width / K;
    const th = im.height / K;
    im.setOrigin((pad + ox * (tw - 2 * pad)) / tw, (pad + oy * (th - 2 * pad)) / th);
  } else {
    im.setOrigin(ox, oy);
  }
  return im;
}
