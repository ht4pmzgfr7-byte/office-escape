import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { AudioSystem } from '../systems/AudioSystem';
import { createTitleLogo } from '../../ui/TitleLogo';
import { go, hideSplash, resetLeaving } from '../../ui/transition';
import { FONT_BOLD, H, K, W, makeTex, setupCamera, txt } from '../view';

/**
 * Intro: Das Titelbild erwacht zum Leben.
 * Der Hamster in der Mitte bekommt rote Augen, die beiden Jungs links und rechts
 * wollen abhauen – und werden zurückgezogen, bis sie auf dem Hintern landen.
 * Danach erscheint der Titel, ein Tipp führt ins Menü.
 *
 * Alle Ebenen stammen aus dem Titelbild (public/assets/intro): Hintergrundplatte,
 * drei Figuren (Kopf und Körper getrennt) und das Banner. Positionen sind in
 * Poster-Pixeln angegeben (Bild 1254 × 1254) und werden auf die Spielhöhe skaliert.
 */

const POSTER = 1254;
const C = POSTER / 2; // Poster-Mitte
const TEX_SCALE = 0.8; // Auflösung der Ebenen-Dateien relativ zum Poster
const P = H / POSTER; // logische Pixel pro Poster-Pixel

export const INTRO_ASSETS = {
  plate: 'plate.jpg',
  banner: 'fig_banner.png',
  leftBody: 'fig_left_body.png',
  leftHead: 'fig_left_head.png',
  mid: 'fig_mid.png',
  rightBody: 'fig_right_body.png',
  rightHead: 'fig_right_head.png'
} as const;

/** Wird von BootScene aufgerufen */
export function loadIntroAssets(scene: Phaser.Scene) {
  const base = `${import.meta.env.BASE_URL}assets/intro/`;
  for (const [k, file] of Object.entries(INTRO_ASSETS)) scene.load.image(`intro_${k}`, base + file);
}

interface Fig {
  c: Phaser.GameObjects.Container;
  head: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Image;
  x0: number;
  y0: number;
  dx: number;
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  hop: number;
  hopSpeed: number;
  hopT: number;
  headRot: number;
  shake: number;
  dizzy: number;
  /** Greifpunkt für den Arm des Hamsters, relativ zum Fußpunkt */
  grab: [number, number];
  dir: -1 | 1;
  /** Schatten-Versatz in x relativ zum Fußpunkt */
  shOff: number;
}

export class IntroScene extends Phaser.Scene {
  private audio!: AudioSystem;
  private stage!: Phaser.GameObjects.Container;
  private L!: Fig;
  private R!: Fig;
  private mid!: Phaser.GameObjects.Container;
  private midShake = 0;
  private midBounce = 0;
  private eyes!: Phaser.GameObjects.Container;
  private eyeGlow = 0;
  private arms!: Phaser.GameObjects.Graphics;
  private armsAlpha = 0;
  private armsRetract = 0;
  private banner!: Phaser.GameObjects.Image;
  private mood!: Phaser.GameObjects.Image;
  private tint!: Phaser.GameObjects.Rectangle;
  private dim!: Phaser.GameObjects.Rectangle;
  private stars: Phaser.GameObjects.Star[] = [];
  private starsAlpha = 0;
  private clock = 0;
  private ready = false;
  private leaving = false;
  private startedAt = 0;
  private title?: Phaser.GameObjects.Container;

  constructor() {
    super(SCENES.INTRO);
  }

  // ------------------------------------------------------------ Koordinaten

  /** Poster-Pixel → Bildschirm (logisch) */
  private sx(x: number) {
    return W / 2 + (x - C) * P;
  }
  private sy(y: number) {
    return H / 2 + (y - C) * P;
  }

