import Phaser from 'phaser';
import { H, W, makeTex, pic } from '../view';

/**
 * Stimmungslicht über der Szene – alles additiv gemischt und sehr dezent:
 *  - schräge Lichtstrahlen (Sonne durch die Bürofenster), die langsam atmen
 *  - schwebende Staubpartikel, die in den Strahlen aufblitzen
 * Nur Sprites (kein Post-Processing), läuft daher auch auf älteren iPhones flüssig.
 */
export function ensureLightTextures(scene: Phaser.Scene) {
  // Strahl: weiche Kanten seitlich, läuft nach unten aus
  makeTex(scene, 'lt_shaft', 150, 560, c => {
    const gx = c.createLinearGradient(0, 0, 150, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.5, 'rgba(255,255,255,1)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gx;
    c.fillRect(0, 0, 150, 560);
    c.globalCompositeOperation = 'destination-in';
    const gy = c.createLinearGradient(0, 0, 0, 560);
    gy.addColorStop(0, 'rgba(255,255,255,0.95)');
    gy.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    gy.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gy;
    c.fillRect(0, 0, 150, 560);
  });
  makeTex(scene, 'lt_mote', 16, 16, c => {
    const g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 16);
  });
  // Lichtfleck auf dem Boden unter einer Lampe (Ellipse)
  makeTex(scene, 'lt_pool', 240, 60, c => {
    c.save();
    c.translate(120, 30);
    c.scale(1, 0.25);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 120);
    g.addColorStop(0, 'rgba(255,244,200,0.9)');
    g.addColorStop(0.6, 'rgba(255,244,200,0.28)');
    g.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 120, 0, Math.PI * 2);
    c.fill();
    c.restore();
  });
  // Glanz auf dem Boden: oben hell, nach vorn auslaufend
  makeTex(scene, 'lt_floor', 64, 140, c => {
    const g = c.createLinearGradient(0, 0, 0, 140);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.07)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 140);
  });
  // Warmer Farbverlauf für leichte Farbgebung (oben links Sonne, unten kühler Schatten)
  makeTex(scene, 'lt_grade', 64, 64, c => {
    const g = c.createLinearGradient(0, 0, 64, 64);
    g.addColorStop(0, 'rgba(255,214,150,0.12)');
    g.addColorStop(0.45, 'rgba(255,214,150,0)');
    g.addColorStop(1, 'rgba(40,60,140,0.18)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
}

interface Shaft {
  img: Phaser.GameObjects.Image;
  base: number;
  phase: number;
  speed: number;
}
interface Mote {
  img: Phaser.GameObjects.Image;
  vx: number;
  phase: number;
  size: number;
  rise: number;
}

export class Lighting {
  private shafts: Shaft[] = [];
  private motes: Mote[] = [];
  private grade: Phaser.GameObjects.Image;
  private clock = 0;

  constructor(scene: Phaser.Scene, tint = 0xffe3b0, depth = 50) {
    ensureLightTextures(scene);

    const count = Math.max(3, Math.round(W / 330));
    for (let i = 0; i < count; i++) {
      const img = pic(scene, (W / count) * (i + 0.35), -30, 'lt_shaft', 0.5, 0);
      img.setBlendMode(Phaser.BlendModes.ADD);
      img.setTint(tint);
      img.setDepth(depth);
      img.setAngle(-24 + (i % 2) * 6);
      img.setScale(1.5 + (i % 3) * 0.55, 1.05);
      const base = 0.04 + (i % 3) * 0.012;
      img.setAlpha(base);
      this.shafts.push({ img, base, phase: i * 2.1, speed: 0.0004 + i * 0.00008 });
    }

    for (let i = 0; i < 26; i++) {
      const size = 0.12 + Math.random() * 0.34;
      const img = pic(scene, Math.random() * W, 30 + Math.random() * (H - 150), 'lt_mote');
      img.setBlendMode(Phaser.BlendModes.ADD);
      img.setTint(tint);
      img.setDepth(depth + 1);
      img.setScale(size);
      this.motes.push({ img, vx: 6 + Math.random() * 16, phase: Math.random() * 6, size, rise: 3 + Math.random() * 5 });
    }

    // Dezente Farbstimmung über allem (Sonne oben links, kühler Schatten unten rechts)
    this.grade = pic(scene, W / 2, H / 2, 'lt_grade');
    this.grade.setDisplaySize(W, H);
    this.grade.setDepth(depth - 1);
  }

  update(dt: number, worldSpeed: number) {
    this.clock += dt;
    const s = dt / 1000;
    const drift = worldSpeed * 0.05 * s;
    for (const sh of this.shafts) {
      sh.img.x -= drift;
      if (sh.img.x < -220) sh.img.x += W + 440;
      sh.img.setAlpha(sh.base * (0.75 + 0.25 * Math.sin(this.clock * sh.speed * 6 + sh.phase)));
    }
    for (const m of this.motes) {
      m.img.x -= m.vx * s + worldSpeed * 0.1 * s;
      m.img.y += Math.sin(this.clock * 0.0007 + m.phase) * m.rise * s;
      if (m.img.x < -10) {
        m.img.x = W + 10;
        m.img.y = 30 + Math.random() * (H - 150);
      }
      m.img.setAlpha(0.18 + 0.45 * Math.abs(Math.sin(this.clock * 0.0012 + m.phase)));
    }
  }

  destroy() {
    this.shafts.forEach(s => s.img.destroy());
    this.motes.forEach(m => m.img.destroy());
    this.grade.destroy();
    this.shafts = [];
    this.motes = [];
  }
}
