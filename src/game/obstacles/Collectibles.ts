import Phaser from 'phaser';
import { FONT_BOLD, GROUND_Y, K, makeTex, pic } from '../view';
import { hex, rr, shade, sphere } from '../art/draw';
import { COIN_ARC_LIFT, COIN_PICKUP_RADIUS, PLAYER_CENTER_RUN, jumpArc } from '../systems/jumpPath';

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
    // Münze: Randring, geprägte Innenfläche, Glanzbogen und Euro-Zeichen
    makeTex(scene, 'it_coin', 32, 32, c => {
      const gold = 0xffc61a;
      // Außenrand mit diagonalem Verlauf
      const rim = c.createLinearGradient(4, 3, 28, 29);
      rim.addColorStop(0, hex(shade(gold, 0.62)));
      rim.addColorStop(0.5, hex(shade(gold, 0.0)));
      rim.addColorStop(1, hex(shade(gold, -0.55)));
      c.fillStyle = rim;
      c.beginPath();
      c.arc(16, 16, 15, 0, Math.PI * 2);
      c.fill();
      // dünne dunkle Kante außen
      c.strokeStyle = hex(shade(gold, -0.6));
      c.lineWidth = 1;
      c.beginPath();
      c.arc(16, 16, 14.6, 0, Math.PI * 2);
      c.stroke();
      // Innenfläche
      const face = c.createRadialGradient(12, 11, 1, 16, 16, 13);
      face.addColorStop(0, hex(shade(gold, 0.55)));
      face.addColorStop(0.5, hex(shade(gold, 0.12)));
      face.addColorStop(1, hex(shade(gold, -0.18)));
      c.fillStyle = face;
      c.beginPath();
      c.arc(16, 16, 11.6, 0, Math.PI * 2);
      c.fill();
      // Prägering (Schatten unten rechts, Licht oben links)
      c.lineWidth = 1.4;
      c.strokeStyle = hex(shade(gold, -0.45));
      c.beginPath();
      c.arc(16, 16, 11.6, -0.2, Math.PI * 0.95);
      c.stroke();
      c.strokeStyle = 'rgba(255,248,200,0.9)';
      c.beginPath();
      c.arc(16, 16, 11.6, Math.PI * 1.05, Math.PI * 1.8);
      c.stroke();
      // Euro-Zeichen: Schatten, dann helle Fläche
      c.font = `22px ${FONT_BOLD}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = hex(shade(gold, -0.55));
      c.fillText('€', 16.9, 17.6);
      c.fillStyle = '#fff6c4';
      c.fillText('€', 16, 16.7);
      // Glanzpunkt
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath();
      c.ellipse(9.8, 8.4, 3.2, 1.7, -0.7, 0, Math.PI * 2);
      c.fill();
    });
    makeTex(scene, 'it_glow', 64, 64, c => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,226,110,0.7)');
      g.addColorStop(0.5, 'rgba(255,200,60,0.25)');
      g.addColorStop(1, 'rgba(255,200,60,0)');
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

  private groundY: number;

  constructor(scene: Phaser.Scene, groundY: number = GROUND_Y) {
    this.scene = scene;
    this.groundY = groundY;
    ensureItemTextures(scene);
  }

  spawn(type: ItemType, x: number, y: number) {
    let it = this.items.find(i => !i.active && i.type === type);
    if (!it) {
      const glow = pic(this.scene, x, y, 'it_glow');
      glow.setDepth(24);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      glow.setAlpha(type === 'boost' ? 0.9 : 0.5);
      glow.setScale((type === 'boost' ? 2.2 : 1.15) / K);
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

  /**
   * Münzbogen exakt auf der Flugbahn des Spielers: Scheitelpunkt bei apexX.
   * speed = Weltgeschwindigkeit (px/s), jumpMult = Sprungkraft der Figur.
   */
  coinJumpArc(apexX: number, speed: number, jumpMult: number): number {
    const pts = jumpArc(speed, jumpMult);
    for (const p of pts) {
      this.spawn('coin', apexX + p.dx, this.groundY - PLAYER_CENTER_RUN - p.h * COIN_ARC_LIFT);
    }
    return pts.length;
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
        it.img.setScale(sx / K, 1 / K);
        it.glow.setAlpha(0.38 + 0.2 * Math.sin(this.clock * 0.006 + it.phase));
      } else {
        it.img.setScale((1 + Math.sin(this.clock * 0.008) * 0.06) / K);
        it.img.setRotation(Math.sin(this.clock * 0.004) * 0.12);
      }

      if (x < -40) {
        this.deactivate(it);
        continue;
      }

      const r = it.type === 'coin' ? COIN_PICKUP_RADIUS : 46;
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
