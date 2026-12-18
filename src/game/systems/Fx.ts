import Phaser from 'phaser';
import { W, H, makeTex, pic, txt } from '../view';

interface Particle {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  ay: number;
  life: number;
  max: number;
  s0: number;
  s1: number;
  vr: number;
  a0: number;
  alive: boolean;
}

export interface BurstOptions {
  speed?: number;
  life?: number;
  gravity?: number;
  s0?: number;
  s1?: number;
  tint?: number;
  angleMin?: number; // Grad
  angleMax?: number;
  rot?: number;
  alpha?: number;
}

/** Leichtgewichtiges Partikelsystem (Bildobjekte mit Pool) + Popups + Speedlines. */
export class Fx {
  private scene: Phaser.Scene;
  private parts: Particle[] = [];
  private depth: number;
  private lines: { img: Phaser.GameObjects.Image; speed: number }[] = [];
  private linesOn = false;
  private lineAlpha = 0;

  constructor(scene: Phaser.Scene, depth = 40) {
    this.scene = scene;
    this.depth = depth;
    makeTex(scene, 'fx_dot', 16, 16, c => {
      const g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 16, 16);
    });
    makeTex(scene, 'fx_star', 22, 22, c => {
      c.fillStyle = '#ffffff';
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const r = i % 2 === 0 ? 10.5 : 3;
        const px = 11 + Math.cos(a) * r;
        const py = 11 + Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
    });
    makeTex(scene, 'fx_conf', 10, 6, c => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 10, 6);
    });
    makeTex(scene, 'fx_line', 90, 3, c => {
      const g = c.createLinearGradient(0, 0, 90, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0.85)');
      c.fillStyle = g;
      c.fillRect(0, 0, 90, 3);
    });

    for (let i = 0; i < 12; i++) {
      const im = pic(scene, Math.random() * W, 40 + Math.random() * (H - 120), 'fx_line', 0, 0.5);
      im.setDepth(35);
      im.setAlpha(0);
      this.lines.push({ img: im, speed: 1.6 + Math.random() * 1.4 });
    }
  }

  private spawn(x: number, y: number, key: string, vx: number, vy: number, ay: number, life: number, s0: number, s1: number, tint: number, vr: number, alpha: number) {
    let p = this.parts.find(q => !q.alive);
    if (!p) {
      if (this.parts.length > 220) return;
      const img = pic(this.scene, x, y, key);
      img.setDepth(this.depth);
      p = { img, vx, vy, ay, life, max: life, s0, s1, vr, a0: alpha, alive: true };
      this.parts.push(p);
    }
    p.alive = true;
    p.vx = vx;
    p.vy = vy;
    p.ay = ay;
    p.life = life;
    p.max = life;
    p.s0 = s0;
    p.s1 = s1;
    p.vr = vr;
    p.a0 = alpha;
    p.img.setTexture(key);
    p.img.setPosition(x, y);
    p.img.setTint(tint);
    p.img.setAlpha(alpha);
    p.img.setRotation(Math.random() * 6);
    p.img.setVisible(true);
  }

  burst(x: number, y: number, count: number, key: string, o: BurstOptions = {}) {
    const speed = o.speed ?? 120;
    const a0 = Phaser.Math.DegToRad(o.angleMin ?? 0);
    const a1 = Phaser.Math.DegToRad(o.angleMax ?? 360);
    for (let i = 0; i < count; i++) {
      const a = a0 + Math.random() * (a1 - a0);
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.spawn(
        x,
        y,
        key,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        o.gravity ?? 0,
        (o.life ?? 500) * (0.7 + Math.random() * 0.6),
        o.s0 ?? 0.8,
        o.s1 ?? 0,
        o.tint ?? 0xffffff,
        (o.rot ?? 0) * (Math.random() - 0.5) * 2,
        o.alpha ?? 1
      );
    }
  }

  dust(x: number, y: number, n = 5, backward = true) {
    this.burst(x, y, n, 'fx_dot', {
      speed: 60,
      life: 380,
      s0: 0.9,
      s1: 1.8,
      tint: 0xd7d2c4,
      angleMin: backward ? 150 : 200,
      angleMax: backward ? 210 : 340,
      alpha: 0.55
    });
  }

  sparkle(x: number, y: number, tint = 0xffd23f) {
    this.burst(x, y, 7, 'fx_star', { speed: 170, life: 420, s0: 0.7, s1: 0, tint, gravity: 260, rot: 8 });
  }

  stars(x: number, y: number) {
    this.burst(x, y, 9, 'fx_star', { speed: 220, life: 650, s0: 0.9, s1: 0.1, tint: 0xffe066, gravity: 500, rot: 10 });
  }

  confetti(x: number, y: number, n = 40) {
    const cols = [0xffd23f, 0xff5d5d, 0x4cc9f0, 0x7bd88f, 0xc77dff];
    for (let i = 0; i < n; i++) {
      const col = cols[i % cols.length];
      this.burst(x, y, 1, 'fx_conf', {
        speed: 380,
        life: 1500,
        gravity: 520,
        s0: 1,
        s1: 0.9,
        tint: col,
        rot: 12,
        angleMin: 200,
        angleMax: 340
      });
    }
  }

  popup(x: number, y: number, text: string, color = '#ffffff', size = 22) {
    const t = txt(this.scene, x, y, text, size, color, {
      stroke: '#00000088',
      strokeThickness: 4
    });
    t.setOrigin(0.5);
    t.setDepth(50);
    this.scene.tweens.add({
      targets: t,
      y: y - 46,
      alpha: 0,
      scale: 1.25,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy()
    });
  }

  setSpeedLines(on: boolean) {
    this.linesOn = on;
  }

  update(dt: number) {
    const s = dt / 1000;
    for (const p of this.parts) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        p.img.setVisible(false);
        continue;
      }
      p.vy += p.ay * s;
      p.img.x += p.vx * s;
      p.img.y += p.vy * s;
      const t = 1 - p.life / p.max;
      const sc = (p.s0 + (p.s1 - p.s0) * t) / 1;
      p.img.setScale(Math.max(0.01, sc) / 2);
      p.img.rotation += p.vr * s;
      p.img.setAlpha(Math.min(1, (1 - t) * 1.6) * p.a0);
    }

    this.lineAlpha += ((this.linesOn ? 0.6 : 0) - this.lineAlpha) * Math.min(1, dt / 150);
    for (const l of this.lines) {
      l.img.setAlpha(this.lineAlpha);
      if (this.lineAlpha > 0.02) {
        l.img.x -= 1500 * l.speed * s;
        if (l.img.x < -100) {
          l.img.x = W + Math.random() * 200;
          l.img.y = 30 + Math.random() * (H - 100);
        }
      }
    }
  }
}
