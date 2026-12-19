import Phaser from 'phaser';
import { makeTex } from '../view';
import { INK, block, capsule, hex, rr, shade, sphere, strokeInk } from './draw';

type Ctx = CanvasRenderingContext2D;

export interface Theme {
  wallTop: number;
  wallBot: number;
  trim: number;
  ceil: number;
  floorA: number;
  floorB: number;
  accent: number;
  skyTop: number;
  skyBot: number;
}

// Farbwelten im Stil des Titelbilds: kräftig, warm, mit dunklen Umrissen.
// Wand = Spielhintergrund (leicht zurückgenommen), Möbel und Figuren leuchten davor.
export const THEMES: Record<string, Theme> = {
  office_basic: { wallTop: 0xffeaa8, wallBot: 0xffc44a, trim: 0xc4001a, ceil: 0x5a2420, floorA: 0x93604c, floorB: 0x5f3a2e, accent: 0xe8281e, skyTop: 0xff8f3a, skyBot: 0xffe27a },
  office_furniture: { wallTop: 0xffdcb0, wallBot: 0xffa05a, trim: 0x1f8c8c, ceil: 0x3a2a2a, floorA: 0x84523f, floorB: 0x522f25, accent: 0x1fb5b0, skyTop: 0x5fc6ff, skyBot: 0xfff0c0 },
  breakroom: { wallTop: 0xffd2c8, wallBot: 0xff8a7a, trim: 0xe07a00, ceil: 0x6a3a1c, floorA: 0xe8cf9a, floorB: 0xc4a066, accent: 0xff8a1f, skyTop: 0xffb060, skyBot: 0xfff0c0 },
  meeting_room: { wallTop: 0xdcd4ff, wallBot: 0x9a88f0, trim: 0x5b2fb0, ceil: 0x2a1f50, floorA: 0x3d3978, floorB: 0x25224f, accent: 0xb48cff, skyTop: 0xb08cff, skyBot: 0xffd0f0 },
  openspace: { wallTop: 0xc8fff2, wallBot: 0x4fdcc4, trim: 0x1565c0, ceil: 0x163a5a, floorA: 0x42688f, floorB: 0x29445f, accent: 0x1fc3b0, skyTop: 0x4ab4ff, skyBot: 0xd0f0ff },
  chaos: { wallTop: 0xffb08a, wallBot: 0xe84b2a, trim: 0x7a0f1a, ceil: 0x3a0a10, floorA: 0x62283a, floorB: 0x3b1624, accent: 0xffd400, skyTop: 0xff6a3a, skyBot: 0xffd070 }
};

export const FLOOR_Y = 346;
export const TILE_W = 520;
export const FLOOR_TILE_W = 260;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const FONT_C = "'Lilita One', 'Arial Black', Impact, sans-serif";

// ---------------------------------------------------------------- Comic-Bausteine

