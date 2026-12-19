import Phaser from 'phaser';
import { RigSpec } from '../../config/characters';
import { makeTex, pic } from '../view';
import { capsule, block, hex, rr, shade, sphere } from '../art/draw';

type Ctx = CanvasRenderingContext2D;

/**
 * Ein "Rig" ist eine Figur aus einzeln gezeichneten, plastisch schattierten
 * Körperteilen (Kopf, Torso, Arme, Beine). Die Teile werden jeden Frame
 * per Code animiert (Laufzyklus, Sprung-Pose, Rutschen, Squash & Stretch).
 * Dadurch wirkt die Figur lebendig und räumlich statt wie ein flaches Sprite.
 */

export type RigMode =
  | 'idle'
  | 'run'
  | 'chase'
  | 'jump'
  | 'slide'
  | 'hit'
  | 'victory'
  | 'point'
  | 'wave';

/** Gemeinsame Schnittstelle aller Figuren (gezeichnetes Rig und Bild-Figur). */
export interface RigLike {
  root: Phaser.GameObjects.Container;
  steps: number;
  readonly spec: RigSpec;
  readonly height: number;
  setFlip(f: 1 | -1): void;
  setOuch(on: boolean): void;
  squash(x: number, y: number): void;
  update(dt: number, mode: RigMode, vy?: number, cadence?: number): void;
  destroy(): void;
}

interface Layout {
  hip: number;
  torsoY: number;
  shoulderY: number;
  headY: number;
  headX: number;
  legX: [number, number]; // [hinten, vorn]
  armX: [number, number];
  slideDrop: number;
  headOrigin: [number, number];
  torsoOrigin: [number, number];
  armOrigin: [number, number];
  legOrigin: [number, number];
  height: number;
}

const LAYOUT: Record<'human' | 'hamster', Layout> = {
  human: {
    hip: 35,
    torsoY: -49,
    shoulderY: -59,
    headY: -77,
    headX: 2,
    legX: [-3, 3],
    armX: [-2, 2],
    slideDrop: 19,
    headOrigin: [22 / 44, 22 / 44],
    torsoOrigin: [22 / 44, 21 / 44],
    armOrigin: [7 / 14, 3 / 36],
    legOrigin: [9 / 18, 3 / 42],
    height: 96
  },
  hamster: {
    hip: 22,
    torsoY: -38.5,
    shoulderY: -51,
    headY: -70,
    headX: 3,
    legX: [-6, 5],
    armX: [-4, 5],
    slideDrop: 9,
    headOrigin: [30 / 64, 32 / 58],
    torsoOrigin: [24 / 48, 25 / 48],
    armOrigin: [8 / 16, 3 / 30],
    legOrigin: [10 / 22, 3 / 26],
    height: 100
  }
};

// ---------------------------------------------------------------- Texturen

export function ensureRigTextures(scene: Phaser.Scene, s: RigSpec) {
  const id = s.id;
  if (s.kind === 'human') {
    makeTex(scene, `${id}_head`, 44, 44, c => humanHead(c, s, false));
    makeTex(scene, `${id}_head2`, 44, 44, c => humanHead(c, s, true));
    makeTex(scene, `${id}_torso`, 44, 44, c => humanTorso(c, s));
    makeTex(scene, `${id}_arm`, 14, 36, c => humanArm(c, s));
    makeTex(scene, `${id}_leg`, 18, 42, c => humanLeg(c, s));
  } else {
    makeTex(scene, `${id}_head`, 64, 58, c => hamsterHead(c, s, false));
    makeTex(scene, `${id}_head2`, 64, 58, c => hamsterHead(c, s, true));
    makeTex(scene, `${id}_torso`, 48, 48, c => hamsterTorso(c, s));
    makeTex(scene, `${id}_arm`, 16, 30, c => hamsterArm(c, s));
    makeTex(scene, `${id}_leg`, 22, 26, c => hamsterLeg(c, s));
  }
}

