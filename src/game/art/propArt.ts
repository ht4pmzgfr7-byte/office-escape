import Phaser from 'phaser';
import { makeTex } from '../view';
import { block, capsule, hex, rr, shade, sphere } from './draw';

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

export const THEMES: Record<string, Theme> = {
  office_basic: { wallTop: 0xe9eef4, wallBot: 0xcdd8e4, trim: 0x8da0b8, ceil: 0xf4f6f9, floorA: 0x58769a, floorB: 0x3f5877, accent: 0x2f6fed, skyTop: 0x7fc3f5, skyBot: 0xd8eefc },
  office_furniture: { wallTop: 0xefe9de, wallBot: 0xd9d0bf, trim: 0xa39580, ceil: 0xf7f3ea, floorA: 0x6c8272, floorB: 0x4a5e50, accent: 0x2fa84f, skyTop: 0x8ccdf0, skyBot: 0xe2f3fa },
  breakroom: { wallTop: 0xf8e6bd, wallBot: 0xeac98f, trim: 0xb48a4c, ceil: 0xfdf3da, floorA: 0xd9c9a5, floorB: 0xbca780, accent: 0xff8a1f, skyTop: 0xffc27a, skyBot: 0xfff0cf },
  meeting_room: { wallTop: 0xe4def2, wallBot: 0xc9c0df, trim: 0x8b7db3, ceil: 0xf2eef9, floorA: 0x645a8f, floorB: 0x483f6d, accent: 0x9b7de0, skyTop: 0xa99bdc, skyBot: 0xe9e2f8 },
  openspace: { wallTop: 0xe3f2f8, wallBot: 0xc3dde8, trim: 0x7aa6b8, ceil: 0xf2f9fc, floorA: 0x4f7782, floorB: 0x365962, accent: 0x1fc3b0, skyTop: 0x5bb4e8, skyBot: 0xcdeafa },
  chaos: { wallTop: 0xf0d3c8, wallBot: 0xd3988a, trim: 0x93564b, ceil: 0xf8e6df, floorA: 0x7a4545, floorB: 0x572f2f, accent: 0xe74c3c, skyTop: 0xff8a5c, skyBot: 0xffd9a8 }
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

// ---------------------------------------------------------------- Wand / Boden (themenabhängig)

function wallBase(c: Ctx, w: number, h: number, t: Theme) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hex(t.wallTop));
  g.addColorStop(1, hex(t.wallBot));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Decke
  c.fillStyle = hex(t.ceil);
  c.fillRect(0, 0, w, 30);
  c.fillStyle = hex(shade(t.trim, -0.1));
  c.fillRect(0, 30, w, 3);
  // Deckenlampen mit Lichtkegel
  for (const lx of [90, 350]) {
    c.fillStyle = 'rgba(255,255,255,0.95)';
    rr(c, lx, 10, 90, 8, 4);
    c.fill();
    const lg = c.createLinearGradient(0, 33, 0, 230);
    lg.addColorStop(0, 'rgba(255,255,230,0.22)');
    lg.addColorStop(1, 'rgba(255,255,230,0)');
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(lx + 10, 33);
    c.lineTo(lx + 80, 33);
    c.lineTo(lx + 150, 230);
    c.lineTo(lx - 60, 230);
    c.closePath();
    c.fill();
  }
  // Wandvertäfelung unten
  c.fillStyle = hex(shade(t.wallBot, -0.1));
  c.fillRect(0, 262, w, h - 262);
  c.fillStyle = hex(shade(t.trim, 0.15));
  c.fillRect(0, 260, w, 4);
  c.fillStyle = 'rgba(0,0,0,0.07)';
  for (let x = 24; x < w; x += 65) c.fillRect(x, 268, 2, h - 268);
  // Fußleiste
  c.fillStyle = hex(shade(t.trim, -0.25));
  c.fillRect(0, h - 10, w, 10);
}