/** Gefülltes Rechteck mit dunklem Umriss */
function inkRect(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, lw = 2.5) {
  rr(c, x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  strokeInk(c, lw);
}

/** Gelb-schwarzer Warnstreifen */
function hazard(c: Ctx, x: number, y: number, w: number, h: number, stripe = 13) {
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
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.strokeRect(x, y, w, h);
}

/** Zahnrad (Mittelpunkt, Radius, Zähne) */
function gear(c: Ctx, cx: number, cy: number, r: number, teeth: number, fill: string, rot = 0, lw = 2.5) {
  c.beginPath();
  const n = teeth * 2;
  for (let i = 0; i < n; i++) {
    const a0 = rot + (i / n) * Math.PI * 2;
    const a1 = rot + ((i + 0.5) / n) * Math.PI * 2;
    const rr0 = i % 2 === 0 ? r : r * 0.8;
    c.lineTo(cx + Math.cos(a0) * rr0, cy + Math.sin(a0) * rr0);
    c.lineTo(cx + Math.cos(a1) * rr0, cy + Math.sin(a1) * rr0);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  strokeInk(c, lw);
  c.beginPath();
  c.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
  c.fillStyle = 'rgba(42,15,12,0.55)';
  c.fill();
  strokeInk(c, lw * 0.8);
}

/** Comic-Wolke mit gemeinsamem Umriss */
function cloud(c: Ctx, cx: number, cy: number, s: number) {
  const bubbles: [number, number, number][] = [[-22, 4, 13], [-6, -4, 17], [14, 0, 15], [28, 6, 10], [0, 8, 14]];
  c.fillStyle = INK;
  for (const [dx, dy, r] of bubbles) {
    c.beginPath();
    c.arc(cx + dx * s, cy + dy * s, r * s + 2.4, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  for (const [dx, dy, r] of bubbles) {
    c.beginPath();
    c.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = 'rgba(255,170,90,0.35)';
  c.beginPath();
  c.ellipse(cx, cy + 14 * s, 30 * s, 5 * s, 0, 0, Math.PI * 2);
  c.fill();
}

// ---------------------------------------------------------------- Wand / Boden (themenabhängig)

function wallBase(c: Ctx, w: number, h: number, t: Theme, gearAt?: [number, number, number]) {
  const g = c.createLinearGradient(0, 0, 0, 262);
  g.addColorStop(0, hex(t.wallTop));
  g.addColorStop(1, hex(t.wallBot));
  c.fillStyle = g;
  c.fillRect(0, 0, w, 262);
  // dezente senkrechte Wandplatten
  c.fillStyle = 'rgba(120,40,0,0.06)';
  for (let x = 130; x < w; x += 130) c.fillRect(x, 33, 3, 229);
  c.fillStyle = 'rgba(255,255,255,0.18)';
  for (let x = 133; x < w; x += 130) c.fillRect(x, 33, 2, 229);
  if (gearAt) gear(c, gearAt[0], gearAt[1], gearAt[2], 10, hex(shade(t.wallBot, -0.12)), 0.2, 2.5);

  // Decke
  c.fillStyle = hex(t.ceil);
  c.fillRect(0, 0, w, 31);
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.fillRect(0, 0, w, 4);
  c.fillStyle = INK;
  c.fillRect(0, 29, w, 4);
  // Deckenlampen mit Lichtkegel
  for (const lx of [90, 350]) {
    const lg = c.createLinearGradient(0, 33, 0, 230);
    lg.addColorStop(0, 'rgba(255,255,220,0.26)');
    lg.addColorStop(1, 'rgba(255,255,220,0)');
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(lx + 10, 33);
    c.lineTo(lx + 80, 33);
    c.lineTo(lx + 150, 230);
    c.lineTo(lx - 60, 230);
    c.closePath();
    c.fill();
    inkRect(c, lx, 8, 90, 10, 5, '#fff6c8', 2);
  }
  // Wandvertäfelung unten (kräftige Farbe) mit Kante
  const wg = c.createLinearGradient(0, 262, 0, h);
  wg.addColorStop(0, hex(shade(t.trim, 0.12)));
  wg.addColorStop(1, hex(shade(t.trim, -0.25)));
  c.fillStyle = wg;
  c.fillRect(0, 262, w, h - 262);
  c.fillStyle = INK;
  c.fillRect(0, 259, w, 4);
  c.fillStyle = 'rgba(255,255,255,0.28)';
  c.fillRect(0, 263, w, 3);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 24; x < w; x += 65) c.fillRect(x, 270, 3, h - 270 - 18);
  // Warnstreifen als Fußleiste
  hazard(c, -4, h - 16, w + 8, 16, 11);
}

function drawWindow(c: Ctx, t: Theme, seed: number) {
  const x = 96;
  const y = 58;
  const w = 330;
  const h = 176;
  // Rahmen
  inkRect(c, x - 9, y - 9, w + 18, h + 18, 6, hex(shade(t.trim, 0.1)), 3.5);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  // Himmel mit Sonnenstrahlen
  const sg = c.createLinearGradient(0, y, 0, y + h);
  sg.addColorStop(0, hex(t.skyTop));
  sg.addColorStop(1, hex(t.skyBot));
  c.fillStyle = sg;
  c.fillRect(x, y, w, h);
  const sx = x + 246;
  const sy = y + 62;
  c.fillStyle = 'rgba(255,255,220,0.22)';
  for (let i = 0; i < 14; i++) {
    const a0 = (i / 14) * Math.PI * 2;
    const a1 = a0 + Math.PI / 14;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + Math.cos(a0) * 400, sy + Math.sin(a0) * 400);
    c.lineTo(sx + Math.cos(a1) * 400, sy + Math.sin(a1) * 400);
    c.closePath();
    c.fill();
  }
  // Sonne
  c.fillStyle = INK;
  c.beginPath();
  c.arc(sx, sy, 30, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffe14a';
  c.beginPath();
  c.arc(sx, sy, 27, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff6a8';
  c.beginPath();
  c.arc(sx - 6, sy - 7, 13, 0, Math.PI * 2);
  c.fill();
  // Wolken
  cloud(c, x + 80, y + 46, 1);
  cloud(c, x + 190, y + 26, 0.7);
  // Skyline (zwei Ebenen, dunkle Silhouetten mit Umriss)
  const rnd = seeded(seed);
  const far = shade(t.skyTop, -0.42);
  const near = shade(t.skyTop, -0.62);
  for (const [col, hmin, hmax] of [[far, 46, 96], [near, 28, 80]] as [number, number, number][]) {
    let bx = x - 6;
    while (bx < x + w) {
      const bw = 24 + rnd() * 34;
      const bh = hmin + rnd() * (hmax - hmin);
      const top = y + h - bh;
      c.fillStyle = hex(col);
      c.fillRect(bx, top, bw, bh + 4);
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.strokeRect(bx, top, bw, bh + 4);
      if (col === near) {
        c.fillStyle = '#ffd84a';
        for (let i = 0; i < 4; i++) {
          if (rnd() > 0.45) c.fillRect(bx + 5 + (i % 2) * 11, top + 7 + Math.floor(i / 2) * 12, 5, 6);
        }
      }
      bx += bw + 2;
    }
  }
  // Glasglanz
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.beginPath();
  c.moveTo(x + 30, y);
  c.lineTo(x + 100, y);
  c.lineTo(x + 40, y + h);
  c.lineTo(x - 30, y + h);
  c.closePath();
  c.fill();
  c.restore();
  // Fensterkreuz
  c.fillStyle = hex(shade(t.trim, 0.1));
  c.fillRect(x + w / 2 - 4, y, 8, h);
  c.fillRect(x, y + h * 0.55, w, 7);
  c.strokeStyle = INK;
  c.lineWidth = 2.2;
  c.strokeRect(x + w / 2 - 4, y, 8, h);
  c.strokeRect(x, y + h * 0.55, w, 7);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.strokeRect(x, y, w, h);
  // Fensterbank
  inkRect(c, x - 16, y + h + 8, w + 32, 11, 4, hex(shade(t.trim, 0.25)), 2.5);
}

function drawHamsterPoster(c: Ctx, x: number, y: number) {
  inkRect(c, x, y, 78, 104, 4, '#c4001a', 3);
  c.fillStyle = '#fff2c0';
  c.fillRect(x + 5, y + 5, 68, 94);
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.strokeRect(x + 5, y + 5, 68, 94);
  c.fillStyle = '#c4001a';
  c.font = `7.5px ${FONT_C}`;
  c.textAlign = 'center';
  c.fillText('MITARBEITER', x + 39, y + 16);
  c.fillText('DES MONATS', x + 39, y + 25);
  // Hamster-Gesicht
  sphere(c, x + 39, y + 56, 20, 18, 0xe0a04a);
  sphere(c, x + 24, y + 40, 6, 6, 0xe0a04a);
  sphere(c, x + 54, y + 40, 6, 6, 0xe0a04a);
  sphere(c, x + 39, y + 64, 11, 8, 0xfbe6c0);
  sphere(c, x + 32, y + 52, 2.6, 2.6, 0x1a141c);
  sphere(c, x + 46, y + 52, 2.6, 2.6, 0x1a141c);
  sphere(c, x + 39, y + 60, 2.4, 1.9, 0xf08a98);
  c.fillStyle = '#fff';
  rr(c, x + 36, y + 63, 3, 5, 1);
  c.fill();
  rr(c, x + 39.5, y + 63, 3, 5, 1);
  c.fill();
  // Stern
  c.fillStyle = '#ffc61a';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? 7.5 : 3.2;
    const px = x + 39 + Math.cos(a) * r;
    const py = y + 88 + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
  strokeInk(c, 1.4);
}

function drawClock(c: Ctx, cx: number, cy: number) {
  c.fillStyle = INK;
  c.beginPath();
  c.arc(cx, cy, 34, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e8281e';
  c.beginPath();
  c.arc(cx, cy, 31, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff8e0';
  c.beginPath();
  c.arc(cx, cy, 25, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    c.lineWidth = i % 3 === 0 ? 2.6 : 1.6;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (i % 3 === 0 ? 18 : 20.5), cy + Math.sin(a) * (i % 3 === 0 ? 18 : 20.5));
    c.lineTo(cx + Math.cos(a) * 23.5, cy + Math.sin(a) * 23.5);
    c.stroke();
  }
  // 16:58 – Feierabend naht
  c.lineCap = 'round';
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(Math.PI * 0.5 + 0.1) * 12, cy + Math.sin(Math.PI * 0.5 + 0.1) * 12);
  c.stroke();
  c.lineWidth = 2.4;
  c.strokeStyle = '#c4001a';
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(-Math.PI * 0.5 + 0.6) * 19, cy + Math.sin(-Math.PI * 0.5 + 0.6) * 19);
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(cx, cy, 2.6, 0, Math.PI * 2);
  c.fill();
}

function drawBoardWall(c: Ctx, x: number, y: number, t: Theme) {
  inkRect(c, x - 5, y - 5, 180, 100, 4, '#c4001a', 3);
  c.fillStyle = '#fffdf2';
  c.fillRect(x, y, 170, 90);
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.strokeRect(x, y, 170, 90);
  c.font = `13px ${FONT_C}`;
  c.fillStyle = '#c4001a';
  c.textAlign = 'left';
  c.fillText('UStVA bis 10.!', x + 8, y + 19);
  c.strokeStyle = '#e8281e';
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x + 10, y + 76);
  c.lineTo(x + 42, y + 52);
  c.lineTo(x + 70, y + 62);
  c.lineTo(x + 104, y + 34);
  c.lineTo(x + 150, y + 28);
  c.stroke();
  c.fillStyle = INK;
  c.font = `11px ${FONT_C}`;
  c.fillText('19 % ?!', x + 112, y + 72);
  // Ablage
  inkRect(c, x - 5, y + 95, 180, 7, 2, hex(shade(t.trim, 0.1)), 2);
}

function drawExitSign(c: Ctx, x: number, y: number) {
  inkRect(c, x, y, 112, 32, 6, '#17a34a', 3);
  c.fillStyle = 'rgba(255,255,255,0.25)';
  rr(c, x + 4, y + 4, 104, 9, 4);
  c.fill();
  c.fillStyle = '#f4fff0';
  c.font = `16px ${FONT_C}`;
  c.textAlign = 'left';
  c.fillText('AUSGANG', x + 8, y + 23);
  c.beginPath();
  c.moveTo(x + 93, y + 8);
  c.lineTo(x + 104, y + 16);
  c.lineTo(x + 93, y + 24);
  c.closePath();
  c.fill();
}

export function ensureThemeTextures(scene: Phaser.Scene, themeKey: string) {
  const t = THEMES[themeKey] ?? THEMES.office_basic;
  const p = `th_${themeKey}_`;
  const w = TILE_W + 2;

  makeTex(scene, `${p}wallA`, w, FLOOR_Y, (c, cw, ch) => {
    wallBase(c, cw, ch, t, [470, 190, 34]);
    drawWindow(c, t, 11);
  });
  makeTex(scene, `${p}wallB`, w, FLOOR_Y, (c, cw, ch) => {
    wallBase(c, cw, ch, t);
    drawHamsterPoster(c, 36, 78);
    drawClock(c, 190, 100);
    drawBoardWall(c, 262, 90, t);
    drawExitSign(c, 380, 46);
  });
  makeTex(scene, `${p}wallC`, w, FLOOR_Y, (c, cw, ch) => {
    wallBase(c, cw, ch, t, [40, 200, 30]);
    drawWindow(c, t, 29);
  });

  makeTex(scene, `${p}floor`, FLOOR_TILE_W + 2, 134, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, hex(t.floorB));
    g.addColorStop(1, hex(t.floorA));
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    // Karo-Fliesen (abwechselnd heller)
    for (let row = 0; row < 4; row++) {
      const y0 = [0, 26, 58, 100][row];
      const y1 = [26, 58, 100, ch][row];
      for (let x = 0; x < cw; x += 65) {
        if ((Math.floor(x / 65) + row) % 2 === 0) {
          c.fillStyle = 'rgba(255,255,255,0.07)';
          c.fillRect(x, y0, 65, y1 - y0);
        }
      }
    }
    // Fugen
    c.fillStyle = 'rgba(30,8,6,0.38)';
    for (let x = 0; x < cw; x += 65) c.fillRect(x, 0, 2, ch);
    for (const y of [26, 58, 100]) c.fillRect(0, y, cw, 2);
    // Laufspur: gelbe Strichlinie (gibt Geschwindigkeitsgefühl)
    c.fillStyle = '#ffc800';
    for (let x = 6; x < cw - 20; x += 52) {
      c.beginPath();
      c.moveTo(x + 6, 74);
      c.lineTo(x + 38, 74);
      c.lineTo(x + 34, 80);
      c.lineTo(x + 2, 80);
      c.closePath();
      c.fill();
    }
    // Schatten der Wand + dunkle Kante
    const sh = c.createLinearGradient(0, 0, 0, 30);
    sh.addColorStop(0, 'rgba(20,4,2,0.5)');
    sh.addColorStop(1, 'rgba(20,4,2,0)');
    c.fillStyle = sh;
    c.fillRect(0, 0, cw, 30);
    c.fillStyle = INK;
    c.fillRect(0, 0, cw, 3);
  });
}

// ---------------------------------------------------------------- Props (themenunabhängig)

function leaf(c: Ctx, x: number, y: number, len: number, ang: number, color: number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  const g = c.createLinearGradient(0, 0, 0, -len);
  g.addColorStop(0, hex(shade(color, -0.35)));
  g.addColorStop(1, hex(shade(color, 0.2)));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.38, -len * 0.4, 0, -len);
  c.quadraticCurveTo(-len * 0.38, -len * 0.4, 0, 0);
  c.fill();
  c.restore();
}