  create() {
    // Szenen-Objekte werden bei erneutem Start wiederverwendet: Zustand zurücksetzen
    this.midShake = 0;
    this.midBounce = 0;
    this.eyeGlow = 0;
    this.armsAlpha = 0;
    this.armsRetract = 0;
    this.starsAlpha = 0;
    this.stars = [];
    this.clock = 0;
    this.ready = false;
    this.leaving = false;
    this.title = undefined;
    resetLeaving(this);
    setupCamera(this);
    this.cameras.main.setBackgroundColor('#c4001a');
    this.audio = new AudioSystem(this);
    this.startedAt = this.time.now;

    makeTex(this, 'intro_shadow', 160, 40, c => {
      const g = c.createRadialGradient(80, 20, 2, 80, 20, 80);
      g.addColorStop(0, 'rgba(70,10,0,0.62)');
      g.addColorStop(0.55, 'rgba(70,10,0,0.3)');
      g.addColorStop(1, 'rgba(70,10,0,0)');
      c.save();
      c.scale(1, 0.25);
      c.fillStyle = g;
      c.fillRect(0, 0, 160, 160);
      c.restore();
    });

    this.stage = this.add.container(W / 2, H / 2).setScale(P);

    // Hintergrundplatte (Poster liegt in der Mitte, Rand ist die verlängerte Sonne)
    const plate = this.add.image(0, 0, 'intro_plate').setScale(1 / TEX_SCALE);
    this.stage.add(plate);

    this.banner = this.layer('intro_banner', 532, 20, this.stage);

    // Figuren
    this.L = this.makeFigure('Left', 132, 598, 182, 311, 310, 1096, [335, 620], 305, 1108, 330, -1, [135, -380]);
    this.R = this.makeFigure('Right', 753, 618, 757, 286, 935, 1100, [905, 640], 935, 1112, 330, 1, [-135, -370]);

    // Hamster in der Mitte
    const mx = 608;
    const my = 1182;
    const midShadow = this.add.image(mx - C, 1176 - C, 'intro_shadow').setScale(440 / (160 * K), (440 / (160 * K)) * 0.55);
    this.stage.add(midShadow);
    this.mid = this.add.container(mx - C, my - C);
    this.mid.add(this.layer('intro_mid', 345, 304, undefined, mx, my));
    this.eyes = this.makeEyes(mx, my);
    this.mid.add(this.eyes);
    this.stage.add(this.mid);

    // Zwei Greifarme des Hamsters (werden nur beim Wegrennen sichtbar)
    this.arms = this.add.graphics();
    this.stage.add(this.arms);

    // Stimmung: roter Schimmer und dunkle Ränder, sobald der Hamster böse wird
    this.tint = this.add.rectangle(W / 2, H / 2, W + 4, H + 4, 0xff1100, 1).setDepth(20).setAlpha(0);
    this.mood = this.add.image(W / 2, H / 2, 'vig_dark').setDepth(21).setAlpha(0);
    this.dim = this.add.rectangle(W / 2, H / 2, W + 4, H + 4, 0x12122a, 1).setDepth(40).setAlpha(0);

    // Dizzy-Sterne über den Köpfen (zunächst unsichtbar)
    for (let i = 0; i < 6; i++) {
      const s = this.add.star(0, 0, 5, 3.4, 8, 0xffd23f).setStrokeStyle(1.5, 0x8a5a00).setDepth(52).setAlpha(0);
      this.stars.push(s);
    }

    this.input.on('pointerdown', () => this.onTap());
    this.script();

    // HTML-Startbild erst ausblenden, wenn die Szene gezeichnet wurde (gleiches Bild → nahtlos)
    this.time.delayedCall(90, hideSplash);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.input.off('pointerdown');
    });
  }

  // ------------------------------------------------------------ Aufbau

  /** Ebenen-Bild; Position in Poster-Pixeln, optional relativ zu einem Fußpunkt */
  private layer(key: string, px: number, py: number, parent?: Phaser.GameObjects.Container, ox = C, oy = C) {
    const im = this.add.image(px - ox, py - oy, key).setOrigin(0, 0).setScale(1 / TEX_SCALE);
    if (parent) parent.add(im);
    return im;
  }

  private makeFigure(
    name: 'Left' | 'Right',
    bx: number,
    by: number,
    hx: number,
    hy: number,
    fx: number,
    fy: number,
    neck: [number, number],
    shx: number,
    shy: number,
    shw: number,
    dir: -1 | 1,
    grab: [number, number]
  ): Fig {
    const shadow = this.add.image(shx - C, shy - C, 'intro_shadow').setScale(shw / (160 * K), (shw / (160 * K)) * 0.55);
    this.stage.add(shadow);
    const c = this.add.container(fx - C, fy - C);
    c.add(this.layer(`intro_${name === 'Left' ? 'leftBody' : 'rightBody'}`, bx, by, undefined, fx, fy));
    const head = this.add.container(neck[0] - fx, neck[1] - fy);
    head.add(this.layer(`intro_${name === 'Left' ? 'leftHead' : 'rightHead'}`, hx, hy, undefined, neck[0], neck[1]));
    c.add(head);
    this.stage.add(c);
    return {
      c,
      head,
      shadow,
      x0: fx - C,
      y0: fy - C,
      dx: 0,
      dy: 0,
      rot: 0,
      sx: 1,
      sy: 1,
      hop: 0,
      hopSpeed: 0.03,
      hopT: 0,
      headRot: 0,
      shake: 0,
      dizzy: 0,
      grab,
      dir,
      shOff: shx - fx
    };
  }

  /** Rote, böse Augen samt Brauen – liegen über dem Gesicht des Hamsters */
  private makeEyes(mx: number, my: number) {
    const box = this.add.container(0, 0).setAlpha(0);
    const eye = (cx: number, cy: number, rx: number, ry: number, rot: number) => {
      const e = this.add.container(cx - mx, cy - my).setRotation(rot);
      const glow = this.add.ellipse(0, 0, rx * 4.4, ry * 4.4, 0xff2a00, 0.3).setBlendMode(Phaser.BlendModes.ADD);
      const rim = this.add.ellipse(0, 0, rx * 2.2, ry * 2.2, 0x5a0000, 1);
      const ball = this.add.ellipse(0, 0, rx * 2, ry * 2, 0xff2214, 1);
      const hot = this.add.ellipse(0, -ry * 0.1, rx * 1.25, ry * 1.25, 0xff8a3c, 1);
      const slit = this.add.ellipse(rx * 0.05, 0, rx * 0.36, ry * 1.7, 0x120000, 1);
      const glint = this.add.ellipse(-rx * 0.35, -ry * 0.45, rx * 0.4, ry * 0.4, 0xffffff, 0.9);
      e.add([glow, rim, ball, hot, slit, glint]);
      return e;
    };
    const brow = this.add.graphics();
    brow.lineStyle(11, 0x2b0f06, 1);
    brow.beginPath();
    brow.moveTo(478 - mx, 494 - my);
    brow.lineTo(534 - mx, 517 - my);
    brow.strokePath();
    box.add([eye(509, 522, 21, 18, 0), eye(628, 497, 22, 6.5, -0.2), brow]);
    return box;
  }

  // ------------------------------------------------------------ Ablauf

  private at(ms: number, fn: () => void) {
    this.time.delayedCall(ms, () => {
      if (!this.leaving) fn();
    });
  }

  private script() {
    const L = this.L;
    const R = this.R;
    const figs = [L, R];

    // 1) Der Hamster wird böse
    this.at(1000, () => {
      this.audio.play('growl');
      this.tweens.add({ targets: this.eyes, alpha: 1, duration: 420 });
      this.tweens.add({ targets: this, eyeGlow: 1, duration: 600 });
      this.tweens.add({ targets: this.tint, alpha: 0.16, duration: 500 });
      this.tweens.add({ targets: this.mood, alpha: 1, duration: 700 });
      this.tweens.add({ targets: this, midShake: 1, duration: 300 });
      this.cameras.main.shake(260, 0.003);
    });

    // 2) Die beiden schauen hin – Schreck
    this.at(1750, () => {
      for (const f of figs) {
        this.tweens.add({ targets: f, headRot: -f.dir * 0.2, duration: 240, ease: 'Back.easeOut' });
        this.tweens.add({ targets: f, dy: -16, duration: 150, yoyo: true, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: f, sy: 1.05, sx: 0.97, duration: 150, yoyo: true });
      }
      this.bang(L, 205, 330);
      this.bang(R, 1085, 470);
    });

    // 3) Beide rennen in entgegengesetzte Richtungen los
    this.at(2500, () => {
      this.armsAlpha = 1;
      for (const f of figs) {
        f.hop = 24;
        f.hopSpeed = 0.032;
        this.tweens.add({ targets: f, dx: f.dir * 300, duration: 760, ease: 'Quad.easeIn' });
        this.tweens.add({ targets: f, rot: f.dir * 0.15, sy: 1.06, sx: 0.95, duration: 400, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: f, headRot: f.dir * 0.12, duration: 300 });
      }
      for (let i = 0; i < 7; i++) {
        this.at(2540 + i * 105, () => {
          for (const f of figs) this.puff(f.x0 + f.dx + C, f.y0 + C - 6, 2, 26);
          this.audio.play('step', 0.9 + Math.random() * 0.3);
        });
      }
    });

    // 4) Der Arm ist gestrafft – sie strampeln auf der Stelle
    this.at(3350, () => {
      for (const f of figs) {
        f.hopSpeed = 0.06;
        f.hop = 10;
        f.shake = 1;
      }
      this.audio.play('growl', 1.3);
      this.tweens.add({ targets: this, midShake: 1.8, duration: 200 });
    });

    // 5) Ruck! Zurückgezogen …
    this.at(3950, () => {
      for (const f of figs) {
        f.shake = 0;
        f.hop = 0;
        this.tweens.add({ targets: f, dx: -f.dir * 20, duration: 230, ease: 'Cubic.easeIn' });
        this.tweens.add({ targets: f, rot: -f.dir * 0.42, sx: 1, sy: 1, duration: 230, ease: 'Cubic.easeIn' });
        this.tweens.add({ targets: f, headRot: -f.dir * 0.3, duration: 230 });
      }
      this.audio.play('smash');
    });

    // 6) … und PLUMPS auf den Hintern
    this.at(4200, () => {
      for (const f of figs) {
        this.tweens.add({ targets: f, rot: 0, duration: 420, ease: 'Bounce.easeOut' });
        this.tweens.add({ targets: f, dy: 38, duration: 260, ease: 'Quad.easeIn' });
        this.tweens.add({ targets: f, dx: -f.dir * 6, duration: 300 });
        this.tweens.add({ targets: f, sy: 0.86, sx: 1.1, duration: 120, delay: 190, yoyo: true, repeat: 1 });
        this.tweens.add({ targets: f, headRot: 0, duration: 400, delay: 250 });
        this.puff(f.x0 + f.dx - f.dir * 6 + C, f.y0 + 38 + C - 4, 7, 44);
      }
      this.tweens.add({ targets: this, armsRetract: 1, duration: 180 });
      this.audio.play('land');
      this.at(180, () => this.audio.play('land', 0.8));
      this.cameras.main.shake(180, 0.006);
      this.plopp(L, 190, 990);
      this.plopp(R, 1070, 990);
      for (const f of figs) f.dizzy = 1;
      this.tweens.add({ targets: this, starsAlpha: 1, duration: 250, delay: 200 });
      this.tweens.add({ targets: this, midShake: 1, duration: 200 });
    });

    // 7) Der Hamster freut sich diabolisch
    this.at(4750, () => {
      this.audio.play('growl', 0.8);
      this.tweens.add({ targets: this, midBounce: 1, duration: 200 });
    });

    // 8) Titel
    this.at(5700, () => this.showTitle());
  }

  private showTitle() {
    this.audio.play('smash');
    this.cameras.main.shake(200, 0.008);
    this.tweens.add({ targets: this.dim, alpha: 0.4, duration: 420 });
    // Bild rutscht etwas nach unten, damit der Titel oben Platz hat und die Figuren sichtbar bleiben
    this.tweens.add({ targets: this.stage, y: H / 2 + 62, scale: P * 0.88, duration: 700, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: this, starsAlpha: 0, duration: 300 });
    this.tweens.add({
      targets: this.banner,
      alpha: 0,
      y: this.banner.y - 40,
      duration: 380,
      ease: 'Quad.easeIn'
    });
    const logo = createTitleLogo(this, W / 2, -140, 0.92).setDepth(60);
    this.title = logo;
    this.tweens.add({ targets: logo, y: 104, duration: 760, ease: 'Bounce.easeOut' });
    this.tweens.add({
      targets: logo,
      scale: 0.95,
      duration: 1100,
      delay: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const hint = txt(this, W / 2, H - 58, 'TIPPEN ZUM STARTEN', 30, '#ffffff', {
      fontFamily: FONT_BOLD,
      stroke: '#1a1a2e',
      strokeThickness: 7
    })
      .setOrigin(0.5)
      .setDepth(60)
      .setAlpha(0);
    this.tweens.add({ targets: hint, alpha: 1, duration: 400, delay: 900 });
    this.tweens.add({ targets: hint, scale: 1.08, duration: 620, delay: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.at(900, () => (this.ready = true));
    // Ohne Tipp geht es nach einer Weile von selbst weiter
    this.at(900 + 6500, () => this.leave());
  }

  private onTap() {
    if (this.leaving) return;
    // Anfangs-Tipps (z. B. vom Drehen des Geräts) ignorieren
    if (this.time.now - this.startedAt < 700) return;
    this.audio.play('button_click');
    this.leave();
  }

  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    go(this, SCENES.MENU, undefined, 260);
  }

  // ------------------------------------------------------------ Effekte

  private puff(x: number, y: number, n: number, size: number) {
    for (let i = 0; i < n; i++) {
      const px = this.sx(x) + (Math.random() - 0.5) * size * P * 2.2;
      const py = this.sy(y) + (Math.random() - 0.5) * 8;
      const r = Math.max(3, size * P * (0.3 + Math.random() * 0.35));
      const c = this.add.circle(px, py, r, 0xfff1d0, 0.85).setDepth(30);
      this.tweens.add({
        targets: c,
        x: px + (Math.random() - 0.5) * 60,
        y: py - 10 - Math.random() * 24,
        scale: 1.5 + Math.random() * 0.7,
        alpha: 0,
        duration: 380 + Math.random() * 200,
        ease: 'Quad.easeOut',
        onComplete: () => c.destroy()
      });
    }
  }

  private bang(f: Fig, x: number, y: number) {
    const t = txt(this, this.sx(x), this.sy(y), '!', 68, '#ffffff', {
      fontFamily: FONT_BOLD,
      stroke: '#c0392b',
      strokeThickness: 12
    })
      .setOrigin(0.5)
      .setDepth(53)
      .setScale(0)
      .setAngle(f.dir * 10);
    this.tweens.add({ targets: t, scale: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 18, duration: 300, delay: 650, onComplete: () => t.destroy() });
  }

  private plopp(f: Fig, x: number, y: number) {
    const t = txt(this, this.sx(x), this.sy(y), 'PLOPP!', 34, '#ffd23f', {
      fontFamily: FONT_BOLD,
      stroke: '#2a0d0b',
      strokeThickness: 8
    })
      .setOrigin(0.5)
      .setDepth(53)
      .setScale(0)
      .setAngle(-f.dir * 12);
    this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 26, duration: 420, delay: 700, onComplete: () => t.destroy() });
  }

  // ------------------------------------------------------------ Bild für Bild

  update(_t: number, delta: number) {
    const dt = Math.min(delta, 50);
    this.clock += dt;

    for (const f of [this.L, this.R]) {
      f.hopT += dt * f.hopSpeed;
      const hopY = -Math.abs(Math.sin(f.hopT)) * f.hop;
      const jx = f.shake ? Math.sin(this.clock * 0.09) * 4 : 0;
      const breath = 1 + Math.sin(this.clock * 0.003 + (f.dir > 0 ? 1.4 : 0)) * 0.004;
      f.c.setPosition(f.x0 + f.dx + jx, f.y0 + f.dy + hopY);
      f.c.setRotation(f.rot);
      f.c.setScale(f.sx, f.sy * breath);
      const wob = f.dizzy ? Math.sin(this.clock * 0.008 + f.dir) * 0.1 * f.dizzy : 0;
      f.head.setRotation(f.headRot + wob);
      const air = Math.min(1, -hopY / 30);
      f.shadow.setX(f.x0 + f.dx + f.shOff);
      f.shadow.setAlpha(1 - air * 0.5);
    }

    // Hamster: Zittern (wütend) und diabolisches Wippen
    const m = this.mid;
    const shake = this.midShake > 0 ? Math.sin(this.clock * 0.11) * this.midShake * 0.008 : 0;
    m.setRotation(shake);
    const pulse = 1 + Math.sin(this.clock * 0.012) * 0.006 * this.midBounce;
    m.setScale(1 + Math.sin(this.clock * 0.02) * 0.004 * this.midBounce, pulse);
    this.eyes.setScale(1 + Math.sin(this.clock * 0.01) * 0.04 * this.eyeGlow);

    this.drawArms();
    this.updateStars();
  }

  private drawArms() {
    const g = this.arms;
    g.clear();
    if (this.armsAlpha <= 0.01) return;
    const k = 1 - this.armsRetract;
    const shoulders: Array<[number, number]> = [
      [478, 752],
      [748, 752]
    ];
    [this.L, this.R].forEach((f, i) => {
      const s = shoulders[i];
      const sxp = s[0] - C;
      const syp = s[1] - C;
      // Greifpunkt am (verschobenen, geneigten) Jungen
      const rx = f.grab[0] * f.sx;
      const ry = f.grab[1] * f.sy;
      const cos = Math.cos(f.rot);
      const sin = Math.sin(f.rot);
      let tx = f.c.x + rx * cos - ry * sin;
      let ty = f.c.y + rx * sin + ry * cos;
      // beim Loslassen zieht sich die Hand zur Schulter zurück
      tx = sxp + (tx - sxp) * k;
      ty = syp + (ty - syp) * k;
      const dist = Math.hypot(tx - sxp, ty - syp);
      if (dist < 34 || k < 0.04) return;
      const taut = Math.min(1, dist / 330);
      const sag = (1 - taut) * 46;
      const cxp = (sxp + tx) / 2;
      const cyp = (syp + ty) / 2 + sag + Math.sin(this.clock * 0.05 + i) * (f.shake ? 5 : 0);
      const N = 34;
      const pts: Array<[number, number, number]> = [];
      for (let n = 0; n <= N; n++) {
        const t = n / N;
        // Gummiarm: an der Schulter dick, zur Pfote hin schlanker (gestrafft noch dünner)
        const r = (34 - 15 * t) * (1 - taut * 0.22);
        pts.push([
          (1 - t) * (1 - t) * sxp + 2 * (1 - t) * t * cxp + t * t * tx,
          (1 - t) * (1 - t) * syp + 2 * (1 - t) * t * cyp + t * t * ty,
          r
        ]);
      }
      g.fillStyle(0x2a0d0b, 1);
      for (const p of pts) g.fillCircle(p[0], p[1], p[2] + 6);
      g.fillStyle(0xd8281f, 1);
      for (const p of pts) g.fillCircle(p[0], p[1], p[2]);
      g.fillStyle(0xf0513d, 1);
      for (const p of pts) g.fillCircle(p[0] - p[2] * 0.18, p[1] - p[2] * 0.3, p[2] * 0.55);
      // Bündchen kurz vor der Pfote
      const cuff = pts[N - 4];
      g.fillStyle(0x2a0d0b, 1);
      g.fillCircle(cuff[0], cuff[1], cuff[2] + 8);
      g.fillStyle(0x9c1a14, 1);
      g.fillCircle(cuff[0], cuff[1], cuff[2] + 3);
      // Pfote am Ende
      g.fillStyle(0x2a0d0b, 1);
      g.fillCircle(tx, ty, 30);
      g.fillStyle(0xe8b878, 1);
      g.fillCircle(tx, ty, 24);
      g.fillStyle(0xf7dba8, 1);
      g.fillCircle(tx - 7, ty - 8, 10);
      g.lineStyle(3, 0x8a5a2a, 1);
      const base = i === 0 ? Math.PI : 0;
      for (const a of [-0.6, 0, 0.6]) {
        g.beginPath();
        g.moveTo(tx + Math.cos(a + base) * 8, ty + Math.sin(a + base) * 8);
        g.lineTo(tx + Math.cos(a + base) * 22, ty + Math.sin(a + base) * 22);
        g.strokePath();
      }
    });
  }

  private updateStars() {
    const a = this.starsAlpha;
    const figs = [this.L, this.R];
    this.stars.forEach((s, i) => {
      const f = figs[i % 2];
      const ph = this.clock * 0.006 + (i >> 1) * ((Math.PI * 2) / 3) + (i % 2) * 1.2;
      const hx = this.sx(f.x0 + f.dx + C + (f === this.L ? 25 : -30));
      const hy = this.sy(f.y0 + f.dy + C - (f === this.L ? 805 : 830));
      s.setPosition(hx + Math.cos(ph) * 40, hy + Math.sin(ph) * 11);
      s.setRotation(ph);
      s.setAlpha(a);
    });
  }
}
