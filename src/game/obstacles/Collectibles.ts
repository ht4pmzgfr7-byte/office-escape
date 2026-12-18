import Phaser from 'phaser';
import { GROUND_Y, makeTex, pic } from '../view';
import { hex, rr, shade, sphere } from '../art/draw';

export type ItemType = 'coin' | 'boost';

export interface Item {
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  type: ItemType;
  active: boolean;
  baseY: number;
  phase: number;
}

export function ensureItemTextures(scene: Phaser.Scene) {
    makeTex(scene, 'it_coin', 26, 26, c => {
      sphere(c, 13, 13, 11.5, 11.5, 0xffc61a);
      c.strokeStyle = hex(shade(0xffc61a, -0.35));
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(13, 13, 8.2, 0, Math.PI * 2);
      c.stroke();
      c.font = 'bold 13px Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = hex(shade(0xffc61a, -0.5));
      c.fillText('€', 13.7, 14.2);
      c.fillStyle = '#fff3b0';
      c.fillText('€', 13, 13.4);
    });
    makeTex(scene, 'it_glow', 64, 64, c => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,230,120,0.55)');
      g.addColorStop(1, 'rgba(255,230,120,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
    makeTex(scene, 'it_boost', 40, 44, c => {
      // Dampf
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 2;
      c.lineCap = 'round';
      for (const x of [14, 22, 30]) {
        c.beginPath();
        c.moveTo(x, 10);
        c.quadraticCurveTo(x + 4, 6, x, 1.5);
        c.stroke();
      }
      // Tasse
      const g = c.createLinearGradient(6, 0, 34, 0);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#c9d3e0');
      c.fillStyle = g;
      rr(c, 6, 13, 26, 26, 8);
      c.fill();
      c.strokeStyle = '#e9eef5';
      c.lineWidth = 3.4;
      c.beginPath();
      c.arc(34, 25, 6, -1.3, 1.3);
      c.stroke();
      c.fillStyle = '#5a3820';
      rr(c, 8, 15, 22, 7, 4);
      c.fill();
      // Blitz
      c.fillStyle = '#ffb300';
      c.beginPath();
      c.moveTo(21, 22);
      c.lineTo(13, 31);
      c.lineTo(19, 31);
      c.lineTo(16, 38);
      c.lineTo(27, 28);
      c.lineTo(21, 28);
      c.lineTo(24, 22);
      c.closePath();
      c.fill();
    });
}

/** Münzen ("€") und Espresso-Boost. Alles ohne sichtbare Hitbox. */
export class Collectibles {
  private scene: Phaser.Scene;
  private items: Item[] = [];
  private clock = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    ensureItemTextures(scene);
  }

  spawn(type: ItemType, x: number, y: number) {
    let it = this.items.find(i => !i.active && i.type === type);
    if (!it) {
      const glow = pic(this.scene, x, y, 'it_glow');
      glow.setDepth(24);
      glow.setAlpha(type === 'boost' ? 0.9 : 0.55);
      glow.setScale(type === 'boost' ? 1.1 : 0.55);
      const img = pic(this.scene, x, y, type === 'coin' ? 'it_coin' : 'it_boost');
      img.setDepth(25);
      it = { img, glow, type, active: true, baseY: y, phase: Math.random() * 6 };
      this.items.push(it);
    }
    it.active = true;
    it.baseY = y;
    it.phase = Math.random() * 6;
    it.img.setVisible(true);
    it.glow.setVisible(true);
    it.img.setPosition(x, y);
    it.glow.setPosition(x, y);
    it.img.setAlpha(1);
  }

  /** Hängt eine Münzreihe oder einen Bogen an */
  coinLine(x: number, y: number, count: number, gap = 38): number {
    for (let i = 0; i < count; i++) this.spawn('coin', x + i * gap, y);
    return count;
  }

  coinArc(cx: number, count: number, gap: number, baseY: number, height: number): number {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const y = baseY - Math.sin(t * Math.PI) * height;
      this.spawn('coin', cx + (i - (count - 1) / 2) * gap, y);
    }
    return count;
  }

  update(
    dt: number,
    dx: number,
    player: { x: number; y: number },
    magnet: boolean,
    onCollect: (item: Item) => void
  ) {
    this.clock += dt;
    const s = dt / 1000;
    for (const it of this.items) {
      if (!it.active) continue;
      let x = it.img.x - dx;
      let y = it.img.y;

      if (magnet && it.type === 'coin' && Math.abs(x - player.x) < 260 && x > player.x - 60) {
        const ang = Math.atan2(player.y - y, player.x - x);
        x += Math.cos(ang) * 900 * s;
        y += Math.sin(ang) * 900 * s;
        it.baseY = y;
      } else {
        y = it.baseY + Math.sin(this.clock * 0.005 + it.phase) * 3;
      }

      it.img.setPosition(x, y);
      it.glow.setPosition(x, y);
      if (it.type === 'coin') {
        // Münzen drehen sich (gespielte 3D-Drehung)
        const sx = Math.max(0.18, Math.abs(Math.cos(this.clock * 0.007 + it.phase)));
        it.img.setScale(sx / 2, 0.5);
      } else {
        it.img.setScale(0.5 + Math.sin(this.clock * 0.008) * 0.03);
        it.img.setRotation(Math.sin(this.clock * 0.004) * 0.12);
      }

      if (x < -40) {
        this.deactivate(it);
        continue;
      }

      const r = it.type === 'coin' ? 34 : 44;
      const ddx = x - player.x;
      const ddy = y - player.y;
      if (ddx * ddx + ddy * ddy < r * r) {
        onCollect(it);
        this.deactivate(it);
      }
    }
  }

  deactivate(it: Item) {
    it.active = false;
    it.img.setVisible(false);
    it.glow.setVisible(false);
  }

  reset() {
    this.items.forEach(i => this.deactivate(i));
  }

  groundMid(): number {
    return GROUND_Y - 36;
  }
}