function dot(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function humanHead(c: Ctx, s: RigSpec, ouch: boolean) {
  sphere(c, 8, 25, 3.6, 4.8, shade(s.skin, -0.1));
  sphere(c, 22, 22, 14, 14.6, s.skin);

  if (s.hairStyle !== 'bald' && s.hair !== undefined) {
    const hg = c.createLinearGradient(0, 3, 0, 22);
    hg.addColorStop(0, hex(shade(s.hair, 0.3)));
    hg.addColorStop(1, hex(shade(s.hair, -0.3)));
    c.fillStyle = hg;
    if (s.hairStyle === 'curly') {
      // Lockenkopf: viele überlappende Locken, hell von oben
      const curls: [number, number, number][] = [
        [9, 20, 4.2], [11, 13.5, 4.8], [16, 9, 5.2], [22.5, 7, 5.4], [29, 8.5, 5.2], [34.5, 12.5, 4.8],
        [37, 19, 4.2], [14, 16, 4.4], [21, 13, 4.6], [28, 13, 4.6], [33, 17, 3.8], [18, 11, 4.4], [26, 10.5, 4.4]
      ];
      for (const [x, y, r] of curls) sphere(c, x, y, r, r, s.hair);
      c.strokeStyle = hex(shade(s.hair, -0.35));
      c.lineWidth = 0.8;
      for (const [x, y, r] of curls.slice(0, 8)) {
        c.beginPath();
        c.arc(x, y, r * 0.55, 0.3, 4.2);
        c.stroke();
      }
    } else if (s.hairStyle === 'fade') {
      // Kurzer Fade: dichtes Deckhaar oben, an den Seiten nur dunkler Schatten
      c.beginPath();
      c.moveTo(8, 21);
      c.bezierCurveTo(4, 5, 40, 2, 37, 20);
      c.bezierCurveTo(35, 15, 30, 12.5, 22, 12.5);
      c.bezierCurveTo(14, 12.5, 10, 15, 8, 21);
      c.closePath();
      c.fill();
      c.fillStyle = hex(shade(s.hair, 0.12));
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.moveTo(11 + i * 3.7, 9.4 - Math.sin(i * 0.9) * 0.8);
        c.lineTo(13.4 + i * 3.7, 5.2);
        c.lineTo(15 + i * 3.7, 10.4);
        c.closePath();
        c.fill();
      }
      c.fillStyle = hex(shade(s.hair, -0.1)) + 'a0';
      c.beginPath();
      c.ellipse(9.4, 23, 2.6, 5.4, 0, 0, Math.PI * 2);
      c.ellipse(35.6, 22.5, 2.2, 4.6, 0, 0, Math.PI * 2);
      c.fill();
    } else {
      c.beginPath();
      if (s.hairStyle === 'short') {
        c.moveTo(7.2, 23);
        c.bezierCurveTo(4, 4, 40, 3, 36.8, 23);
        c.bezierCurveTo(35, 17, 30, 14.5, 22, 14.5);
        c.bezierCurveTo(14, 14.5, 9, 17, 7.2, 23);
      } else {
        c.moveTo(7, 24);
        c.bezierCurveTo(2, 2, 42, 0, 37, 22);
        c.bezierCurveTo(34, 16, 28, 11, 17, 13);
        c.bezierCurveTo(12, 14, 9, 18, 7, 24);
      }
      c.closePath();
      c.fill();
    }
  }

  // Bart (Stoppel-/Vollbart) – unter Augen und Mund gezeichnet
  if (s.beard !== undefined) {
    const bg = c.createLinearGradient(0, 26, 0, 40);
    bg.addColorStop(0, hex(shade(s.beard, 0.1)) + 'cc');
    bg.addColorStop(1, hex(shade(s.beard, -0.25)));
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(8.2, 24.5);
    c.bezierCurveTo(8.5, 34, 14, 40.2, 22, 40.4);
    c.bezierCurveTo(30, 40.2, 36, 34, 36.4, 24.5);
    c.bezierCurveTo(34.5, 30, 31, 30.8, 29, 30.2);
    c.bezierCurveTo(26, 28.6, 18, 28.6, 15, 30.2);
    c.bezierCurveTo(13, 30.8, 9.8, 30, 8.2, 24.5);
    c.closePath();
    c.fill();
  }

  // Wangen
  dot(c, 13.5, 29, 3, 'rgba(255,110,110,0.28)');
  dot(c, 31, 29, 3, 'rgba(255,110,110,0.28)');

  // Augen
  const ey = 23.5;
  for (const ex of [17, 27.5]) {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(ex, ey, 3.4, ouch ? 5 : 4, 0, 0, Math.PI * 2);
    c.fill();
    dot(c, ex + 1.3, ey + 0.4, ouch ? 1.5 : 2.2, '#1b1b24');
    dot(c, ex + 1.9, ey - 0.7, 0.8, '#ffffff');
  }

  // Brauen
  c.strokeStyle = hex(shade(s.hair ?? 0x3b2b20, -0.1));
  c.lineWidth = 1.7;
  c.lineCap = 'round';
  c.beginPath();
  if (ouch) {
    c.moveTo(13.5, 16.5);
    c.lineTo(19.5, 15);
    c.moveTo(24.5, 15);
    c.lineTo(30.5, 16.5);
  } else {
    c.moveTo(13.8, 17.8);
    c.lineTo(19.8, 17.2);
    c.moveTo(24.8, 17.2);
    c.lineTo(30.8, 17.8);
  }
  c.stroke();

  // Nase
  sphere(c, 31.5, 26.5, 2.2, 2, shade(s.skin, -0.06));

  // Mund
  if (ouch) {
    c.fillStyle = '#5a1d1d';
    c.beginPath();
    c.ellipse(24, 32, 3, 3.8, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    c.strokeStyle = '#8a3f32';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(24, 29.2, 4.6, 0.2 * Math.PI, 0.82 * Math.PI);
    c.stroke();
  }
}

function humanTorso(c: Ctx, s: RigSpec) {
  const tw = 26 * (s.width ?? 1);
  const x = 22 - tw / 2;
  capsule(c, x, 4, tw, 34, s.outfit, 11);
  // Gürtel
  c.fillStyle = hex(shade(s.pants, -0.1));
  rr(c, x + 0.5, 32, tw - 1, 6, 3);
  c.fill();
  c.fillStyle = '#d8c27a';
  rr(c, 20.5, 33, 3.5, 4, 1);
  c.fill();
  if (s.hoodie) {
    // Kapuze im Nacken, Zugbänder, Känguru-Tasche und Bündchen
    const hg = c.createLinearGradient(0, 3, 0, 14);
    hg.addColorStop(0, hex(shade(s.outfit2, 0.1)));
    hg.addColorStop(1, hex(shade(s.outfit2, -0.3)));
    c.fillStyle = hg;
    c.beginPath();
    c.moveTo(x + 1.5, 7);
    c.bezierCurveTo(x + 1, 2, 17, 1.5, 22, 3.4);
    c.bezierCurveTo(27, 1.5, x + tw - 1, 2, x + tw - 1.5, 7);
    c.bezierCurveTo(x + tw - 5, 11, 26, 13.5, 22, 14);
    c.bezierCurveTo(18, 13.5, x + 5, 11, x + 1.5, 7);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 1.1;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(19.4, 12.4);
    c.lineTo(19, 20);
    c.moveTo(24.6, 12.4);
    c.lineTo(25, 20);
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.28)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 4, 24);
    c.lineTo(x + 2.4, 31.5);
    c.lineTo(x + tw - 2.4, 31.5);
    c.lineTo(x + tw - 4, 24);
    c.stroke();
    c.fillStyle = hex(shade(s.outfit, -0.22));
    rr(c, x + 0.5, 30.2, tw - 1, 3, 1.5);
    c.fill();
  } else {
    // Kragen
    c.fillStyle = hex(s.outfit2);
    c.beginPath();
    c.moveTo(16, 4.5);
    c.lineTo(28, 4.5);
    c.lineTo(22, 13.5);
    c.closePath();
    c.fill();
  }
  if (!s.hoodie && s.tie !== undefined) {
    c.fillStyle = hex(s.tie);
    c.beginPath();
    c.moveTo(20.2, 8);
    c.lineTo(23.8, 8);
    c.lineTo(25, 24);
    c.lineTo(22, 28);
    c.lineTo(19, 24);
    c.closePath();
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.14)';
  rr(c, x + 3, 9, 4, 20, 2);
  c.fill();
}

