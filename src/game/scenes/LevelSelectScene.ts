import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { LEVELS } from '../../config/levels';
import { THEMES } from '../art/propArt';
import { INK, hex, rr, shade, strokeInk } from '../art/draw';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { makeButton } from '../../ui/Button';
import { backdrop } from '../../ui/UiArt';
import { fadeIn, go } from '../../ui/transition';
import { FONT_BOLD, W, makeTex, marginL, marginR, pic, setupCamera, txt } from '../view';

const CW = 160;
const CH = 160;
const HEAD = 70;

type Theme = (typeof THEMES)[string];

/** Karte mit kleiner Bürokulisse im Kopf (Wand, Fenster, Boden in den Level-Farben) */
function levelCardTexture(scene: Phaser.Scene, theme: Theme, unlocked: boolean): string {
  const key = `lvc_${theme.accent.toString(16)}_${unlocked ? 1 : 0}`;
  makeTex(scene, key, CW + 16, CH + 18, c => {
    const x = 8;
    const y = 6;
    // Schlagschatten
    c.fillStyle = 'rgba(30,5,0,0.45)';
    rr(c, x, y + 7, CW, CH, 18);
    c.fill();
    // Ink-Rand + Farbrand
    c.fillStyle = INK;
    rr(c, x - 2, y - 2, CW + 4, CH + 4, 20);
    c.fill();
    c.fillStyle = unlocked ? hex(theme.accent) : '#6a4a44';
    rr(c, x, y, CW, CH, 18);
    c.fill();

    c.save();
    rr(c, x + 4, y + 4, CW - 8, CH - 8, 14);
    c.clip();
    // Körper (dunkles Braunrot)
    const body = c.createLinearGradient(0, y, 0, y + CH);
    body.addColorStop(0, unlocked ? '#4a1a14' : '#3a2a28');
    body.addColorStop(1, unlocked ? '#2a0f0c' : '#241817');
    c.fillStyle = body;
    c.fillRect(x, y, CW, CH);

    // Kopf: Wand, Fenster, Boden
    const wall = c.createLinearGradient(0, y, 0, y + HEAD);
    if (unlocked) {
      wall.addColorStop(0, hex(theme.wallTop));
      wall.addColorStop(1, hex(theme.wallBot));
    } else {
      wall.addColorStop(0, '#8a7a76');
      wall.addColorStop(1, '#5a4a46');
    }
    c.fillStyle = wall;
    c.fillRect(x, y, CW, HEAD);
    if (unlocked) {
      for (const wx of [x + 18, x + 104]) {
        const sky = c.createLinearGradient(0, y + 12, 0, y + 46);
        sky.addColorStop(0, hex(theme.skyTop));
        sky.addColorStop(1, hex(theme.skyBot));
        c.fillStyle = sky;
        rr(c, wx, y + 12, 38, 34, 3);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.4;
        c.stroke();
        c.fillStyle = INK;
        c.fillRect(wx + 18, y + 12, 2, 34);
      }
      // Schreibtisch-Silhouette
      c.fillStyle = hex(shade(theme.floorB, 0.1));
      rr(c, x + 58, y + 40, 44, 6, 2);
      c.fill();
      strokeInk(c, 1.6);
      c.fillStyle = INK;
      c.fillRect(x + 62, y + 46, 3, 10);
      c.fillRect(x + 95, y + 46, 3, 10);
    }
    c.fillStyle = unlocked ? hex(theme.floorA) : '#5a4a46';
    c.fillRect(x, y + HEAD - 18, CW, 18);
    // Warnstreifen als Fußleiste
    c.save();
    c.beginPath();
    c.rect(x, y + HEAD - 18, CW, 6);
    c.clip();
    c.fillStyle = unlocked ? '#ffc800' : '#8a7a50';
    c.fillRect(x, y + HEAD - 18, CW, 6);
    c.fillStyle = INK;
    for (let sx = x - 8; sx < x + CW + 8; sx += 12) {
      c.beginPath();
      c.moveTo(sx, y + HEAD - 12);
      c.lineTo(sx + 6, y + HEAD - 12);
      c.lineTo(sx + 12, y + HEAD - 18);
      c.lineTo(sx + 6, y + HEAD - 18);
      c.closePath();
      c.fill();
    }
    c.restore();
    // Glanz auf dem Kopf
    const gl = c.createLinearGradient(0, y, 0, y + HEAD);
    gl.addColorStop(0, 'rgba(255,255,255,0.20)');
    gl.addColorStop(0.5, 'rgba(255,255,255,0)');
    c.fillStyle = gl;
    c.fillRect(x, y, CW, HEAD);
    // Trennlinie
    c.fillStyle = INK;
    c.fillRect(x, y + HEAD, CW, 3.5);
    c.restore();
  });
  return key;
}

