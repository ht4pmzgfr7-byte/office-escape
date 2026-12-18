import Phaser from 'phaser';

// Logische Spielgröße (Querformat, ähnlich iPhone-Seitenverhältnis).
export const W = 1040;
export const H = 480;
// Render-Auflösungsfaktor: Das Canvas ist K-mal größer, die Kamera zoomt um K.
// So bleiben Grafiken und Texte auf dem iPhone-Retina-Display scharf.
export const K = 2;
export const GROUND_Y = 398;

export const FONT = 'Trebuchet MS, Verdana, Arial, sans-serif';
export const FONT_BOLD = 'Arial Black, Impact, Arial, sans-serif';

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
  return scene.add.text(x, y, s, {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: 'bold',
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