function humanArm(c: Ctx, s: RigSpec) {
  if (s.hoodie) {
    capsule(c, 3, 2, 8, 26, s.outfit, 4);
    c.fillStyle = hex(shade(s.outfit, -0.28));
    rr(c, 3, 25, 8, 3.6, 1.8);
    c.fill();
    capsule(c, 3.8, 27, 6.4, 5, s.skin, 3);
    sphere(c, 7, 31.5, 4.3, 4.3, s.skin);
    return;
  }
  capsule(c, 3, 2, 8, 17, s.outfit, 4);
  capsule(c, 3.6, 15, 6.8, 15, s.skin, 3.4);
  sphere(c, 7, 31.5, 4.3, 4.3, s.skin);
}

function humanLeg(c: Ctx, s: RigSpec) {
  capsule(c, 4, 2, 10, 29, s.pants, 5);
  block(c, 3, 29, 15, 9, s.shoes, 4);
  c.fillStyle = '#d9d9d9';
  rr(c, 3, 36, 15, 2.4, 1.2);
  c.fill();
}

function hamsterHead(c: Ctx, s: RigSpec, ouch: boolean) {
  const fur = s.skin;
  const belly = s.belly ?? shade(s.skin, 0.4);
  const angry = !!s.angry;

  // Ohren
  sphere(c, 17, 12, 7, 8, shade(fur, -0.12));
  sphere(c, 40, 10.5, 7.6, 8.6, fur);
  sphere(c, 40, 11.5, 4.2, 5.2, 0xf2a3ad);
  // Kopf
  sphere(c, 30, 33, 21, 19, fur);
  // Schnauze + Wangen
  sphere(c, 24, 42, 9.5, 7.5, belly);
  sphere(c, 39, 39, 11, 8.5, belly);
  // Nase
  sphere(c, 49, 36, 3.4, 2.7, angry ? 0xd9576a : 0xf08a98);

  // Schnurrhaare
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(47, 38);
  c.lineTo(62, 33);
  c.moveTo(47, 40);
  c.lineTo(63, 41);
  c.moveTo(46, 42);
  c.lineTo(60, 48);
  c.stroke();

  // Zähne
  c.fillStyle = '#fffdf2';
  if (ouch) {
    c.fillStyle = '#6b1f2a';
    c.beginPath();
    c.ellipse(46, 45, 3.6, 4, 0, 0, Math.PI * 2);
    c.fill();
  } else if (angry) {
    c.fillStyle = '#4a0f16';
    rr(c, 40, 41, 14, 7, 3);
    c.fill();
    c.fillStyle = '#fffdf2';
    c.beginPath();
    c.moveTo(42, 41.5);
    c.lineTo(46, 41.5);
    c.lineTo(44, 50);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(48.5, 41.5);
    c.lineTo(52.5, 41.5);
    c.lineTo(50.5, 50);
    c.closePath();
    c.fill();
  } else {
    rr(c, 44.5, 41, 3.8, 6.5, 1.3);
    c.fill();
    rr(c, 48.2, 41, 3.8, 6.5, 1.3);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.12)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(48.2, 41.2);
    c.lineTo(48.2, 47);
    c.stroke();
  }

  // Augen
  if (ouch) {
    c.strokeStyle = '#1b1218';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(28, 25.5);
    c.lineTo(34, 29);
    c.lineTo(28, 32.5);
    c.moveTo(44, 25.5);
    c.lineTo(38.5, 29);
    c.lineTo(44, 32.5);
    c.stroke();
  } else if (angry) {
    dot(c, 31, 29, 7.5, 'rgba(255,50,50,0.28)');
    dot(c, 41, 29, 7.5, 'rgba(255,50,50,0.28)');
    sphere(c, 31, 29, 3.9, 3.9, 0xff2a2a);
    sphere(c, 41, 29, 4.3, 4.3, 0xff2a2a);
    dot(c, 32, 29.5, 1.6, '#2a0505');
    dot(c, 42.2, 29.5, 1.7, '#2a0505');
    dot(c, 30.2, 27.6, 1, '#ffffff');
    dot(c, 40.2, 27.4, 1.1, '#ffffff');
    // Böse Brauen
    c.fillStyle = hex(shade(fur, -0.65));
    c.beginPath();
    c.moveTo(24, 20.5);
    c.lineTo(36.5, 26);
    c.lineTo(36, 22);
    c.lineTo(26, 17.5);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(35.5, 24);
    c.lineTo(48, 27);
    c.lineTo(48, 23);
    c.lineTo(37, 20);
    c.closePath();
    c.fill();
  } else {
    sphere(c, 31, 29, 3.4, 3.6, 0x1a141c);
    sphere(c, 41, 29, 3.7, 3.9, 0x1a141c);
    dot(c, 30, 27.6, 1.1, '#ffffff');
    dot(c, 40, 27.4, 1.2, '#ffffff');
  }
}

