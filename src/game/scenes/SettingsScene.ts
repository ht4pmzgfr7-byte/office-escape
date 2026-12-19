import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { makeButton } from '../../ui/Button';
import { makeToggle } from '../../ui/Toggle';
import { backdrop, glassPanel } from '../../ui/UiArt';
import { fadeIn, go } from '../../ui/transition';
import { FONT_BOLD, H, W, marginL, setupCamera, txt } from '../view';

export class SettingsScene extends Phaser.Scene {
  private audio!: AudioSystem;
  private armedReset = false;

  constructor() {
    super(SCENES.SETTINGS);
  }

  create() {
    setupCamera(this);
    fadeIn(this);
    this.audio = new AudioSystem(this);
    this.armedReset = false;
    backdrop(this, 0x2b2f6b, 0x12122a);

    txt(this, W / 2, 34, 'EINSTELLUNGEN', 38, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#1a1a2e', strokeThickness: 7 }).setOrigin(0.5);

    // Linke Karte: Ton
    const lx = W / 2 - 215;
    glassPanel(this, lx, 190, 400, 208, 0x10143a, 0.5);
    txt(this, lx - 170, 120, 'TON', 15, '#9fb4ff').setOrigin(0, 0.5);
    this.toggleRow(lx, 170, 'Soundeffekte', () => SaveSystem.isSoundEnabled(), v => SaveSystem.setSoundEnabled(v));
    this.toggleRow(lx, 238, 'Musik', () => SaveSystem.isMusicEnabled(), v => SaveSystem.setMusicEnabled(v));

    // Rechte Karte: Über das Spiel
    const rx = W / 2 + 215;
    glassPanel(this, rx, 190, 400, 208, 0x10143a, 0.5);
    txt(this, rx - 170, 120, `ÜBER OFFICE ESCAPE  ·  VERSION ${__APP_VERSION__}`, 15, '#9fb4ff').setOrigin(0, 0.5);
    txt(
      this,
      rx - 170,
      140,
      'Dein Spielstand liegt nur auf diesem Gerät.\nEs werden keine Daten gesammelt oder\nan Dritte übertragen. Alle Figuren und\nOrte sind frei erfunden.',
      14,
      '#d9defa',
      { lineSpacing: 4 }
    ).setOrigin(0, 0);
    txt(this, rx - 170, 262, 'Schriften: Lilita One, Fredoka (SIL OFL)', 11, '#7f86b8').setOrigin(0, 0.5);

    makeButton(this, W / 2, 340, 'FORTSCHRITT ZURÜCKSETZEN', () => {
      if (!this.armedReset) {
        this.armedReset = true;
        txt(this, W / 2, 384, 'Nochmal tippen zum Bestätigen!', 15, '#ff9a9a').setOrigin(0.5);
        return;
      }
      SaveSystem.resetProgress();
      this.audio.play('button_click');
      go(this, SCENES.MENU);
    }, { width: 400, height: 50, color: 0x9c1f1f, fontSize: 18 });

    makeButton(this, marginL(14) + 32, 34, '‹', () => go(this, SCENES.MENU), { width: 64, height: 50, color: 0x555b73, fontSize: 34 });
    void H;
  }

  private toggleRow(cx: number, y: number, label: string, get: () => boolean, set: (v: boolean) => void) {
    txt(this, cx - 170, y, label, 24, '#ffffff').setOrigin(0, 0.5);
    makeToggle(this, cx + 138, y, get(), v => {
      set(v);
      this.audio.play('button_click');
    });
  }
}
