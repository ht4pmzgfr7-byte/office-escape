import Phaser from 'phaser';
import { ObstacleType } from '../../config/levels';
import { OBSTACLE_VISUALS } from '../../config/obstacles';
import { makeTex } from '../view';
import { block, capsule, hex, rr, shade, softShadow, sphere } from './draw';

type Ctx = CanvasRenderingContext2D;

function drawBox(c: Ctx, _w: number, h: number) {
  const x0 = 2;
  const x1 = 36;
  const top = 11;
  block(c, x0, top, x1 - x0, h - top, 0xc89a5e, 2);
  c.fillStyle = hex(0xe3bd7e);
  c.beginPath();
  c.moveTo(x0, top);
  c.lineTo(x0 + 5, 2);
  c.lineTo(x1 + 6, 2);
  c.lineTo(x1, top);
  c.closePath();
  c.fill();
  c.fillStyle = hex(0x9a6f3d);
  c.beginPath();
  c.moveTo(x1, top);
  c.lineTo(x1 + 6, 2);
  c.lineTo(x1 + 6, h - 9);
  c.lineTo(x1, h);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(240,226,190,0.92)';
  c.fillRect(x0 + 13, top, 8, h - top);
  c.beginPath();
  c.moveTo(x0 + 13, top);
  c.lineTo(x0 + 18, 2);
  c.lineTo(x0 + 26, 2);
  c.lineTo(x0 + 21, top);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  rr(c, x0 + 3, top + 17, 11, 9, 1.5);
  c.fill();
  c.fillStyle = '#9aa0aa';
  c.fillRect(x0 + 5, top + 19.5, 7, 1.2);
  c.fillRect(x0 + 5, top + 22.5, 5, 1.2);
  c.fillStyle = '#c0392b';
  c.font = 'bold 6px Arial';
  c.fillText('▲▲', x0 + 24, top + 25);
}

function drawChair(c: Ctx, w: number, h: number) {
  // Fußkreuz + Rollen
  c.strokeStyle = '#2b2e38';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(20, h - 8);
  c.lineTo(6, h - 4);
  c.moveTo(20, h - 8);
  c.lineTo(34, h - 4);
  c.stroke();
  for (const x of [6, 20, 34]) sphere(c, x, h - 3, 3, 3, 0x20222a);
  capsule(c, 18, h - 24, 4, 17, 0x6c7384, 2);
  block(c, 5, h - 30, 30, 9, 0x3f4d6b, 4.5);
  // Rückenlehne
  c.save();
  c.translate(9, h - 26);
  c.rotate(-0.1);
  capsule(c, -5, -h + 30, 10, 34, 0x4b5b7a, 5);
  c.fillStyle = 'rgba(255,255,255,0.12)';
  c.fillRect(-2, -h + 36, 2, 20);
  c.restore();
  // Armlehne
  capsule(c, 12, h - 38, 18, 5, 0x2b2e38, 2.5);
  void w;
}

function drawPapers(c: Ctx, w: number, h: number) {
  const offs = [
    [0, 0, 0.0],
    [3, -3, 0.03],
    [-2, -6, -0.025],
    [4, -9, 0.04],
    [-1, -12, -0.02],
    [2, -15, 0.025]
  ];
  offs.forEach(([dx, dy, rot], i) => {
    c.save();
    c.translate(w / 2 + dx, h - 5 + dy * 0.7);
    c.rotate(rot);
    c.fillStyle = i % 2 ? '#f7f7f2' : '#ffffff';
    rr(c, -23, -5, 46, 8, 1.5);
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.08)';
    c.fillRect(-23, 2, 46, 1);
    c.restore();
  });
  c.fillStyle = '#aab2c0';
  for (let i = 0; i < 4; i++) c.fillRect(12, 4 + i * 2.3, 20 - i * 2, 1);
  // Büroklammer
  c.strokeStyle = '#c0392b';
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(40, 7, 3, 0, Math.PI * 1.7);
  c.stroke();
}

function drawDrawer(c: Ctx, _w: number, h: number) {
  block(c, 6, 6, 42, h - 6, 0x8f9db0, 3);
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.fillRect(8, 24, 38, 1.5);
  // offene obere Schublade mit Papier
  c.fillStyle = '#2a2f3a';
  rr(c, 8, 8, 38, 13, 2);
  c.fill();
  c.fillStyle = '#ffffff';
  rr(c, 14, 1, 14, 12, 1.5);
  c.fill();
  rr(c, 28, 3, 13, 10, 1.5);
  c.fill();
  c.fillStyle = '#aab2c0';
  c.fillRect(16, 4, 10, 1);
  c.fillRect(16, 7, 8, 1);
  // Griffe
  c.fillStyle = '#e9eef5';
  rr(c, 20, 30, 14, 3, 1.5);
  c.fill();
  rr(c, 20, 40 - 4, 14, 3, 1.5);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.fillRect(8, 8, 2.5, h - 10);
}

function drawCable(c: Ctx, w: number, h: number) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const path = () => {
    c.beginPath();
    c.moveTo(3, h - 4);
    c.bezierCurveTo(14, 1, 22, h + 3, 34, h - 6);
    c.bezierCurveTo(42, 2, 48, h - 2, 54, h - 6);
  };
  c.strokeStyle = '#1b1d25';
  c.lineWidth = 6;
  path();
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.22)';
  c.lineWidth = 1.6;
  c.translate(0, -1.2);
  path();
  c.stroke();
  c.translate(0, 1.2);
  // Stecker
  block(c, 52, h - 12, 12, 9, 0xe8e8ee, 2);
  c.fillStyle = '#9aa0aa';
  c.fillRect(63, h - 10, 3, 1.5);
  c.fillRect(63, h - 6, 3, 1.5);
  void w;
}