function drawWindow(c: Ctx, t: Theme, seed: number) {
  const x = 96;
  const y = 58;
  const w = 330;
  const h = 176;
  // Rahmen
  block(c, x - 8, y - 8, w + 16, h + 16, shade(t.trim, 0.25), 4);
  // Himmel
  const sg = c.createLinearGradient(0, y, 0, y + h);
  sg.addColorStop(0, hex(t.skyTop));
  sg.addColorStop(1, hex(t.skyBot));
  c.fillStyle = sg;
  c.fillRect(x, y, w, h);
  // Sonne
  const sun = c.createRadialGradient(x + 250, y + 50, 2, x + 250, y + 50, 60);
  sun.addColorStop(0, 'rgba(255,255,230,0.95)');
  sun.addColorStop(1, 'rgba(255,255,230,0)');
  c.fillStyle = sun;
  c.fillRect(x, y, w, h);
  // Wolken
  c.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [cx, cy, r] of [[x + 70, y + 40, 14], [x + 90, y + 36, 18], [x + 112, y + 42, 13], [x + 200, y + 28, 10], [x + 214, y + 26, 13]]) {
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
  }
  // Skyline
  const rnd = seeded(seed);
  const far = shade(t.skyTop, -0.12);
  const near = shade(t.skyTop, -0.32);
  for (const [col, hmin, hmax] of [[far, 50, 100], [near, 30, 85]] as [number, number, number][]) {
    let bx = x;
    while (bx < x + w) {
      const bw = 24 + rnd() * 34;
      const bh = hmin + rnd() * (hmax - hmin);
      c.fillStyle = hex(col);
      c.fillRect(bx, y + h - bh, Math.min(bw, x + w - bx), bh);
      if (col === near) {
        c.fillStyle = 'rgba(255,230,140,0.75)';
        for (let i = 0; i < 4; i++) {
          if (rnd() > 0.5) c.fillRect(bx + 4 + (i % 2) * 11, y + h - bh + 7 + Math.floor(i / 2) * 12, 5, 6);
        }
      }
      bx += bw + 2;
    }
  }
  // Fensterkreuz
  c.fillStyle = hex(shade(t.trim, 0.3));
  c.fillRect(x + w / 2 - 3, y, 6, h);
  c.fillRect(x, y + h * 0.55, w, 5);
  // Spiegelung
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.beginPath();
  c.moveTo(x + 30, y);
  c.lineTo(x + 90, y);
  c.lineTo(x + 30 + 60 - 70, y + h);
  c.lineTo(x - 40 + 30, y + h);
  c.closePath();
  c.fill();
  // Fensterbank
  block(c, x - 14, y + h + 8, w + 28, 9, shade(t.trim, 0.3), 3);
}

function drawHamsterPoster(c: Ctx, x: number, y: number) {
  block(c, x, y, 78, 104, 0x3b3f55, 3);
  c.fillStyle = '#fff6dc';
  c.fillRect(x + 4, y + 4, 70, 96);
  c.fillStyle = '#c0392b';
  c.font = 'bold 7px Arial';
  c.textAlign = 'center';
  c.fillText('MITARBEITER', x + 39, y + 15);
  c.fillText('DES MONATS', x + 39, y + 24);
  // Hamster-Gesicht
  sphere(c, x + 39, y + 56, 20, 18, 0xd9a55f);
  sphere(c, x + 24, y + 40, 6, 6, 0xd9a55f);
  sphere(c, x + 54, y + 40, 6, 6, 0xd9a55f);
  sphere(c, x + 39, y + 64, 11, 8, 0xf7e3c4);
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
    const r = i % 2 === 0 ? 7 : 3;
    const px = x + 39 + Math.cos(a) * r;
    const py = y + 88 + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
}

function drawClock(c: Ctx, cx: number, cy: number) {
  sphere(c, cx, cy, 30, 30, 0x30343f);
  c.fillStyle = '#fbfbf7';
  c.beginPath();
  c.arc(cx, cy, 25, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#30343f';
  c.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * 21, cy + Math.sin(a) * 21);
    c.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    c.stroke();
  }
  // 16:58 – Feierabend naht
  c.lineCap = 'round';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(Math.PI * 0.5 + 0.1) * 12, cy + Math.sin(Math.PI * 0.5 + 0.1) * 12);
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = '#c0392b';
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(-Math.PI * 0.5 + 0.6) * 19, cy + Math.sin(-Math.PI * 0.5 + 0.6) * 19);
  c.stroke();
}

