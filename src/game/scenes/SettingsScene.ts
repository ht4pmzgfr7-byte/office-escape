import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { makeButton } from '../../ui/Button';
import { backdrop } from '../../ui/UiArt';
import { FONT_BOLD, H, W, setupCamera, txt } from '../view';

export class SettingsScene extends Phaser.Scene {
  private audio!: AudioSystem;
  private armedReset = false;

  constructor() {
    super(SCENES.SETTINGS);
  }

  create() {
    setupCamera(this);
    this.audio = new AudioSystem(this);
    this.armedReset = false;
    backdrop(this, 0x2b2f6b, 0x12122a);

    txt(this, W / 2, 40, 'EINSTELLUNGEN', 36, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#1a1a2e', strokeThickness: 7 }).setOrigin(0.5);

    const soundBtn = this.toggleRow(120, 'Sound', () => SaveSystem.isSoundEnabled(), v => SaveSystem.setSoundEnabled(v));
    const musicBtn = this.toggleRow(200, 'Musik', () => SaveSystem.isMusicEnabled(), v => SaveSystem.setMusicEnabled(v));
    void soundBtn;
    void musicBtn;

    const reset = makeButton(this, W / 2, 300, 'FORTSCHRITT ZURÜCKSETZEN', () => {
      if (!this.armedReset) {
        this.armedReset = true;
        txt(this, W / 2, 346, 'Nochmal tippen zum Bestätigen!', 15, '#ff9a9a').setOrigin(0.5);
        return;
      }
      SaveSystem.resetProgress();
      this.audio.play('button_click');
      this.scene.start(SCENES.MENU);
    }, { width: 420, height: 54, color: 0x9c1f1f, fontSize: 20 });
    void reset;

    makeButton(this, W / 2, H - 50, 'ZURÜCK', () => this.scene.start(SCENES.MENU), { width: 260, height: 56 });
  }

  private toggleRow(y: number, label: string, get: () => boolean, set: (v: boolean) => void) {
    txt(this, W / 2 - 200, y, label, 26, '#ffffff').setOrigin(0, 0.5);
    const state = txt(this, W / 2 + 200, y, '', 24, '#ffd23f').setOrigin(1, 0.5);
    const refresh = () => state.setText(get() ? 'AN' : 'AUS');
    refresh();
    return makeButton(this, W / 2 + 60, y, 'UMSCHALTEN', () => {
      set(!get());
      this.audio.play('button_click');
      refresh();
    }, { width: 200, height: 48, fontSize: 18 });
  }
}