function hamsterTorso(c: Ctx, s: RigSpec) {
  const fur = s.skin;
  sphere(c, 24, 25, 18.5, 19.5, fur);
  if (s.angry) {
    sphere(c, 24, 27.5, 18, 18.5, s.outfit);
    c.fillStyle = '#f3f3f3';
    c.beginPath();
    c.moveTo(17.5, 11);
    c.lineTo(30.5, 11);
    c.lineTo(24, 33);
    c.closePath();
    c.fill();
    c.fillStyle = hex(s.outfit2);
    c.beginPath();
    c.moveTo(22.5, 13);
    c.lineTo(25.5, 13);
    c.lineTo(27, 26);
    c.lineTo(24, 32);
    c.lineTo(21, 26);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.12)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(17.5, 11);
    c.lineTo(24, 33);
    c.moveTo(30.5, 11);
    c.lineTo(24, 33);
    c.stroke();
  } else {
    sphere(c, 24, 28, 17.5, 17, s.outfit);
    c.fillStyle = 'rgba(0,0,0,0.16)';
    rr(c, 15, 34, 18, 7, 3.5);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(21, 15);
    c.lineTo(20.5, 22);
    c.moveTo(27, 15);
    c.lineTo(27.5, 22);
    c.stroke();
    if (s.emblem) {
      c.font = 'bold 17px "Arial Black", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(0,0,0,0.28)';
      c.fillText(s.emblem, 25.5, 29.5);
      c.fillStyle = hex(s.outfit2);
      c.fillText(s.emblem, 24.5, 28.5);
    }
  }
}

