import Phaser from 'phaser';
import { H, W, makeTex, pic } from '../game/view';
import { INK, hex, rr, shade, strokeInk } from '../game/art/draw';

function starPath(c: CanvasRenderingContext2D, cx: number, cy: number, ro: number, ri: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? ro : ri;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

export function ensureUiTextures(scene: Phaser.Scene) {
  makeTex(scene, 'ui_star_on', 40, 40, c => {
    c.save();
    c.translate(0, 1.5);
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    starPath(c, 20, 20, 16.5, 8);
    c.stroke();
    c.restore();
    const g = c.createLinearGradient(0, 4, 0, 36);
    g.addColorStop(0, '#fff27a');
    g.addColorStop(1, '#ffb400');
    c.fillStyle = g;
    starPath(c, 20, 20, 16, 7.6);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath();
    c.moveTo(14, 15);
    c.lineTo(19, 8);
    c.lineTo(21, 14);
    c.closePath();
    c.fill();
  });
  makeTex(scene, 'ui_star_off', 40, 40, c => {
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    starPath(c, 20, 21, 15.5, 7.5);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.14)';
    starPath(c, 20, 21, 15.5, 7.5);
    c.fill();
  });
  makeTex(scene, 'ui_lock', 34, 40, c => {
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.beginPath();
    c.arc(17, 14, 8, Math.PI, 0);
    c.lineTo(25, 20);
    c.moveTo(9, 14);
    c.lineTo(9, 20);
    c.stroke();
    c.strokeStyle = '#d7dbe8';
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(17, 14, 8, Math.PI, 0);
    c.lineTo(25, 20);
    c.moveTo(9, 14);
    c.lineTo(9, 20);
    c.stroke();
    const g = c.createLinearGradient(0, 18, 0, 38);
    g.addColorStop(0, '#ffd23f');
    g.addColorStop(1, '#e09a00');
    c.fillStyle = g;
    rr(c, 3, 18, 28, 20, 5);
    c.fill();
    strokeInk(c, 2.2);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(17, 27, 3, 0, Math.PI * 2);
    c.fill();
  });
  makeTex(scene, 'vig_dark', W, H, c => {
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  });
}

/** Warnstreifen (gelb/schwarz) in ein Rechteck zeichnen */
export function hazardBand(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stripe = 14) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = '#ffc800';
  c.fillRect(x, y, w, h);
  c.fillStyle = INK;
  for (let sx = x - h; sx < x + w + h; sx += stripe * 2) {
    c.beginPath();
    c.moveTo(sx, y + h);
    c.lineTo(sx + stripe, y + h);
    c.lineTo(sx + stripe + h, y);
    c.lineTo(sx + h, y);
    c.closePath();
    c.fill();
  }
  c.restore();
}

export type BackdropKind = 'red' | 'dark' | 'gold';

/**
 * Vollflächiger Hintergrund im Stil des Titelbilds: Sonnenstrahlen in Rot/Gelb,
 * Zahnräder in den Ecken und Warnstreifen als Rahmen oben und unten.
 */
export function backdrop(scene: Phaser.Scene, kind: BackdropKind = 'red'): Phaser.GameObjects.Image {
  const key = `bd_${kind}`;
  makeTex(scene, key, W, H, c => {
    const pal =
      kind === 'gold'
        ? { inner: '#fff0a0', mid: '#ffc400', outer: '#e07a00', ray: 'rgba(255,255,255,0.20)' }
        : kind === 'dark'
          ? { inner: '#e8421e', mid: '#a30f18', outer: '#42070c', ray: 'rgba(0,0,0,0.18)' }
          : { inner: '#ffe14a', mid: '#ff9a00', outer: '#c4001a', ray: 'rgba(255,255,255,0.16)' };
    const cx = W / 2;
    const cy = H * 0.56;
    const rad = Math.hypot(W, H);
    const g = c.createRadialGradient(cx, cy, 10, cx, cy, W * 0.62);
    g.addColorStop(0, pal.inner);
    g.addColorStop(0.45, pal.mid);
    g.addColorStop(1, pal.outer);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Strahlen
    c.fillStyle = pal.ray;
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = a0 + Math.PI / n;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad);
      c.lineTo(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad);
      c.closePath();
      c.fill();
    }
    // Zahnräder in den Ecken (dunkle Silhouetten)
    const gearCol = kind === 'gold' ? 'rgba(180,70,0,0.55)' : 'rgba(80,0,10,0.45)';
    for (const [gx, gy, gr, rot] of [[34, H - 30, 96, 0.1], [W - 40, 40, 70, 0.3], [W - 130, H - 10, 56, 0.2]] as [number, number, number, number][]) {
      c.beginPath();
      const t = 11;
      for (let i = 0; i < t * 2; i++) {
        const a0 = rot + (i / (t * 2)) * Math.PI * 2;
        const a1 = rot + ((i + 0.5) / (t * 2)) * Math.PI * 2;
        const r0 = i % 2 === 0 ? gr : gr * 0.82;
        c.lineTo(gx + Math.cos(a0) * r0, gy + Math.sin(a0) * r0);
        c.lineTo(gx + Math.cos(a1) * r0, gy + Math.sin(a1) * r0);
      }
      c.closePath();
      c.fillStyle = gearCol;
      c.fill();
      c.beginPath();
      c.arc(gx, gy, gr * 0.28, 0, Math.PI * 2);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fill();
    }
    // Rand abdunkeln
    const v = c.createRadialGradient(cx, cy, H * 0.45, cx, cy, W * 0.7);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(40,0,0,0.38)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
    // Warnstreifen oben und unten
    hazardBand(c, 0, 0, W, 11, 12);
    c.fillStyle = INK;
    c.fillRect(0, 11, W, 3);
    hazardBand(c, 0, H - 11, W, 11, 12);
    c.fillStyle = INK;
    c.fillRect(0, H - 14, W, 3);
  });
  const im = pic(scene, W / 2, H / 2, key);
  im.setDepth(0);
  return im;
}

