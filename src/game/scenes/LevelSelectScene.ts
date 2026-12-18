import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { LEVELS } from '../../config/levels';
import { THEMES } from '../art/propArt';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { makeButton } from '../../ui/Button';
import { backdrop, cardTexture } from '../../ui/UiArt';
import { FONT_BOLD, H, W, pic, setupCamera, txt } from '../view';

export class LevelSelectScene extends Phaser.Scene {
  private audio!: AudioSystem;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create() {
    setupCamera(this);
    this.audio = new AudioSystem(this);
    backdrop(this, 0x2b2f6b, 0x12122a);

    txt(this, W / 2, 36, 'LEVEL AUSWÄHLEN', 36, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#1a1a2e', strokeThickness: 7 }).setOrigin(0.5);
    pic(this, W - 120, 36, 'it_coin');
    txt(this, W - 100, 36, String(SaveSystem.getTotalCoins()), 20, '#ffe27a').setOrigin(0, 0.5);

    const cw = 160;
    const ch = 168;
    const gx = 184;
    const gy = 188;
    LEVELS.forEach((lvl, i) => {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = W / 2 + (col - 2) * gx;
      const y = 150 + row * gy + 46;
      const unlocked = SaveSystem.isLevelUnlocked(lvl.id);
      const theme = THEMES[lvl.background] ?? THEMES.office_basic;
      const cont = this.add.container(x, y);

      const key = cardTexture(this, cw, ch, unlocked ? shade2(theme.floorA) : 0x2a2d45, unlocked ? theme.accent : 0x3a3e5c);
      const bg = pic(this, 0, 0, key);
      cont.add(bg);

      if (unlocked) {
        cont.add(txt(this, 0, -52, String(lvl.id), 46, '#ffffff', { fontFamily: FONT_BOLD, stroke: '#00000066', strokeThickness: 6 }).setOrigin(0.5));
        cont.add(
          txt(this, 0, -8, lvl.subtitle, 12, '#e8ecff', { align: 'center', wordWrap: { width: cw - 20 } }).setOrigin(0.5, 0)
        );
        const stars = SaveSystem.getStars(lvl.id);
        for (let s = 0; s < 3; s++) {
          cont.add(pic(this, (s - 1) * 30, 50, s < stars ? 'ui_star_on' : 'ui_star_off').setScale(0.55));
        }
        const best = SaveSystem.getBestScore(lvl.id);
        if (best > 0) cont.add(txt(this, 0, 72, `Best: ${best}`, 12, '#ffe27a').setOrigin(0.5));
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerup', () => {
          this.audio.play('button_click');
          this.scene.start(SCENES.GAME, { levelId: lvl.id });
        });
      } else {
        cont.add(pic(this, 0, -6, 'ui_lock').setScale(0.7));
        cont.add(txt(this, 0, 44, `Level ${lvl.id}`, 14, '#8a8fb0').setOrigin(0.5));
      }
    });

    makeButton(this, 64, 38, '‹', () => this.scene.start(SCENES.MENU), { width: 64, height: 50, color: 0x555b73, fontSize: 34 });
  }
}

function shade2(c: number): number {
  const r = ((c >> 16) & 255) * 0.85;
  const g = ((c >> 8) & 255) * 0.85;
  const b = (c & 255) * 0.85;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

void H;