function hamsterArm(c: Ctx, s: RigSpec) {
  capsule(c, 4, 2, 8, 15, s.outfit, 4);
  sphere(c, 8, 20, 5.3, 5.3, s.skin);
  if (s.angry) {
    c.strokeStyle = '#f4f0e0';
    c.lineWidth = 1.7;
    c.lineCap = 'round';
    c.beginPath();
    for (const dx of [-3, 0, 3]) {
      c.moveTo(8 + dx, 23);
      c.lineTo(8 + dx * 1.5, 28.5);
    }
    c.stroke();
  }
}

function hamsterLeg(c: Ctx, s: RigSpec) {
  capsule(c, 5, 2, 10, 14, shade(s.skin, -0.1), 5);
  sphere(c, 13, 20.5, 9, 5, shade(s.skin, 0.12));
  dot(c, 18.5, 21, 1.4, '#e98f9c');
  dot(c, 15.5, 23, 1.3, '#e98f9c');
}

// ---------------------------------------------------------------- Rig-Klasse

export class Rig implements RigLike {
  public root: Phaser.GameObjects.Container;
  public pose: Phaser.GameObjects.Container;
  public steps = 0;
  public readonly spec: RigSpec;
  public readonly height: number;

  private L: Layout;
  private legB: Phaser.GameObjects.Image;
  private legF: Phaser.GameObjects.Image;
  private armB: Phaser.GameObjects.Image;
  private armF: Phaser.GameObjects.Image;
  private torso: Phaser.GameObjects.Image;
  private head: Phaser.GameObjects.Image;