/** Karte mit dickem Comic-Rand */
export function cardTexture(scene: Phaser.Scene, w: number, h: number, fill: number, border: number, glow = false): string {
  const key = `card_${w}_${h}_${fill.toString(16)}_${border.toString(16)}_${glow ? 1 : 0}`;
  makeTex(scene, key, w + 24, h + 24, c => {
    if (glow) {
      c.save();
      c.shadowColor = '#ffd23f';
      c.shadowBlur = 18;
      c.fillStyle = '#ffd23f';
      rr(c, 11, 11, w + 2, h + 2, 20);
      c.fill();
      c.restore();
    }
    // fester Schlagschatten
    c.fillStyle = 'rgba(30,5,0,0.45)';
    rr(c, 12, 17, w, h, 18);
    c.fill();
    // Außenrand (Ink)
    c.fillStyle = INK;
    rr(c, 10, 10, w + 4, h + 4, 20);
    c.fill();
    // Farbrand
    c.fillStyle = hex(border);
    rr(c, 12, 12, w, h, 18);
    c.fill();
    // Fläche
    const g = c.createLinearGradient(0, 12, 0, 12 + h);
    g.addColorStop(0, hex(shade(fill, 0.14)));
    g.addColorStop(1, hex(shade(fill, -0.18)));
    c.fillStyle = g;
    rr(c, 16, 16, w - 8, h - 8, 14);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    rr(c, 16, 16, w - 8, h - 8, 14);
    c.stroke();
    // Glanzkante oben
    c.fillStyle = 'rgba(255,255,255,0.10)';
    rr(c, 20, 20, w - 16, 14, 8);
    c.fill();
  });
  return key;
}

/** Dunkle Comic-Tafel (für Ergebnis-, Pause- und Info-Felder) */
export function glassPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  tint = 0x2a0f0c,
  alpha = 0.34
): Phaser.GameObjects.Image {
  const key = `glass_${w}_${h}_${tint.toString(16)}_${Math.round(alpha * 100)}`;
  makeTex(scene, key, w + 16, h + 16, c => {
    c.fillStyle = 'rgba(30,5,0,0.4)';
    rr(c, 8, 13, w, h, 22);
    c.fill();
    c.fillStyle = INK;
    rr(c, 6, 6, w + 4, h + 4, 24);
    c.fill();
    c.fillStyle = `rgba(${(tint >> 16) & 255},${(tint >> 8) & 255},${tint & 255},${Math.min(0.94, alpha + 0.3)})`;
    rr(c, 8, 8, w, h, 22);
    c.fill();
    const g = c.createLinearGradient(0, 8, 0, 8 + h);
    g.addColorStop(0, 'rgba(255,200,120,0.18)');
    g.addColorStop(0.5, 'rgba(255,200,120,0.03)');
    g.addColorStop(1, 'rgba(255,200,120,0.08)');
    c.fillStyle = g;
    rr(c, 8, 8, w, h, 22);
    c.fill();
    c.strokeStyle = 'rgba(255,214,90,0.55)';
    c.lineWidth = 2;
    rr(c, 11, 11, w - 6, h - 6, 19);
    c.stroke();
  });
  return pic(scene, x, y, key);
}
