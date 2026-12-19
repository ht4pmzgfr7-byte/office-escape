import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { CHARACTERS } from '../../config/characters';
import { LEVELS } from '../../config/levels';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { RigLike } from '../characters/Rig';
import { createRig } from '../characters/createRig';
import { Fx } from '../systems/Fx';
import { makeButton } from '../../ui/Button';
import { backdrop, glassPanel } from '../../ui/UiArt';
import { fadeIn, go } from '../../ui/transition';
import { FONT_BOLD, H, W, marginR, pic, setupCamera, txt } from '../view';

interface VictoryData {
  levelId: number;
  timeMs: number;
  score?: number;
  coins?: number;
  stars?: number;
  isBest?: boolean;
}

export class VictoryScene extends Phaser.Scene {
  private v: VictoryData = { levelId: 1, timeMs: 0 };
  private hero!: RigLike;
  private fx!: Fx;

  constructor() {
    super(SCENES.VICTORY);
  }

  init(data: VictoryData) {
    this.v = data ?? { levelId: 1, timeMs: 0 };
  }

  create() {
    setupCamera(this);
    fadeIn(this);
    const audio = new AudioSystem(this);
    backdrop(this, 'gold');
    pic(this, W / 2, H / 2, 'vig_dark').setDepth(60);
    this.fx = new Fx(this, 40);

    const PW = 540;
    const x = Math.min(W * 0.62, W - marginR(24) - PW / 2);
    const heroX = Math.max(120, (x - PW / 2) / 2 + 10);
    const def = CHARACTERS[SaveSystem.getSelectedCharacter()];
    this.hero = createRig(this, { ...def.rig, scale: def.rig.scale * 2.5 }, heroX, H - 40);
    this.hero.root.setDepth(10);

    glassPanel(this, x, H / 2, PW, H - 26, 0x2a1405, 0.55).setDepth(15);
    const v = this.v;

    const title = txt(this, x, 56, 'GESCHAFFT!', 60, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#2a0f0c', strokeThickness: 11 })
      .setOrigin(0.5)
      .setDepth(20);
    title.setScale(0.2);
    this.tweens.add({ targets: title, scale: 1, duration: 420, ease: 'Back.easeOut' });
    txt(this, x, 108, `Level ${v.levelId} · Feierabend!`, 20, '#fff1d0', { stroke: '#2a0f0c', strokeThickness: 4 }).setOrigin(0.5).setDepth(20);

    // Sterne
    const stars = v.stars ?? 1;
    for (let i = 0; i < 3; i++) {
      const s = pic(this, x + (i - 1) * 78, 172, i < stars ? 'ui_star_on' : 'ui_star_off').setDepth(20);
      s.setScale(0);
      this.tweens.add({
        targets: s,
        scale: 1.4,
        duration: 380,
        delay: 450 + i * 330,
        ease: 'Back.easeOut',
        onStart: () => {
          if (i < stars) {
            audio.play('coin', 1 + i * 0.25);
            this.fx.sparkle(s.x, s.y);
          }
        }
      });
    }

    const rows: [string, string][] = [
      ['PUNKTE', String(v.score ?? 0)],
      ['MÜNZEN', String(v.coins ?? 0)],
      ['ZEIT', `${(v.timeMs / 1000).toFixed(1)} s`]
    ];
    rows.forEach(([label, val], i) => {
      const yy = 244 + i * 32;
      txt(this, x - 150, yy, label, 16, '#ffd6a0').setOrigin(0, 0.5).setDepth(20);
      txt(this, x + 150, yy, val, 24, '#ffffff', { stroke: '#2a0f0c', strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(20);
    });
    if (v.isBest) {
      const nb = txt(this, x, 352, 'NEUER REKORD!', 20, '#ffd23f', { stroke: '#2a0f0c', strokeThickness: 5 }).setOrigin(0.5).setDepth(20);
      this.tweens.add({ targets: nb, scale: 1.12, duration: 500, yoyo: true, repeat: -1 });
    }

    const hasNext = v.levelId < LEVELS.length;
    if (hasNext) {
      makeButton(this, x - 125, 412, 'NÄCHSTES LEVEL', () => {
        audio.play('button_click');
        go(this, SCENES.GAME, { levelId: v.levelId + 1 });
      }, { width: 236, height: 58, color: 0xff9f1c, fontSize: 20 }).setDepth(20);
    } else {
      txt(this, x - 125, 412, 'Du hast das Büro\nendgültig verlassen!', 16, '#fff1d0', { align: 'center' }).setOrigin(0.5).setDepth(20);
    }
    makeButton(this, x + 70, 412, 'LEVELS', () => go(this, SCENES.LEVEL_SELECT), {
      width: 140,
      height: 58,
      color: 0x2f6fed,
      fontSize: 20
    }).setDepth(20);
    makeButton(this, x + 192, 412, 'MENÜ', () => go(this, SCENES.MENU), {
      width: 100,
      height: 58,
      color: 0x555b73,
      fontSize: 18
    }).setDepth(20);

    this.time.delayedCall(250, () => this.fx.confetti(this.hero.root.x + 40, 120, 60));
    this.time.delayedCall(1400, () => this.fx.confetti(x, 40, 50));
  }

  update(_t: number, delta: number) {
    const dt = Math.min(delta, 50);
    this.hero.update(dt, 'victory');
    this.fx.update(dt);
  }
}
