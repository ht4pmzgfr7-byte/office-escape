import Phaser from 'phaser';
import { FONT_BOLD, makeTex, pic, txt } from '../game/view';
import { rr } from '../game/art/draw';

/** Logische Größe der Titel-Plakette (Skalierung 1) */
export const TITLE_W = 560;
export const TITLE_H = 214;

/**
 * Titel-Plakette "FLUCHT aus der HAMSTERFABRIK" im Stil des Titelbilds:
 * rotes Blech mit Nieten, Warnstreifen und Zahnrad. Wird einmal als Textur
 * gezeichnet; die Schrift setzt Phaser mit der Spiele-Schrift darüber.
 */
function ensureTitleTexture(scene: Phaser.Scene) {
  makeTex(scene, 'title_plate', TITLE_W, TITLE_H, c => {
    // Zahnrad hinten rechts
    const gx = TITLE_W - 58;
    const gy = 40;
    c.save();
    c.translate(gx, gy);
    c.fillStyle = '#1b1b24';
    c.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 === 0 ? 39 : 32;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    const gg = c.createLinearGradient(-30, -30, 30, 30);
    gg.addColorStop(0, '#c7ccd6');
    gg.addColorStop(1, '#6d7380');
    c.fillStyle = gg;
    c.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 === 0 ? 35.5 : 28.5;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.fillStyle = '#1b1b24';
    c.beginPath();
    c.arc(0, 0, 13, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Blechplatte
    const x = 14;
    const y = 50;
    const w = TITLE_W - 28;
    const h = 150;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 5;
    c.fillStyle = '#2a0d0b';
    rr(c, x - 4, y - 4, w + 8, h + 8, 20);
    c.fill();
    c.restore();
    const pg = c.createLinearGradient(0, y, 0, y + h);
    pg.addColorStop(0, '#f0452f');
    pg.addColorStop(0.55, '#c9241b');
    pg.addColorStop(1, '#8f130f');
    c.fillStyle = pg;
    rr(c, x, y, w, h, 17);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.lineWidth = 2;
    rr(c, x + 3, y + 3, w - 6, h - 6, 14);
    c.stroke();

    // Warnstreifen unten
    c.save();
    rr(c, x, y, w, h, 17);
    c.clip();
    const sy = y + h - 26;
    c.fillStyle = '#17161c';
    c.fillRect(x, sy, w, 26);
    c.fillStyle = '#ffc21a';
    for (let sx = x - 30; sx < x + w + 30; sx += 44) {
      c.beginPath();
      c.moveTo(sx, sy + 26);
      c.lineTo(sx + 22, sy + 26);
      c.lineTo(sx + 22 + 26, sy);
      c.lineTo(sx + 26, sy);
      c.closePath();
      c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x, sy - 2, w, 3);
    c.restore();

    // Nieten
    for (const [rx, ry] of [
      [x + 20, y + 22],
      [x + w - 20, y + 22],
      [x + 20, y + h - 40],
      [x + w - 20, y + h - 40]
    ]) {
      const rg = c.createRadialGradient(rx - 2, ry - 2, 1, rx, ry, 9);
      rg.addColorStop(0, '#e4e7ee');
      rg.addColorStop(1, '#4b505c');
      c.fillStyle = '#1b1b24';
      c.beginPath();
      c.arc(rx, ry, 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rg;
      c.beginPath();
      c.arc(rx, ry, 8, 0, Math.PI * 2);
      c.fill();
    }
  });
}

function fitWidth(t: Phaser.GameObjects.Text, maxW: number) {
  if (t.width > maxW) t.setScale(maxW / t.width);
}

/**
 * Erzeugt das Titel-Logo als Container um (x, y) (Mittelpunkt).
 * `scale` = 1 entspricht 560 logischen Pixeln Breite.
 */
export function createTitleLogo(scene: Phaser.Scene, x: number, y: number, scale = 1): Phaser.GameObjects.Container {
  ensureTitleTexture(scene);
  const plate = pic(scene, 0, 0, 'title_plate');
  const cx = -TITLE_W / 2;
  const cy = -TITLE_H / 2;
  const shadow = { offsetX: 0, offsetY: 4, color: '#00000088', blur: 0, fill: true };

  const flucht = txt(scene, 0, 0, 'FLUCHT', 84, '#ffd23f', {
    fontFamily: FONT_BOLD,
    stroke: '#2a0d0b',
    strokeThickness: 12,
    shadow
  }).setOrigin(0, 1);
  const aus = txt(scene, 0, 0, 'AUS DER', 28, '#fff4dc', {
    fontFamily: FONT_BOLD,
    stroke: '#2a0d0b',
    strokeThickness: 6,
    shadow
  }).setOrigin(0, 1);
  const ham = txt(scene, 0, 0, 'HAMSTERFABRIK', 66, '#fff4dc', {
    fontFamily: FONT_BOLD,
    stroke: '#2a0d0b',
    strokeThickness: 10,
    shadow
  }).setOrigin(0.5, 0.5);
  fitWidth(ham, TITLE_W - 74);

  // Zeile 1: "FLUCHT" + kleines "AUS DER" auf der Grundlinie, zusammen mittig
  const gap = 10;
  const total = flucht.width + gap + aus.width;
  const left = Math.min(cx + (TITLE_W - total) / 2 - 6, cx + 60);
  flucht.setPosition(left, cy + 112);
  aus.setPosition(left + flucht.width + gap, cy + 100);
  ham.setPosition(0, cy + 150);

  const box = scene.add.container(x, y, [plate, flucht, aus, ham]);
  box.setScale(scale);
  box.setAngle(-2.5);
  return box;
}
