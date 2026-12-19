import Phaser from 'phaser';
import { WORKER_RIGS } from '../../config/characters';
import { Rig, ensureRigTextures } from '../characters/Rig';
import { ensurePropTextures, ensureThemeTextures, FLOOR_TILE_W, FLOOR_Y, TILE_W } from '../art/propArt';
import { K, W, pic } from '../view';
import { ensureLightTextures } from './Lighting';

const snap = (v: number) => Math.round(v * K) / K;

class ScrollLayer {
  private imgs: Phaser.GameObjects.Image[] = [];
  private offset = 0;
  private base = 0;

  constructor(
    scene: Phaser.Scene,
    private keys: string[],
    private tw: number,
    y: number,
    private factor: number,
    depth: number
  ) {
    const count = Math.ceil(W / tw) + 2;
    for (let i = 0; i < count; i++) {
      const im = pic(scene, i * tw, y, keys[i % keys.length], 0, 0);
      im.setDepth(depth);
      this.imgs.push(im);
    }
  }

  update(dx: number) {
    this.offset += dx * this.factor;
    while (this.offset >= this.tw) {
      this.offset -= this.tw;
      this.base++;
    }
    this.imgs.forEach((im, i) => {
      im.x = snap(i * this.tw - this.offset);
      const key = this.keys[(this.base + i) % this.keys.length];
      if (im.texture.key !== key) im.setTexture(key);
    });
  }

  destroy() {
    this.imgs.forEach(i => i.destroy());
  }
}

interface Prop {
  c: Phaser.GameObjects.Container;
  halfW: number;
  rig?: Rig;
  ring?: Phaser.GameObjects.Image;
  tweens: Phaser.Tweens.Tween[];
}

type PropKind = 'desk' | 'wheel' | 'plant' | 'cooler' | 'shelf' | 'cabinet' | 'coffeebar' | 'fridge';

const PROP_BASE_Y = FLOOR_Y + 8;
const PROP_FACTOR = 0.46;

const WEIGHTS: Record<string, Partial<Record<PropKind, number>>> = {
  default: { desk: 46, wheel: 18, plant: 9, cooler: 6, shelf: 9, cabinet: 8 },
  breakroom: { coffeebar: 26, fridge: 14, desk: 16, wheel: 20, plant: 10, cooler: 10 },
  chaos: { desk: 40, wheel: 28, shelf: 10, cabinet: 12, plant: 5, cooler: 5 }
};

/**
 * Lebendiger Büro-Hintergrund:
 *  - Wand mit Fenstern/Postern (langsam)
 *  - Büro-Props mit Hamstern, die am Schreibtisch arbeiten oder im Hamsterrad laufen (mittel)
 *  - Teppichboden (so schnell wie die Welt)
 *  - Hängelampen im Vordergrund
 */