function drawBoardWall(c: Ctx, x: number, y: number, t: Theme) {
  block(c, x - 4, y - 4, 178, 98, 0x9aa3b2, 3);
  c.fillStyle = '#fdfdfb';
  c.fillRect(x, y, 170, 90);
  c.font = 'bold 11px Arial';
  c.fillStyle = hex(t.accent);
  c.textAlign = 'left';
  c.fillText('UStVA bis 10.!', x + 8, y + 18);
  c.strokeStyle = '#d63b3b';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x + 10, y + 76);
  c.lineTo(x + 42, y + 52);
  c.lineTo(x + 70, y + 62);
  c.lineTo(x + 104, y + 34);
  c.lineTo(x + 150, y + 28);
  c.stroke();
  c.fillStyle = '#4a4f5c';
  c.font = '9px Arial';
  c.fillText('19 % ?!', x + 112, y + 70);
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  c.lineWidth = 1;
  // Ablage
  block(c, x - 4, y + 94, 178, 6, 0x7a8394, 2);
}

function drawExitSign(c: Ctx, x: number, y: number) {
  block(c, x, y, 112, 30, 0x0f6a35, 5);
  c.fillStyle = 'rgba(120,255,170,0.25)';
  rr(c, x + 3, y + 3, 106, 24, 3);
  c.fill();
  c.fillStyle = '#c9ffd9';
  c.font = 'bold 14px Arial';
  c.textAlign = 'left';
  c.fillText('AUSGANG', x + 8, y + 21);
  c.beginPath();
  c.moveTo(x + 94, y + 8);
  c.lineTo(x + 104, y + 15);
  c.lineTo(x + 94, y + 22);
  c.closePath();
  c.fill();
}

