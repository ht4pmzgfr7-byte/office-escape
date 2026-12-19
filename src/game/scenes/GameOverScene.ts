import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { BOSS_RIG } from '../../config/characters';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { Rig } from '../characters/Rig';
import { makeButton } from '../../ui/Button';
import { backdrop, glassPanel } from '../../ui/UiArt';
import { fadeIn, go } from '../../ui/transition';
import { FONT_BOLD, H, W, marginR, pic, setupCamera, txt } from '../view';

interface GameOverData {
  levelId: number;
  score?: number;
  coins?: number;
  meters?: number;
  isBest?: boolean;
}

export class GameOverScene extends Phaser.Scene {
  private levelId = 1;
  private data$: GameOverData = { levelId: 1 };
  private boss!: Rig;

  constructor() {
    super(SCENES.GAME_OVER);
  }

  init(data: GameOverData) {
    this.data$ = data ?? { levelId: 1 };
    this.levelId = data?.levelId ?? 1;
  }

  create() {
    setupCamera(this);
    fadeIn(this);
    const audio = new AudioSystem(this);
    backdrop(this, 0x4a1219, 0x14060a);
    pic(this, W / 2, H / 2, 'vig_dark').setDepth(60);

    const PW = 560;
    const x = Math.min(W * 0.62, W - marginR(24) - PW / 2);
    const bossX = Math.max(120, (x - PW / 2) / 2 + 10);

    // Der Boss grinst von links
    this.boss = new Rig(this, { ...BOSS_RIG, scale: 3.0 }, bossX, H + 30);
    this.boss.root.setDepth(10);

    glassPanel(this, x, H / 2, PW, H - 26, 0x2a0a10, 0.55).setDepth(15);
    const d = this.data$;

    const title = txt(this, x, 62, 'ERWISCHT!', 66, '#ff6b6b', {
      fontFamily: FONT_BOLD,
      stroke: '#1a0508',
      strokeThickness: 12
    })
      .setOrigin(0.5)
      .setDepth(20);
    title.setScale(0.2);
    this.tweens.add({ targets: title, scale: 1, duration: 420, ease: 'Back.easeOut' });

    txt(this, x, 126, 'Du wurdest beim Arbeitszeitbetrug erwischt\nund musst unbezahlte Überstunden machen.', 17, '#f5d6d6', {
      align: 'center',
      wordWrap: { width: 520 },
      stroke: '#1a0508',
      strokeThickness: 4
    })
      .setOrigin(0.5, 0)
      .setDepth(20);

    // Ergebnis
    const rows: [string, string][] = [
      ['PUNKTE', String(d.score ?? 0)],
      ['MÜNZEN', String(d.coins ?? 0)],
      ['STRECKE', `${d.meters ?? 0} m`]
    ];
    rows.forEach(([label, val], i) => {
      const yy = 206 + i * 34;
      txt(this, x - 150, yy, label, 16, '#d9a5a5').setOrigin(0, 0.5).setDepth(20);
      txt(this, x + 150, yy, val, 24, '#ffffff', { stroke: '#1a0508', strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(20);
    });
    if (d.isBest) {
      const nb = txt(this, x, 322, 'NEUER REKORD!', 22, '#ffd23f', { stroke: '#1a0508', strokeThickness: 5 }).setOrigin(0.5).setDepth(20);
      this.tweens.add({ targets: nb, scale: 1.12, duration: 500, yoyo: true, repeat: -1 });
    } else {
      const best = SaveSystem.getBestScore(this.levelId);
      if (best > 0) txt(this, x, 322, `Rekord: ${best}`, 16, '#d9a5a5').setOrigin(0.5).setDepth(20);
    }

    makeButton(this, x - 105, 398, 'NOCHMAL!', () => {
      audio.play('button_click');
      go(this, SCENES.GAME, { levelId: this.levelId });
    }, { width: 240, height: 64, color: 0xff9f1c, fontSize: 26 }).setDepth(20);

    makeButton(this, x + 105, 398, 'MENÜ', () => {
      go(this, SCENES.MENU);
    }, { width: 160, height: 64, color: 0x555b73, fontSize: 22 }).setDepth(20);
  }

  update(_t: number, delta: number) {
    this.boss.update(Math.min(delta, 50), 'chase', 0, 0.35);
  }
}