function drawPrinter(c: Ctx, _w: number, h: number) {
  // Papierfach oben
  c.fillStyle = '#ffffff';
  rr(c, 12, 2, 38, 14, 1.5);
  c.fill();
  c.fillStyle = '#aab2c0';
  c.fillRect(16, 6, 28, 1);
  c.fillRect(16, 9, 22, 1);
  block(c, 2, 14, 58, h - 14, 0xd4d9e0, 6);
  c.fillStyle = '#2a2f3a';
  rr(c, 8, 26, 46, 6, 2);
  c.fill();
  // Papier im Ausgabeschlitz
  c.fillStyle = '#ffffff';
  rr(c, 14, 28, 30, 10, 1);
  c.fill();
  // Display + LED
  c.fillStyle = '#1b3a2a';
  rr(c, 8, 18, 16, 6, 1.5);
  c.fill();
  c.fillStyle = '#6dff9a';
  c.fillRect(10, 20, 8, 1.5);
  sphere(c, 52, 21, 2, 2, 0xff4a3a);
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.fillRect(4, 16, 2.5, h - 20);
}

function drawCoffee(c: Ctx, _w: number, h: number) {
  // Dampf
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (const x of [14, 22]) {
    c.beginPath();
    c.moveTo(x, 8);
    c.quadraticCurveTo(x + 3, 4, x, 0.5);
    c.stroke();
  }
  block(c, 3, 8, 30, h - 8, 0x30354a, 5);
  block(c, 3, 8, 30, 9, 0xc0392b, 4);
  c.fillStyle = '#10131c';
  rr(c, 8, 20, 20, 12, 3);
  c.fill();
  sphere(c, 28, 13, 1.6, 1.6, 0x7dff9a);
  // Tasse
  block(c, 12, h - 13, 12, 11, 0xf6efe4, 3);
  c.fillStyle = '#6a4326';
  c.fillRect(13, h - 13, 10, 3);
  c.strokeStyle = '#f6efe4';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(25, h - 8, 3, -1.2, 1.2);
  c.stroke();
}

function drawBoard(c: Ctx, w: number, h: number) {
  const bodyTop = h - 40;
  // Ketten
  c.strokeStyle = '#8b93a3';
  c.lineWidth = 1.5;
  for (const x of [10, w - 10]) {
    for (let y = 0; y < bodyTop; y += 7) {
      c.beginPath();
      c.ellipse(x, y + 3.5, 2.2, 3.6, 0, 0, Math.PI * 2);
      c.stroke();
    }
  }
  block(c, 0, bodyTop, w, 40, 0xdfe5ec, 4);
  c.fillStyle = '#ffffff';
  rr(c, 3, bodyTop + 3, w - 6, 31, 2.5);
  c.fill();
  c.fillStyle = '#c3cad6';
  rr(c, 0, bodyTop + 34, w, 6, 3);
  c.fill();
  // Diagramm + Text
  c.strokeStyle = '#d63b3b';
  c.lineWidth = 1.8;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(8, bodyTop + 28);
  c.lineTo(18, bodyTop + 20);
  c.lineTo(26, bodyTop + 24);
  c.lineTo(36, bodyTop + 12);
  c.lineTo(48, bodyTop + 9);
  c.stroke();
  c.fillStyle = '#2f6fed';
  c.font = 'bold 8px Arial';
  c.fillText('MEETING', 8, bodyTop + 11);
}

function drawDesk(c: Ctx, w: number, _h: number) {
  // Beine (hinten)
  capsule(c, 3, 8, 6, 38, 0x5e3f24, 2);
  capsule(c, w - 9, 8, 6, 38, 0x5e3f24, 2);
  // Platte
  block(c, 0, 0, w, 12, 0xa8733f, 3);
  c.fillStyle = 'rgba(255,255,255,0.2)';
  c.fillRect(2, 1, w - 4, 1.5);
}

const DRAWERS: Partial<Record<ObstacleType, (c: Ctx, w: number, h: number) => void>> = {
  box: drawBox,
  chair: drawChair,
  rolling_chair: drawChair,
  papers: drawPapers,
  drawer: drawDrawer,
  cable: drawCable,
  printer: drawPrinter,
  coffee: drawCoffee,
  table: drawBoard
};

export function ensureObstacleTextures(scene: Phaser.Scene) {
  (Object.keys(OBSTACLE_VISUALS) as ObstacleType[]).forEach(type => {
    const v = OBSTACLE_VISUALS[type];
    if (v.npc === 'stand') return;
    const above = v.above ?? 0;
    if (v.npc === 'desk') {
      makeTex(scene, `ob_${type}`, v.width, 46, (c, w, h) => drawDesk(c, w, h));
      return;
    }
    const fn = DRAWERS[type];
    if (!fn) return;
    makeTex(scene, `ob_${type}`, v.width, v.height + above, (c, w, h) => fn(c, w, h));
  });
  makeTex(scene, 'ob_shadow', 100, 20, c => softShadow(c, 50, 10, 48, 9, 0.42));
  void shade;
}
