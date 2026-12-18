import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { CHARACTERS } from '../../config/characters';
import { LEVELS } from '../../config/levels';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { Rig } from '../characters/Rig';
import { Fx } from '../systems/Fx';
import { makeButton } from '../../ui/Button';
import { backdrop } from '../../ui/UiArt';
import { FONT_BOLD, H, W, pic, setupCamera, txt } from '../view';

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
  private hero!: Rig;
  private fx!: Fx;

  constructor() {
    super(SCENES.VICTORY);
  }

  init(data: VictoryData) {
    this.v = data ?? { levelId: 1, timeMs: 0 };
  }

  create() {
    setupCamera(this);
    const audio = new AudioSystem(this);
    backdrop(this, 0x1f7a4a, 0x0d2f23);
    pic(this, W / 2, H / 2, 'vig_dark').setDepth(60);
    this.fx = new Fx(this, 40);

    const def = CHARACTERS[SaveSystem.getSelectedCharacter()];
    this.hero = new Rig(this, { ...def.rig, scale: def.rig.scale * 2.0 }, 190, H - 40);
    this.hero.root.setDepth(10);

    const x = W * 0.62;
    const v = this.v;

    const title = txt(this, x, 48, 'GESCHAFFT!', 62, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#0a2a1c', strokeThickness: 11 })
      .setOrigin(0.5)
      .setDepth(20);
    title.setScale(0.2);
    this.tweens.add({ targets: title, scale: 1, duration: 420, ease: 'Back.easeOut' });
    txt(this, x, 100, `Level ${v.levelId} · Feierabend!`, 20, '#d8ffe8', { stroke: '#0a2a1c', strokeThickness: 4 }).setOrigin(0.5).setDepth(20);

    // Sterne
    const stars = v.stars ?? 1;
    for (let i = 0; i < 3; i++) {
      const s = pic(this, x + (i - 1) * 78, 164, i < stars ? 'ui_star_on' : 'ui_star_off').setDepth(20);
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
      const yy = 232 + i * 32;
      txt(this, x - 130, yy, label, 16, '#9fe3bd').setOrigin(0, 0.5).setDepth(20);
      txt(this, x + 130, yy, val, 24, '#ffffff', { stroke: '#0a2a1c', strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(20);
    });
    if (v.isBest) {
      const nb = txt(this, x, 338, 'NEUER REKORD!', 20, '#ffd23f', { stroke: '#0a2a1c', strokeThickness: 5 }).setOrigin(0.5).setDepth(20);
      this.tweens.add({ targets: nb, scale: 1.12, duration: 500, yoyo: true, repeat: -1 });
    }

    const hasNext = v.levelId < LEVELS.length;
    if (hasNext) {
      makeButton(this, x - 90, 410, 'NÄCHSTES LEVEL', () => {
        audio.play('button_click');
        this.scene.start(SCENES.GAME, { levelId: v.levelId + 1 });
      }, { width: 270, height: 60, color: 0xff9f1c, fontSize: 22 }).setDepth(20);
    } else {
      txt(this, x - 90, 410, 'Du hast das Büro endgültig verlassen!', 16, '#d8ffe8', { wordWrap: { width: 260 }, align: 'center' }).setOrigin(0.5).setDepth(20);
    }
    makeButton(this, x + 118, 410, 'LEVELS', () => this.scene.start(SCENES.LEVEL_SELECT), {
      width: 120,
      height: 60,
      color: 0x2f6fed,
      fontSize: 20
    }).setDepth(20);
    makeButton(this, x + 214, 410, 'MENÜ', () => this.scene.start(SCENES.MENU), {
      width: 80,
      height: 60,
      color: 0x555b73,
      fontSize: 16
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