export function ensurePropTextures(scene: Phaser.Scene) {
  makeTex(scene, 'p_glow', 64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });

  makeTex(scene, 'ob_papers_sheet', 18, 24, c => {
    c.fillStyle = '#ffffff';
    rr(c, 1, 1, 16, 22, 1.5);
    c.fill();
    c.fillStyle = '#b8c0cc';
    for (let i = 0; i < 4; i++) c.fillRect(4, 5 + i * 4, 10 - (i % 2) * 3, 1);
  });

  makeTex(scene, 'p_partition', 176, 124, c => {
    block(c, 2, 6, 172, 118, 0x4a90e2, 4);
    c.fillStyle = 'rgba(0,20,80,0.10)';
    for (let x = 10; x < 170; x += 8) c.fillRect(x, 10, 1, 110);
    block(c, 0, 0, 176, 9, 0x1f5fb0, 4);
    // Notizzettel
    const notes: [number, number, number][] = [[14, 24, 0xffe27a], [34, 30, 0xff9db1], [128, 20, 0x9be3a6], [148, 34, 0xffe27a]];
    for (const [x, y, col] of notes) {
      c.fillStyle = hex(col);
      c.fillRect(x, y, 14, 14);
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(x + 2, y + 5, 9, 1);
      c.fillRect(x + 2, y + 8, 6, 1);
    }
  });

  makeTex(scene, 'p_chairback', 36, 52, c => {
    block(c, 2, 2, 32, 36, 0xd8281e, 12);
    c.fillStyle = 'rgba(255,255,255,0.1)';
    rr(c, 6, 6, 6, 26, 3);
    c.fill();
    capsule(c, 15, 36, 6, 16, 0x2a2f3c, 2);
  });

  makeTex(scene, 'p_desk', 150, 132, c => {
    // Monitor (Rückseite)
    capsule(c, 108, 62, 7, 10, 0x20232d, 2);
    block(c, 98, 68, 28, 3, 0x20232d, 1.5);
    block(c, 86, 22, 52, 42, 0x2f3340, 5);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    rr(c, 90, 26, 10, 34, 3);
    c.fill();
    sphere(c, 112, 44, 4.5, 4.5, 0xb9c0cf);
    // Schreibtisch
    block(c, 0, 70, 150, 9, 0xf0a640, 3);
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fillRect(2, 71, 146, 1.6);
    block(c, 4, 79, 142, 53, 0xb8681f, 2);
    // Schubladenblock rechts
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.fillRect(100, 81, 44, 49);
    for (const y of [84, 100, 116]) {
      block(c, 102, y, 40, 13, 0xd08a30, 2);
      c.fillStyle = '#e9d9b4';
      rr(c, 114, y + 5, 16, 3, 1.5);
      c.fill();
    }
    // Deko: Papier, Tasse, Tastatur
    c.fillStyle = '#ffffff';
    rr(c, 8, 62, 24, 8, 1.5);
    c.fill();
    c.fillStyle = '#e4e7ee';
    rr(c, 10, 58, 22, 6, 1.5);
    c.fill();
    block(c, 44, 66, 34, 4, 0xdfe3ea, 1.5);
    block(c, 84, 58, 9, 12, 0xffffff, 3);
    c.fillStyle = '#c0392b';
    c.fillRect(85, 59, 7, 3);
  });

  makeTex(scene, 'p_wheel_ring', 128, 128, c => {
    c.fillStyle = 'rgba(200,230,255,0.10)';
    c.beginPath();
    c.arc(64, 64, 56, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffd23f';
    c.lineWidth = 3.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(64, 64);
      c.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
      c.stroke();
    }
    const g = c.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, '#fff3a0');
    g.addColorStop(1, '#e8a000');
    c.strokeStyle = g;
    c.lineWidth = 7;
    c.beginPath();
    c.arc(64, 64, 57, 0, Math.PI * 2);
    c.stroke();
    // Markierung, damit die Drehung sichtbar ist
    c.fillStyle = '#ff5d5d';
    rr(c, 60, 4, 8, 12, 2);
    c.fill();
    sphere(c, 64, 64, 8, 8, 0xe8281e);
  });

  makeTex(scene, 'p_wheel_stand', 120, 74, c => {
    c.strokeStyle = '#c4001a';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(60, 2);
    c.lineTo(10, 68);
    c.moveTo(60, 2);
    c.lineTo(110, 68);
    c.stroke();
    block(c, 2, 66, 116, 8, 0x7a0f1a, 3);
  });

  makeTex(scene, 'p_plant', 64, 104, c => {
    const cols = [0x2f9a4f, 0x3fb55e, 0x278a45];
    const angs = [-1.1, -0.7, -0.3, 0.05, 0.4, 0.8, 1.15];
    angs.forEach((a, i) => leaf(c, 32, 70, 52 - Math.abs(a) * 8 + (i % 2) * 6, a, cols[i % 3]));
    c.fillStyle = hex(0xc0683a);
    c.beginPath();
    c.moveTo(14, 68);
    c.lineTo(50, 68);
    c.lineTo(45, 104);
    c.lineTo(19, 104);
    c.closePath();
    c.fill();
    block(c, 11, 64, 42, 8, 0xd9784a, 3);
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(20, 74, 5, 26);
  });

  makeTex(scene, 'p_cooler', 48, 100, c => {
    block(c, 12, 4, 24, 40, 0x7ccbff, 10);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    rr(c, 16, 8, 5, 30, 2.5);
    c.fill();
    block(c, 6, 42, 36, 58, 0xe7edf5, 4);
    block(c, 10, 52, 28, 10, 0xc9d3e0, 2);
    sphere(c, 17, 56, 2.4, 2.4, 0x3d8dff);
    sphere(c, 31, 56, 2.4, 2.4, 0xff5d5d);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    rr(c, 14, 70, 20, 4, 2);
    c.fill();
  });

  makeTex(scene, 'p_shelf', 116, 122, c => {
    block(c, 2, 2, 112, 120, 0xb8681f, 3);
    const rnd = seeded(7);
    const cols = [0xc0392b, 0x2f6fed, 0x2fa84f, 0xf1b92f, 0x8e5bd9, 0xeeeeee, 0x23a6b8];
    [8, 44, 80].forEach(y => {
      c.fillStyle = '#4a321b';
      c.fillRect(6, y + 32, 104, 4);
      c.fillStyle = '#3a2814';
      c.fillRect(6, y, 104, 32);
      let x = 9;
      while (x < 104) {
        const bw = 7 + rnd() * 6;
        const bh = 22 + rnd() * 8;
        block(c, x, y + 32 - bh, bw, bh, cols[Math.floor(rnd() * cols.length)], 1.5);
        x += bw + 1;
      }
    });
  });

  makeTex(scene, 'p_cabinet', 60, 96, c => {
    block(c, 4, 4, 52, 92, 0xd8281e, 3);
    for (const y of [8, 36, 64]) {
      block(c, 8, y, 44, 25, 0xf0483a, 2);
      c.fillStyle = '#e9eef5';
      rr(c, 20, y + 14, 20, 4, 2);
      c.fill();
      c.fillStyle = '#ffffff';
      rr(c, 22, y + 5, 16, 6, 1);
      c.fill();
    }
  });

  makeTex(scene, 'p_fridge', 60, 118, c => {
    block(c, 4, 2, 52, 116, 0xfff0d0, 6);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.fillRect(4, 40, 52, 2);
    capsule(c, 46, 10, 4, 22, 0x8a96a8, 2);
    capsule(c, 46, 50, 4, 34, 0x8a96a8, 2);
    for (const [x, y, col] of [[12, 12, 0xff5d5d], [24, 18, 0xffe27a], [14, 26, 0x4cc9f0]] as [number, number, number][]) {
      c.fillStyle = hex(col);
      c.fillRect(x, y, 9, 9);
    }
    c.fillStyle = 'rgba(255,255,255,0.4)';
    rr(c, 8, 6, 4, 104, 2);
    c.fill();
  });

  makeTex(scene, 'p_coffeebar', 116, 96, c => {
    block(c, 2, 40, 112, 56, 0xd8862a, 3);
    block(c, 0, 36, 116, 8, 0xffe9a8, 3);
    c.fillStyle = 'rgba(0,0,0,0.15)';
    c.fillRect(58, 46, 2, 48);
    block(c, 14, 4, 32, 33, 0x30354a, 5);
    block(c, 14, 4, 32, 8, 0xff8a1f, 4);
    c.fillStyle = '#10131c';
    rr(c, 19, 16, 22, 12, 3);
    c.fill();
    block(c, 25, 28, 10, 9, 0xf6efe4, 3);
    for (const x of [64, 82, 98]) block(c, x, 24, 10, 12, 0xffffff, 3);
    block(c, 62, 8, 46, 4, 0x6b4a2d, 2);
  });

  makeTex(scene, 'p_lamp', 72, 170, c => {
    c.strokeStyle = '#2a0f0c';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(36, 0);
    c.lineTo(36, 40);
    c.stroke();
    const g = c.createLinearGradient(0, 60, 0, 170);
    g.addColorStop(0, 'rgba(255,240,180,0.30)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(18, 66);
    c.lineTo(54, 66);
    c.lineTo(72, 170);
    c.lineTo(0, 170);
    c.closePath();
    c.fill();
    c.fillStyle = '#d8281e';
    c.beginPath();
    c.moveTo(30, 38);
    c.lineTo(42, 38);
    c.lineTo(56, 66);
    c.lineTo(16, 66);
    c.closePath();
    c.fill();
    strokeInk(c, 2);
    c.fillStyle = '#fff3c4';
    rr(c, 18, 64, 36, 4, 2);
    c.fill();
  });

  makeTex(scene, 'p_door', 96, 168, c => {
    // Schild
    block(c, 14, 0, 68, 24, 0x17a34a, 5);
    c.fillStyle = '#f4fff0';
    c.font = `15px ${FONT_C}`;
    c.textAlign = 'center';
    c.fillText('EXIT', 48, 18);
    // Rahmen + Tür
    block(c, 6, 28, 84, 140, 0x5a2a14, 4);
    block(c, 12, 34, 72, 134, 0x22b85a, 3);
    block(c, 20, 44, 56, 46, 0xcdeeff, 3);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.moveTo(24, 88);
    c.lineTo(40, 46);
    c.lineTo(50, 46);
    c.lineTo(34, 88);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.12)';
    rr(c, 22, 102, 52, 56, 3);
    c.fill();
    sphere(c, 70, 110, 4, 4, 0xe8e8ee);
  });

  makeTex(scene, 'p_door_open', 96, 168, c => {
    block(c, 14, 0, 68, 24, 0x17a34a, 5);
    c.fillStyle = '#f4fff0';
    c.font = `15px ${FONT_C}`;
    c.textAlign = 'center';
    c.fillText('EXIT', 48, 18);
    block(c, 6, 28, 84, 140, 0x5a2a14, 4);
    const g = c.createLinearGradient(0, 34, 0, 168);
    g.addColorStop(0, '#fffbe0');
    g.addColorStop(1, '#ffe9a0');
    c.fillStyle = g;
    c.fillRect(12, 34, 72, 134);
    // Türblatt aufgeschwenkt
    c.fillStyle = '#3f9458';
    c.beginPath();
    c.moveTo(12, 34);
    c.lineTo(32, 42);
    c.lineTo(32, 160);
    c.lineTo(12, 168);
    c.closePath();
    c.fill();
  });
}