export class LevelSelectScene extends Phaser.Scene {
  private audio!: AudioSystem;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create() {
    setupCamera(this);
    fadeIn(this);
    this.audio = new AudioSystem(this);
    backdrop(this, 'red');

    txt(this, W / 2, 34, 'LEVEL AUSWÄHLEN', 38, '#ffd23f', { fontFamily: FONT_BOLD, stroke: INK, strokeThickness: 8 }).setOrigin(0.5);
    const rx = W - marginR(18) - 54;
    pic(this, rx - 22, 34, 'it_coin');
    txt(this, rx, 34, String(SaveSystem.getTotalCoins()), 22, '#ffe27a', { stroke: INK, strokeThickness: 5 }).setOrigin(0, 0.5);

    const gx = Math.min(184, (W - 2 * Math.max(marginL(), marginR()) - CW) / 4);
    const gy = CH + 14;
    const top = 70;
    LEVELS.forEach((lvl, i) => {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = W / 2 + (col - 2) * gx;
      const y = top + CH / 2 + row * gy;
      const unlocked = SaveSystem.isLevelUnlocked(lvl.id);
      const theme = THEMES[lvl.background] ?? THEMES.office_basic;
      const cont = this.add.container(x, y);

      const bg = pic(this, 0, 2, levelCardTexture(this, theme, unlocked));
      cont.add(bg);

      if (unlocked) {
        cont.add(
          txt(this, -CW / 2 + 16, -CH / 2 + 8, String(lvl.id), 42, '#ffffff', { fontFamily: FONT_BOLD, stroke: INK, strokeThickness: 8 })
            .setOrigin(0, 0)
        );
        cont.add(
          txt(this, 0, -CH / 2 + HEAD + 7, lvl.subtitle, 13, '#fff1d0', { align: 'center', wordWrap: { width: CW - 22 } }).setOrigin(0.5, 0)
        );
        const stars = SaveSystem.getStars(lvl.id);
        for (let s = 0; s < 3; s++) {
          cont.add(pic(this, (s - 1) * 34, CH / 2 - 34, s < stars ? 'ui_star_on' : 'ui_star_off').setScale(0.6));
        }
        const best = SaveSystem.getBestScore(lvl.id);
        cont.add(
          txt(this, 0, CH / 2 - 11, best > 0 ? `Best ${best}` : 'Neu', 12, best > 0 ? '#ffe27a' : '#ffd6a0').setOrigin(0.5)
        );
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerdown', () => this.tweens.add({ targets: cont, scale: 0.95, duration: 70 }));
        bg.on('pointerout', () => this.tweens.add({ targets: cont, scale: 1, duration: 90 }));
        bg.on('pointerup', () => {
          this.audio.play('button_click');
          go(this, SCENES.GAME, { levelId: lvl.id });
        });
      } else {
        cont.add(pic(this, 0, -CH / 2 + HEAD / 2 - 2, 'ui_lock').setScale(0.8));
        cont.add(txt(this, 0, CH / 2 - 38, `Level ${lvl.id}`, 15, '#c9a79a').setOrigin(0.5));
        cont.add(txt(this, 0, CH / 2 - 16, 'gesperrt', 11, '#a88a80').setOrigin(0.5));
      }

      // Karten springen nacheinander ein
      cont.setScale(0.7).setAlpha(0);
      this.tweens.add({ targets: cont, scale: 1, alpha: 1, duration: 260, delay: 40 + i * 35, ease: 'Back.easeOut' });
    });

    makeButton(this, marginL(14) + 32, 34, '‹', () => go(this, SCENES.MENU), { width: 64, height: 50, color: 0x555b73, fontSize: 34 });
  }
}