export function ensureThemeTextures(scene: Phaser.Scene, themeKey: string) {
  const t = THEMES[themeKey] ?? THEMES.office_basic;
  const p = `th_${themeKey}_`;
  const w = TILE_W + 2;

  makeTex(scene, `${p}wallA`, w, FLOOR_Y, (c, cw, ch) => {
    wallBase(c, cw, ch, t);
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
    wallBase(c, cw, ch, t);
    drawWindow(c, t, 29);
  });

  makeTex(scene, `${p}floor`, FLOOR_TILE_W + 2, 134, (c, cw, ch) => {
    const g = c.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, hex(t.floorB));
    g.addColorStop(1, hex(t.floorA));
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    // Laufweg (Spur des Spielers)
    const lane = c.createLinearGradient(0, 34, 0, 76);
    lane.addColorStop(0, 'rgba(255,255,255,0.0)');
    lane.addColorStop(0.5, 'rgba(255,255,255,0.10)');
    lane.addColorStop(1, 'rgba(255,255,255,0.0)');
    c.fillStyle = lane;
    c.fillRect(0, 34, cw, 42);
    // Teppichfliesen
    c.fillStyle = 'rgba(0,0,0,0.10)';
    for (let x = 0; x < cw; x += 65) c.fillRect(x, 0, 1.6, ch);
    c.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 1.6; x < cw; x += 65) c.fillRect(x, 0, 1, ch);
    for (const y of [26, 58, 100]) {
      c.fillStyle = 'rgba(0,0,0,0.10)';
      c.fillRect(0, y, cw, 1.6);
      c.fillStyle = 'rgba(255,255,255,0.06)';
      c.fillRect(0, y + 1.6, cw, 1);
    }
    // Schatten der Wand
    const sh = c.createLinearGradient(0, 0, 0, 30);
    sh.addColorStop(0, 'rgba(0,0,0,0.35)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh;
    c.fillRect(0, 0, cw, 30);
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
    block(c, 2, 6, 172, 118, 0x8a98ad, 4);
    c.fillStyle = 'rgba(0,0,0,0.06)';
    for (let x = 10; x < 170; x += 8) c.fillRect(x, 10, 1, 110);
    block(c, 0, 0, 176, 9, 0x5e6a82, 4);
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
    block(c, 2, 2, 32, 36, 0x3a4256, 12);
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
    block(c, 0, 70, 150, 9, 0xc4925b, 3);
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fillRect(2, 71, 146, 1.6);
    block(c, 4, 79, 142, 53, 0x9c6e3f, 2);
    // Schubladenblock rechts
    c.fillStyle = 'rgba(0,0,0,0.16)';
    c.fillRect(100, 81, 44, 49);
    for (const y of [84, 100, 116]) {
      block(c, 102, y, 40, 13, 0xa97a48, 2);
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
    c.strokeStyle = '#b9c4d6';
    c.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.beginPath();
      c.moveTo(64, 64);
      c.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
      c.stroke();
    }
    const g = c.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, '#f2f6fb');
    g.addColorStop(1, '#7c8aa3');
    c.strokeStyle = g;
    c.lineWidth = 7;
    c.beginPath();
    c.arc(64, 64, 57, 0, Math.PI * 2);
    c.stroke();
    // Markierung, damit die Drehung sichtbar ist
    c.fillStyle = '#ff5d5d';
    rr(c, 60, 4, 8, 12, 2);
    c.fill();
    sphere(c, 64, 64, 7, 7, 0x9aa7bd);
  });

  makeTex(scene, 'p_wheel_stand', 120, 74, c => {
    c.strokeStyle = '#6d7a92';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(60, 2);
    c.lineTo(10, 68);
    c.moveTo(60, 2);
    c.lineTo(110, 68);
    c.stroke();
    block(c, 2, 66, 116, 8, 0x4f5a70, 3);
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
    block(c, 2, 2, 112, 120, 0x7a5636, 3);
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
    block(c, 4, 4, 52, 92, 0x8f9db0, 3);
    for (const y of [8, 36, 64]) {
      block(c, 8, y, 44, 25, 0xa3b0c2, 2);
      c.fillStyle = '#e9eef5';
      rr(c, 20, y + 14, 20, 4, 2);
      c.fill();
      c.fillStyle = '#ffffff';
      rr(c, 22, y + 5, 16, 6, 1);
      c.fill();
    }
  });

  makeTex(scene, 'p_fridge', 60, 118, c => {
    block(c, 4, 2, 52, 116, 0xdfe7f0, 6);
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
    block(c, 2, 40, 112, 56, 0xb58852, 3);
    block(c, 0, 36, 116, 8, 0xe4cfa6, 3);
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
    c.strokeStyle = '#3a3f4e';
    c.lineWidth = 2;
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
    c.fillStyle = '#2f3544';
    c.beginPath();
    c.moveTo(30, 38);
    c.lineTo(42, 38);
    c.lineTo(56, 66);
    c.lineTo(16, 66);
    c.closePath();
    c.fill();
    c.fillStyle = '#fff3c4';
    rr(c, 18, 64, 36, 4, 2);
    c.fill();
  });

  makeTex(scene, 'p_door', 96, 168, c => {
    // Schild
    block(c, 14, 0, 68, 24, 0x0f6a35, 5);
    c.fillStyle = '#c9ffd9';
    c.font = 'bold 15px Arial';
    c.textAlign = 'center';
    c.fillText('EXIT', 48, 18);
    // Rahmen + Tür
    block(c, 6, 28, 84, 140, 0x3b2b20, 4);
    block(c, 12, 34, 72, 134, 0x4fae6a, 3);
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
    block(c, 14, 0, 68, 24, 0x0f6a35, 5);
    c.fillStyle = '#c9ffd9';
    c.font = 'bold 15px Arial';
    c.textAlign = 'center';
    c.fillText('EXIT', 48, 18);
    block(c, 6, 28, 84, 140, 0x3b2b20, 4);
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
