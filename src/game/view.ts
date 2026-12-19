import Phaser from 'phaser';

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

export function makeTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, Math.ceil(w * K), Math.ceil(h * K));
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.scale(K, K);
  draw(ctx, w, h);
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
  im.setOrigin(ox, oy);
  return im;
}