  private phase = 0;
  private t = 0;
  private flip = 1;
  private sx = 1;
  private sy = 1;
  private pr = 0;
  private py = 0;
  private lf = 0;
  private lb = 0;
  private af = 0;
  private ab = 0;
  private hd = 0;
  private ouch = false;
  private lastStepHalf = 0;

  constructor(scene: Phaser.Scene, spec: RigSpec, x = 0, y = 0) {
    ensureRigTextures(scene, spec);
    this.spec = spec;
    this.L = LAYOUT[spec.kind];
    const L = this.L;
    this.height = L.height * spec.scale;
    const id = spec.id;

    this.root = scene.add.container(x, y);
    this.pose = scene.add.container(0, -L.hip);
    this.root.add(this.pose);

    const Y = (abs: number) => abs + L.hip;
    this.armB = pic(scene, L.armX[0], Y(L.shoulderY), `${id}_arm`, L.armOrigin[0], L.armOrigin[1]);
    this.legB = pic(scene, L.legX[0], 0, `${id}_leg`, L.legOrigin[0], L.legOrigin[1]);
    this.torso = pic(scene, 0, Y(L.torsoY), `${id}_torso`, L.torsoOrigin[0], L.torsoOrigin[1]);
    this.legF = pic(scene, L.legX[1], 0, `${id}_leg`, L.legOrigin[0], L.legOrigin[1]);
    this.head = pic(scene, L.headX, Y(L.headY), `${id}_head`, L.headOrigin[0], L.headOrigin[1]);
    this.armF = pic(scene, L.armX[1], Y(L.shoulderY), `${id}_arm`, L.armOrigin[0], L.armOrigin[1]);
    this.armB.setTint(0xa9a9bb);
    this.legB.setTint(0xa9a9bb);
    this.pose.add([this.armB, this.legB, this.torso, this.legF, this.head, this.armF]);
    this.applyScale();
  }

  setFlip(f: 1 | -1) {
    this.flip = f;
    this.applyScale();
  }

  setOuch(on: boolean) {
    if (this.ouch === on) return;
    this.ouch = on;
    this.head.setTexture(`${this.spec.id}_head${on ? '2' : ''}`);
  }

  squash(x: number, y: number) {
    this.sx = x;
    this.sy = y;
  }

  private applyScale() {
    this.root.setScale(this.spec.scale * this.flip * this.sx, this.spec.scale * this.sy);
  }

