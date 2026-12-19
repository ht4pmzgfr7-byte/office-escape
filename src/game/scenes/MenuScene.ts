import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { BOSS_RIG, CHARACTERS } from '../../config/characters';
import { LEVELS } from '../../config/levels';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { OfficeBackground } from '../systems/Background';
import { Rig } from '../characters/Rig';
import { Lighting } from '../systems/Lighting';
import { makeButton } from '../../ui/Button';
import { fadeIn, go } from '../../ui/transition';
import { GROUND_Y, H, W, FONT_BOLD, marginL, marginR, pic, setupCamera, txt } from '../view';

export class MenuScene extends Phaser.Scene {
  private audio!: AudioSystem;
  private bg!: OfficeBackground;
  private hero!: Rig;
  private boss!: Rig;
  private lighting!: Lighting;

  constructor() {
    super(SCENES.MENU);
  }

  create() {
    setupCamera(this);
    fadeIn(this, 320);
    this.audio = new AudioSystem(this);
    this.bg = new OfficeBackground(this, 'office_basic');
    this.lighting = new Lighting(this, 0xffe6b0, 50);

    // Held läuft, Boss jagt
    const def = CHARACTERS[SaveSystem.getSelectedCharacter()];
    this.hero = new Rig(this, { ...def.rig, scale: def.rig.scale * 1.15 }, 300, GROUND_Y);
    this.hero.root.setDepth(30);
    this.boss = new Rig(this, { ...BOSS_RIG, scale: BOSS_RIG.scale * 1.05 }, 80, GROUND_Y);
    this.boss.root.setDepth(28);
    const sh = pic(this, 80, GROUND_Y + 2, 'ob_shadow').setDepth(3);
    sh.setScale(2.8, 2);
    const sh2 = pic(this, 304, GROUND_Y + 2, 'ob_shadow').setDepth(3);
    sh2.setScale(1, 1);

    pic(this, W / 2, H / 2, 'vig_dark').setDepth(60);

    // Buttons rechts, hinter dem Notch-Bereich; dunkles Panel dahinter bis zum Rand
    const bx = W - marginR(22) - 165;
    const panelL = bx - 205;
    this.add.rectangle((panelL + W) / 2, H / 2, W - panelL, H, 0x0b0b1e, 0.58).setDepth(70);
    this.add.rectangle(panelL, H / 2, 2, H, 0xffffff, 0.14).setDepth(71);
    const L = marginL(28) - 28; // Versatz links (Notch)

    // Logo
    const logo1 = txt(this, 28 + L, 36, 'OFFICE', 84, '#ffd23f', {
      fontFamily: FONT_BOLD,
      stroke: '#1a1a2e',
      strokeThickness: 12,
      shadow: { offsetX: 0, offsetY: 6, color: '#00000066', blur: 0, fill: true }
    })
      .setOrigin(0, 0)
      .setDepth(80);
    const logo2 = txt(this, 34 + L, 118, 'ESCAPE', 84, '#ffffff', {
      fontFamily: FONT_BOLD,
      stroke: '#c0392b',
      strokeThickness: 12,
      shadow: { offsetX: 0, offsetY: 6, color: '#00000066', blur: 0, fill: true }
    })
      .setOrigin(0, 0)
      .setDepth(80);
    logo1.setAngle(-3);
    logo2.setAngle(-3);
    this.tweens.add({ targets: [logo1, logo2], scale: 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    txt(this, 40 + L, 214, 'Nur noch bis zur Tür …', 22, '#ffffff', { stroke: '#1a1a2e', strokeThickness: 5 })
      .setOrigin(0, 0)
      .setDepth(80);

    // Münzen
    pic(this, 46 + L, H - 34, 'it_coin').setDepth(81);
    txt(this, 66 + L, H - 34, String(SaveSystem.getTotalCoins()), 20, '#ffe27a', { stroke: '#1a1a2e', strokeThickness: 4 })
      .setOrigin(0, 0.5)
      .setDepth(81);

    // Buttons
    const next = SaveSystem.getNextLevel(LEVELS.length);
    const play = makeButton(
      this,
      bx,
      150,
      `SPIELEN  ·  LEVEL ${next}`,
      () => {
        this.audio.play('button_click');
        go(this, SCENES.GAME, { levelId: next });
      },
      { width: 330, height: 76, color: 0xff9f1c, fontSize: 25 }
    );
    play.setDepth(90);
    this.tweens.add({ targets: play, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    makeButton(this, bx, 245, 'LEVEL AUSWÄHLEN', () => {
      this.audio.play('button_click');
      go(this, SCENES.LEVEL_SELECT);
    }, { width: 330, height: 56 }).setDepth(90);

    makeButton(this, bx, 320, 'CHARAKTER', () => {
      this.audio.play('button_click');
      go(this, SCENES.CHARACTER_SELECT, { pickOnly: true });
    }, { width: 330, height: 56, color: 0x8e5bd9 }).setDepth(90);

    makeButton(this, bx, 395, 'EINSTELLUNGEN', () => {
      this.audio.play('button_click');
      go(this, SCENES.SETTINGS);
    }, { width: 330, height: 50, color: 0x555b73, fontSize: 18 }).setDepth(90);

    txt(this, W - marginR(12), H - 10, 'Fiktives Büro · Fiktive Charaktere', 11, '#9a9ab8').setOrigin(1, 1).setDepth(90);

    this.audio.startMusic(1);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      AudioSystem.stopMusic();
      this.bg.destroy();
      this.lighting.destroy();
    });
  }

  update(_t: number, delta: number) {
    const dt = Math.min(delta, 50);
    this.bg.update(dt, 150);
    this.lighting.update(dt, 150);
    this.hero.update(dt, 'run', 0, 0.95);
    this.boss.update(dt, 'chase', 0, 0.7);
  }
}
