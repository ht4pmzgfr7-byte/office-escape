import Phaser from 'phaser';
import { RigSpec } from '../../config/characters';
import { STICKERS } from '../../config/stickers';
import { K } from '../view';
import type { RigLike, RigMode } from './Rig';

/**
 * Bild-Figur: Kopf und Körper sind aus dem Titelbild ausgeschnitten. Es werden
 * nur die vorhandenen Bildpunkte bewegt (wippen, kippen, stauchen) – nichts
 * wird neu gezeichnet. Der Kopf sitzt auf einem eigenen Drehpunkt am Hals
 * und schwingt gegenläufig zum Körper mit.
 */

const FILES = ['head', 'body'] as const;

export function stickerKey(id: string, part: 'head' | 'body') {
  return `ig_${id}_${part}`;
}

export function loadStickerAssets(scene: Phaser.Scene) {
  const base = `${import.meta.env.BASE_URL}assets/chars/`;
  for (const id of Object.keys(STICKERS)) {
    for (const p of FILES) scene.load.image(stickerKey(id, p), `${base}${id}_${p}.png`);
  }
}

export function hasStickers(scene: Phaser.Scene, id: string | undefined): boolean {
  if (!id || !STICKERS[id]) return false;
  return FILES.every(p => scene.textures.exists(stickerKey(id, p)));
}

/**
 * Liefert eine passend herunterskalierte Kopie der Bilddatei (schrittweises Halbieren
 * mit hochwertiger Glättung), damit nichts flimmert, wenn die Figur kleiner als
 * die Datei dargestellt wird.
 */
