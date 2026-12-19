import Phaser from 'phaser';
import { H, W, makeTex, pic } from '../game/view';
import { hex, rr, shade } from '../game/art/draw';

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
    c.shadowColor = 'rgba(0,0,0,0.35)';
    c.shadowBlur = 3;
    c.shadowOffsetY = 1.5;
    const g = c.createLinearGradient(0, 4, 0, 36);
    g.addColorStop(0, '#fff09a');
    g.addColorStop(1, '#f2a900');
    c.fillStyle = g;
    starPath(c, 20, 21, 17, 8);
    c.fill();
    c.restore();
  });
  makeTex(scene, 'ui_star_off', 40, 40, c => {
    c.fillStyle = 'rgba(255,255,255,0.18)';
    starPath(c, 20, 21, 17, 8);
    c.fill();
  });
  makeTex(scene, 'ui_lock', 34, 40, c => {
    c.strokeStyle = '#c3c8d8';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(17, 14, 8, Math.PI, 0);
    c.lineTo(25, 20);
    c.moveTo(9, 14);
    c.lineTo(9, 20);
    c.stroke();
    const g = c.createLinearGradient(0, 18, 0, 38);
    g.addColorStop(0, '#aeb4c8');
    g.addColorStop(1, '#6f768f');
    c.fillStyle = g;
    rr(c, 3, 18, 28, 20, 5);
    c.fill();
    c.fillStyle = '#3b3f55';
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

/** Vollflächiger Verlaufs-Hintergrund */
export function backdrop(scene: Phaser.Scene, top: number, bottom: number): Phaser.GameObjects.Image {
  const key = `bd_${top.toString(16)}_${bottom.toString(16)}`;
  makeTex(scene, key, W, H, c => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, hex(top));
    g.addColorStop(1, hex(bottom));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // dezente diagonale Streifen
    c.fillStyle = 'rgba(255,255,255,0.03)';
    for (let x = -H; x < W; x += 70) {
      c.beginPath();
      c.moveTo(x, H);
      c.lineTo(x + 30, H);
      c.lineTo(x + 30 + H, 0);
      c.lineTo(x + H, 0);
      c.closePath();
      c.fill();
    }
  });
  const im = pic(scene, W / 2, H / 2, key);
  im.setDepth(0);
  return im;
}

/** Karte mit Rand */
export function cardTexture(scene: Phaser.Scene, w: number, h: number, fill: number, border: number, glow = false): string {
  const key = `card_${w}_${h}_${fill.toString(16)}_${border.toString(16)}_${glow ? 1 : 0}`;
  makeTex(scene, key, w + 24, h + 24, c => {
    if (glow) {
      c.save();
      c.shadowColor = hex(border);
      c.shadowBlur = 16;
      c.fillStyle = hex(border);
      rr(c, 12, 12, w, h, 20);
      c.fill();
      c.restore();
    } else {
      c.fillStyle = 'rgba(0,0,0,0.3)';
      rr(c, 12, 16, w, h, 20);
      c.fill();
    }
    c.fillStyle = hex(border);
    rr(c, 12, 12, w, h, 20);
    c.fill();
    const g = c.createLinearGradient(0, 12, 0, 12 + h);
    g.addColorStop(0, hex(shade(fill, 0.12)));
    g.addColorStop(1, hex(shade(fill, -0.15)));
    c.fillStyle = g;
    rr(c, 15, 15, w - 6, h - 6, 17);
    c.fill();
  });
  return key;
}

/** Halbtransparente "Glas"-Karte (für Ergebnis- und Info-Felder) */
export function glassPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  tint = 0x000000,
  alpha = 0.34
): Phaser.GameObjects.Image {
  const key = `glass_${w}_${h}_${tint.toString(16)}_${Math.round(alpha * 100)}`;
  makeTex(scene, key, w + 16, h + 16, c => {
    c.fillStyle = 'rgba(0,0,0,0.28)';
    rr(c, 8, 12, w, h, 22);
    c.fill();
    c.fillStyle = `rgba(${(tint >> 16) & 255},${(tint >> 8) & 255},${tint & 255},${alpha})`;
    rr(c, 8, 8, w, h, 22);
    c.fill();
    const g = c.createLinearGradient(0, 8, 0, 8 + h);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    g.addColorStop(1, 'rgba(255,255,255,0.07)');
    c.fillStyle = g;
    rr(c, 8, 8, w, h, 22);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 1.5;
    rr(c, 8.75, 8.75, w - 1.5, h - 1.5, 21);
    c.stroke();
  });
  return pic(scene, x, y, key);
}