  update(dt: number, mode: RigMode, vy = 0, cadence = 1) {
    this.t += dt;
    let tPR = 0;
    let tPY = 0;
    let tLF = 0;
    let tLB = 0;
    let tAF = 0;
    let tAB = 0;
    let tH = 0;
    let k = 1 - Math.exp(-dt / 45);

    switch (mode) {
      case 'run': {
        this.phase += dt * 0.001 * 14 * cadence;
        const s = Math.sin(this.phase);
        tLF = s * 1.0;
        tLB = -s * 1.0;
        tAF = -s * 0.95 - 0.1;
        tAB = s * 0.95 - 0.1;
        tPR = 0.1;
        tPY = -Math.abs(Math.cos(this.phase)) * 3.4;
        tH = -0.08 + s * 0.05;
        k = 1 - Math.exp(-dt / 22);
        break;
      }
      case 'chase': {
        this.phase += dt * 0.001 * 10 * cadence;
        const s = Math.sin(this.phase);
        tLF = s * 0.9;
        tLB = -s * 0.9;
        tAF = -1.45 + s * 0.25;
        tAB = -1.25 - s * 0.25;
        tPR = 0.2;
        tPY = -Math.abs(Math.cos(this.phase)) * 5;
        tH = -0.15;
        k = 1 - Math.exp(-dt / 25);
        break;
      }
      case 'jump': {
        if (vy < 0) {
          tLF = -0.95;
          tLB = 0.6;
          tAF = -2.5;
          tAB = 2.3;
          tPR = 0.02;
          tH = -0.15;
        } else {
          tLF = -0.4;
          tLB = 0.35;
          tAF = -1.7;
          tAB = 1.6;
          tPR = 0.14;
          tH = 0.05;
        }
        k = 1 - Math.exp(-dt / 60);
        break;
      }
      case 'slide': {
        tPR = -1.3;
        tPY = this.L.slideDrop;
        tLF = 0.1;
        tLB = 0.2;
        tAF = 2.5;
        tAB = 2.8;
        tH = 0.9;
        k = 1 - Math.exp(-dt / 40);
        break;
      }
      case 'hit': {
        tPR = -1.25;
        tPY = this.L.slideDrop * 0.6;
        tLF = -0.7;
        tLB = 0.5;
        tAF = -2.7;
        tAB = 2.7;
        tH = 0.7;
        k = 1 - Math.exp(-dt / 50);
        break;
      }
      case 'victory': {
        this.phase += dt * 0.001 * 9;
        const s = Math.sin(this.phase);
        tAF = -2.9 + Math.sin(this.phase * 2) * 0.3;
        tAB = 2.9 - Math.sin(this.phase * 2) * 0.3;
        tLF = -0.25;
        tLB = 0.25;
        tPY = -Math.abs(s) * 9;
        tH = s * 0.1;
        break;
      }
      case 'point': {
        tAF = -1.6;
        tAB = 0.1;
        tPY = Math.sin(this.t * 0.004) * 1.4;
        tH = Math.sin(this.t * 0.002) * 0.05;
        break;
      }
      case 'wave': {
        tAF = -2.7 + Math.sin(this.t * 0.012) * 0.45;
        tAB = 0.1;
        tPY = Math.sin(this.t * 0.004) * 1.4;
        tH = Math.sin(this.t * 0.003) * 0.08;
        break;
      }
      default: {
        // idle
        tAF = -0.1 + Math.sin(this.t * 0.003) * 0.06;
        tAB = 0.1 - Math.sin(this.t * 0.003) * 0.06;
        tPY = Math.sin(this.t * 0.004) * 1.6;
        tH = Math.sin(this.t * 0.002) * 0.06;
      }
    }

    this.pr += (tPR - this.pr) * k;
    this.py += (tPY - this.py) * k;
    this.lf += (tLF - this.lf) * k;
    this.lb += (tLB - this.lb) * k;
    this.af += (tAF - this.af) * k;
    this.ab += (tAB - this.ab) * k;
    this.hd += (tH - this.hd) * k;

    this.pose.rotation = this.pr;
    this.pose.y = -this.L.hip + this.py;
    this.legF.rotation = this.lf;
    this.legB.rotation = this.lb;
    this.armF.rotation = this.af;
    this.armB.rotation = this.ab;
    this.head.rotation = this.hd;

    const rec = 1 - Math.exp(-dt / 90);
    this.sx += (1 - this.sx) * rec;
    this.sy += (1 - this.sy) * rec;
    this.applyScale();

    if (mode === 'run' || mode === 'chase') {
      const half = Math.floor(this.phase / Math.PI);
      if (half !== this.lastStepHalf) {
        this.lastStepHalf = half;
        this.steps++;
      }
    }
  }

  destroy() {
    this.root.destroy();
  }
}