function scaledTexture(scene: Phaser.Scene, srcKey: string, f: number): string {
  if (f > 0.92) return srcKey;
  const key = `${srcKey}@${Math.round(f * 1000)}`;
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.get(srcKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const tw = Math.max(2, Math.round(src.width * f));
  const th = Math.max(2, Math.round(src.height * f));
  let cur: CanvasImageSource = src;
  let cw = src.width;
  let ch = src.height;
  while (cw / 2 >= tw && ch / 2 >= th) {
    const nw = Math.round(cw / 2);
    const nh = Math.round(ch / 2);
    const c = document.createElement('canvas');
    c.width = nw;
    c.height = nh;
    const x = c.getContext('2d')!;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(cur, 0, 0, nw, nh);
    cur = c;
    cw = nw;
    ch = nh;
  }
  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  const ox = out.getContext('2d')!;
  ox.imageSmoothingEnabled = true;
  ox.imageSmoothingQuality = 'high';
  ox.drawImage(cur, 0, 0, tw, th);
  scene.textures.addCanvas(key, out);
  return key;
}

/** Kleines Kopf-Symbol (z. B. für den Fortschrittsbalken): Textur und Skalierung für `size` logische Pixel Höhe. */
export function stickerHeadIcon(scene: Phaser.Scene, id: string, size: number): { key: string; scale: number } {
  const set = STICKERS[id];
  const f = (size * K) / (set.head.h * set.srcPpp);
  const key = scaledTexture(scene, stickerKey(id, 'head'), f);
  const h = scene.textures.get(key).getSourceImage().height;
  return { key, scale: size / h };
}

export class StickerRig implements RigLike {
  public root: Phaser.GameObjects.Container;
  public pose: Phaser.GameObjects.Container;
  public steps = 0;
  public readonly spec: RigSpec;
  public readonly height: number;

  private headC: Phaser.GameObjects.Container;
  private headImg: Phaser.GameObjects.Image;
  private bodyImg: Phaser.GameObjects.Image;
  /** Höhe des Körper-Schwerpunkts über dem Boden (lokale Einheiten) */
  private hc: number;
  private headBaseY: number;

  private phase = 0;
  private t = 0;
  private flip = 1;
  private sx = 1;
  private sy = 1;
  private ouch = false;
  private lastStepHalf = 0;

  // geglättete Pose
  private pr = 0;
  private px = 0;
  private py = 0;
  private hr = 0;
  private hy = 0;
  private bx = 1;
  private by = 1;

  constructor(scene: Phaser.Scene, spec: RigSpec, x = 0, y = 0) {
    this.spec = spec;
    const set = STICKERS[spec.sticker as string];
    const u = set.gameH / (set.feetY - set.top); // lokale Einheiten pro Titelbild-Pixel
    this.height = set.gameH * spec.scale;
    const cy = set.feetY - 0.46 * (set.feetY - set.top); // Schwerpunkt im Titelbild
    this.hc = (set.feetY - cy) * u;
    this.headBaseY = (set.pivot[1] - cy) * u;

    // Gerätepixel pro Titelbild-Pixel -> passende Texturgröße
    const ppp = K * u * spec.scale;
    const f = ppp / set.srcPpp;

    const bodyKey = scaledTexture(scene, stickerKey(spec.sticker as string, 'body'), f);
    const headKey = scaledTexture(scene, stickerKey(spec.sticker as string, 'head'), f);
    const sBody = scene.textures.get(bodyKey).getSourceImage();
    const sHead = scene.textures.get(headKey).getSourceImage();
    // Texturpixel -> lokale Einheiten (die Textur kann leicht von f abweichen: Rundung)
    const bScaleX = (set.body.w * u) / sBody.width;
    const bScaleY = (set.body.h * u) / sBody.height;
    const hScaleX = (set.head.w * u) / sHead.width;
    const hScaleY = (set.head.h * u) / sHead.height;

    this.root = scene.add.container(x, y);
    this.pose = scene.add.container(0, -this.hc);
    this.root.add(this.pose);

    this.bodyImg = scene.add.image((set.body.x - set.feetX) * u, (set.body.y - cy) * u, bodyKey).setOrigin(0, 0);
    this.bodyImg.setScale(bScaleX, bScaleY);

    this.headC = scene.add.container((set.pivot[0] - set.feetX) * u, (set.pivot[1] - cy) * u);
    this.headImg = scene.add
      .image(0, 0, headKey)
      .setOrigin((set.pivot[0] - set.head.x) / set.head.w, (set.pivot[1] - set.head.y) / set.head.h);
    this.headImg.setScale(hScaleX, hScaleY);
    this.headC.add(this.headImg);
    this.pose.add([this.bodyImg, this.headC]);
    this.applyScale();
  }

  setFlip(f: 1 | -1) {
    this.flip = f;
    this.applyScale();
  }

  setOuch(on: boolean) {
    if (this.ouch === on) return;
    this.ouch = on;
    if (on) {
      this.headImg.setTint(0xff9a9a);
      this.bodyImg.setTint(0xffb0b0);
    } else {
      this.headImg.clearTint();
      this.bodyImg.clearTint();
    }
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
    const hc = this.hc;
    // Ziele: Drehung des Körpers, Position des Körper-Schwerpunkts, Kopfdrehung, Kopfhöhe, Stauchung
    let tPR = 0;
    let tPX = 0;
    let tPY = -hc;
    let tHR = 0;
    let tHY = 0;
    let tBX = 1;
    let tBY = 1;
    let k = 1 - Math.exp(-dt / 45);

    // Drehung um die Füße (statt um den Schwerpunkt): Position folgt dem Kreisbogen
    const aroundFeet = (th: number, lift = 0) => {
      tPR = th;
      tPX = hc * Math.sin(th);
      tPY = -hc * Math.cos(th) - lift;
    };

    switch (mode) {
      case 'run':
      case 'chase': {
        const chase = mode === 'chase';
        this.phase += dt * 0.001 * (chase ? 10 : 14) * cadence;
        const s = Math.sin(this.phase);
        const c = Math.cos(this.phase);
        aroundFeet((chase ? 0.14 : 0.07) + s * 0.11, Math.abs(c) * (chase ? 7 : 5.5));
        tHR = -0.05 - s * 0.09;
        tHY = Math.cos(this.phase * 2) * 1.4;
        const st = (2 * Math.abs(c) - 1) * 0.035;
        tBY = 1 + st;
        tBX = 1 - st * 0.8;
        k = 1 - Math.exp(-dt / 22);
        break;
      }
      case 'jump': {
        if (vy < 0) {
          aroundFeet(0.1);
          tPY = -hc - 2;
          tHR = -0.14;
          tBY = 1.07;
          tBX = 0.94;
        } else {
          aroundFeet(0.2);
          tHR = 0.1;
          tBY = 0.97;
          tBX = 1.03;
        }
        k = 1 - Math.exp(-dt / 60);
        break;
      }
      case 'slide': {
        // Fußvoran-Rutsche: der Körper kippt nach hinten und liegt fast flach
        tPR = -1.22;
        tPX = hc * 0.5;
        tPY = -hc * 0.36;
        tHR = 0.55;
        tBX = 0.82;
        tBY = 0.92;
        k = 1 - Math.exp(-dt / 40);
        break;
      }
      case 'hit': {
        tPR = -0.8;
        tPX = hc * 0.25 + Math.sin(this.t * 0.06) * 1.2;
        tPY = -hc * 0.78;
        tHR = -0.5;
        tBX = 1.04;
        tBY = 0.95;
        k = 1 - Math.exp(-dt / 50);
        break;
      }
      case 'victory': {
        this.phase += dt * 0.001 * 9;
        const s = Math.sin(this.phase);
        aroundFeet(Math.sin(this.phase * 2) * 0.13, Math.abs(s) * 14);
        tHR = -Math.sin(this.phase * 2) * 0.12;
        tHY = -Math.abs(s) * 2;
        const st = (2 * Math.abs(s) - 1) * 0.05;
        tBY = 1 + st;
        tBX = 1 - st * 0.8;
        break;
      }
      case 'point':
      case 'wave': {
        aroundFeet(0.05 + Math.sin(this.t * 0.004) * 0.02, 0);
        tHR = Math.sin(this.t * 0.003) * 0.07;
        tBY = 1 + Math.sin(this.t * 0.004) * 0.015;
        break;
      }
      default: {
        // idle: atmen, Kopf wiegt leicht
        aroundFeet(Math.sin(this.t * 0.0017) * 0.015);
        tHR = Math.sin(this.t * 0.002) * 0.05;
        tHY = Math.sin(this.t * 0.004) * 0.8;
        tBY = 1 + Math.sin(this.t * 0.004) * 0.018;
        tBX = 1 - Math.sin(this.t * 0.004) * 0.012;
      }
    }

    this.pr += (tPR - this.pr) * k;
    this.px += (tPX - this.px) * k;
    this.py += (tPY - this.py) * k;
    this.hr += (tHR - this.hr) * k;
    this.hy += (tHY - this.hy) * k;
    this.bx += (tBX - this.bx) * k;
    this.by += (tBY - this.by) * k;

    this.pose.setPosition(this.px, this.py);
    this.pose.rotation = this.pr;
    this.pose.setScale(this.bx, this.by);
    this.headC.rotation = this.hr;
    this.headC.y = this.headBaseY + this.hy;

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