export class OfficeBackground {
  private scene: Phaser.Scene;
  private theme: string;
  private layers: ScrollLayer[] = [];
  private props: Prop[] = [];
  private lamps: Phaser.GameObjects.Image[] = [];
  private lampGlows: { halo: Phaser.GameObjects.Image; pool: Phaser.GameObjects.Image }[] = [];
  private lampSpan = 1260;
  private lampFactor = 1.12;
  private weights: Partial<Record<PropKind, number>>;
  private papers: { img: Phaser.GameObjects.Image; vx: number; ph: number }[] = [];
  private clock = 0;
  private sheen?: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, themeKey: string) {
    this.scene = scene;
    this.theme = themeKey;
    this.weights = WEIGHTS[themeKey] ?? WEIGHTS.default;

    ensurePropTextures(scene);
    ensureLightTextures(scene);
    ensureThemeTextures(scene, themeKey);
    WORKER_RIGS.forEach(s => ensureRigTextures(scene, s));

    const p = `th_${themeKey}_`;
    this.layers.push(new ScrollLayer(scene, [`${p}wallA`, `${p}wallB`, `${p}wallC`, `${p}wallB`], TILE_W, 0, 0.12, 0));
    this.layers.push(new ScrollLayer(scene, [`${p}floor`], FLOOR_TILE_W, FLOOR_Y, 1, 1));

    // Glanz auf dem Boden (additiv, unter den Möbeln)
    const sheen = pic(scene, W / 2, FLOOR_Y, 'lt_floor', 0.5, 0);
    sheen.setDisplaySize(W, 140);
    sheen.setBlendMode(Phaser.BlendModes.ADD);
    sheen.setDepth(1.5);
    this.sheen = sheen;

    // Props vorab auffüllen
    let x = 70;
    while (x < W + 220) {
      const prop = this.spawnProp(x);
      x += prop.halfW * 2 + 40 + Math.random() * 90;
    }

    // Hängelampen (Vordergrund) mit Lichthof an der Birne und Lichtfleck auf dem Boden
    const lampCount = Math.ceil((W + 240) / 420) + 1;
    this.lampSpan = lampCount * 420;
    for (let i = 0; i < lampCount; i++) {
      const lx = 120 + i * 420;
      const l = pic(scene, lx, 0, 'p_lamp', 0.5, 0);
      l.setDepth(45);
      this.lamps.push(l);
      const halo = pic(scene, lx, 68, 'p_glow');
      halo.setBlendMode(Phaser.BlendModes.ADD);
      halo.setTint(0xfff0b8);
      halo.setAlpha(0.34);
      halo.setScale(2.1);
      halo.setDepth(46);
      const pool = pic(scene, lx, FLOOR_Y + 62, 'lt_pool');
      pool.setBlendMode(Phaser.BlendModes.ADD);
      pool.setAlpha(0.22);
      pool.setScale(1.5, 1.2);
      pool.setDepth(1.6);
      this.lampGlows.push({ halo, pool });
    }

    // Chaos-Level: fliegende Papiere
    if (themeKey === 'chaos') {
      for (let i = 0; i < 9; i++) {
        const im = pic(scene, Math.random() * W, 40 + Math.random() * 280, 'ob_papers_sheet');
        im.setDepth(44);
        im.setAlpha(0.8);
        this.papers.push({ img: im, vx: 40 + Math.random() * 60, ph: Math.random() * 6 });
      }
    }
  }

  private pickKind(): PropKind {
    const entries = Object.entries(this.weights) as [PropKind, number][];
    const sum = entries.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * sum;
    for (const [k, w] of entries) {
      r -= w;
      if (r <= 0) return k;
    }
    return 'desk';
  }

  private spawnProp(x: number): Prop {
    const scene = this.scene;
    const kind = this.pickKind();
    const c = scene.add.container(x, PROP_BASE_Y);
    c.setDepth(2);
    const prop: Prop = { c, halfW: 40, tweens: [] };

    const add = (key: string, px: number, py: number, ox = 0.5, oy = 1) => {
      const im = pic(scene, px, py, key, ox, oy);
      c.add(im);
      return im;
    };

    switch (kind) {
      case 'desk': {
        prop.halfW = 88;
        const spec = WORKER_RIGS[Math.floor(Math.random() * WORKER_RIGS.length)];
        add('p_partition', 0, 0);
        add('p_chairback', -38, -34);
        const torso = pic(scene, -26, -66, `${spec.id}_torso`, 24 / 48, 25 / 48);
        torso.setScale(0.4);
        const head = pic(scene, -23, -91, `${spec.id}_head`, 30 / 64, 32 / 58);
        head.setScale(0.4);
        const glow = pic(scene, -12, -88, 'p_glow');
        glow.setTint(0x7fb8ff);
        glow.setAlpha(0.22);
        glow.setScale(0.7);
        const armB = pic(scene, -30, -74, `${spec.id}_arm`, 8 / 16, 3 / 30);
        const armF = pic(scene, -20, -74, `${spec.id}_arm`, 8 / 16, 3 / 30);
        armB.setScale(0.4);
        armF.setScale(0.4);
        armB.setTint(0xb0b0c0);
        armB.rotation = -1.1;
        armF.rotation = -1.1;
        c.add([torso, head, glow, armB, armF]);
        add('p_desk', 0, 0);

        const dur = 120 + Math.random() * 60;
        prop.tweens.push(
          scene.tweens.add({ targets: armF, rotation: -0.8, duration: dur, yoyo: true, repeat: -1 }),
          scene.tweens.add({ targets: armB, rotation: -0.85, duration: dur * 1.25, yoyo: true, repeat: -1, delay: 60 }),
          scene.tweens.add({ targets: head, y: head.y - 1.6, duration: 500 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }),
          scene.tweens.add({ targets: head, rotation: 0.09, duration: 900 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }),
          scene.tweens.add({ targets: glow, alpha: 0.38, duration: 260 + Math.random() * 200, yoyo: true, repeat: -1 })
        );
        break;
      }
      case 'wheel': {
        prop.halfW = 62;
        add('p_wheel_stand', 0, 0);
        const ring = add('p_wheel_ring', 0, -70, 0.5, 0.5);
        prop.ring = ring;
        const spec = WORKER_RIGS[Math.floor(Math.random() * WORKER_RIGS.length)];
        const rig = new Rig(scene, { ...spec, scale: 0.68 }, 0, -20);
        c.add(rig.root);
        prop.rig = rig;
        // Vordere Wandung (leichter Glaseffekt) über dem Hamster
        const gl = add('p_glow', 0, -70, 0.5, 0.5);
        gl.setTint(0xbfe3ff);
        gl.setAlpha(0.12);
        gl.setScale(1.7);
        break;
      }
      case 'plant':
        prop.halfW = 32;
        add('p_plant', 0, 0);
        break;
      case 'cooler':
        prop.halfW = 24;
        add('p_cooler', 0, 0);
        break;
      case 'shelf':
        prop.halfW = 58;
        add('p_shelf', 0, 0);
        break;
      case 'cabinet':
        prop.halfW = 30;
        add('p_cabinet', 0, 0);
        break;
      case 'coffeebar':
        prop.halfW = 58;
        add('p_coffeebar', 0, 0);
        break;
      case 'fridge':
        prop.halfW = 30;
        add('p_fridge', 0, 0);
        break;
    }

    this.props.push(prop);
    return prop;
  }

  update(dt: number, worldSpeed: number) {
    this.clock += dt;
    const dx = (worldSpeed * dt) / 1000;
    this.layers.forEach(l => l.update(dx));

    // Props
    let rightmost = -1e9;
    for (let i = this.props.length - 1; i >= 0; i--) {
      const p = this.props[i];
      p.c.x = snap(p.c.x - dx * PROP_FACTOR);
      if (p.rig) p.rig.update(dt, 'run', 0, 1.5);
      if (p.ring) p.ring.rotation += dt * 0.0032;
      if (p.c.x < -140) {
        p.tweens.forEach(t => t.remove());
        p.rig?.destroy();
        p.c.destroy();
        this.props.splice(i, 1);
        continue;
      }
      rightmost = Math.max(rightmost, p.c.x + p.halfW);
    }
    if (rightmost < W + 200) {
      const kind = this.pickKind();
      void kind;
      const gap = 36 + Math.random() * 110;
      // Position so dass nichts überlappt (Halbbreite wird in spawnProp bestimmt)
      const prop = this.spawnProp(rightmost + gap + 90);
      prop.c.x = rightmost + gap + prop.halfW;
    }

    // Lampen
    this.lamps.forEach((l, i) => {
      l.x -= dx * this.lampFactor;
      if (l.x < -160) l.x += this.lampSpan;
      l.x = snap(l.x);
      const g = this.lampGlows[i];
      g.halo.x = l.x;
      g.pool.x = l.x;
      g.halo.setAlpha(0.3 + 0.04 * Math.sin(this.clock * 0.004 + i * 1.7));
    });

    // Papiere
    const s = dt / 1000;
    this.papers.forEach(p => {
      p.img.x -= (p.vx + worldSpeed * 0.9) * s;
      p.img.y += Math.sin(this.clock * 0.003 + p.ph) * 22 * s + 8 * s;
      p.img.rotation += 1.6 * s;
      if (p.img.x < -30) {
        p.img.x = W + 20 + Math.random() * 200;
        p.img.y = 40 + Math.random() * 260;
      }
      if (p.img.y > 440) p.img.y = 30;
    });
  }

  destroy() {
    this.layers.forEach(l => l.destroy());
    this.props.forEach(p => {
      p.tweens.forEach(t => t.remove());
      p.rig?.destroy();
      p.c.destroy();
    });
    this.props = [];
    this.lamps.forEach(l => l.destroy());
    this.lampGlows.forEach(g => {
      g.halo.destroy();
      g.pool.destroy();
    });
    this.lampGlows = [];
    this.sheen?.destroy();
    this.papers.forEach(p => p.img.destroy());
  }
}
