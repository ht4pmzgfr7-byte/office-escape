import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { BOSS_RIG, CHARACTER_ORDER, CHARACTERS, NPC_RIGS, WORKER_RIGS } from '../../config/characters';
import { ensureRigTextures } from '../characters/Rig';
import { ensureObstacleTextures } from '../art/obstacleArt';
import { ensurePropTextures } from '../art/propArt';
import { ensureUiTextures } from '../../ui/UiArt';
import { ensureItemTextures } from '../obstacles/Collectibles';
import { ensureLightTextures } from '../systems/Lighting';
import { go, hideSplash } from '../../ui/transition';
import { setupCamera } from '../view';
import { INTRO_ASSETS, loadIntroAssets } from './IntroScene';
import { loadStickerAssets } from '../characters/StickerRig';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  preload() {
    // Das Titelbild (Hintergrund, Figuren, Banner) wird für das Intro geladen
    loadIntroAssets(this);
    // Die Spielfiguren (Kopf + Körper) kommen ebenfalls aus dem Titelbild
    loadStickerAssets(this);
  }

  create() {
    setupCamera(this);
    this.cameras.main.setBackgroundColor('#c4001a');
    // Während des Ladens zeigt das HTML-Startbild (#splash) das Titelbild;
    // es wird erst ausgeblendet, wenn das Intro dasselbe Bild gezeichnet hat.

    // Grafiken werden einmalig prozedural erzeugt – in kleinen Häppchen, damit die Anzeige flüssig bleibt
    const steps: Array<() => void> = [
      () => ensureUiTextures(this),
      ...CHARACTER_ORDER.map(id => () => ensureRigTextures(this, CHARACTERS[id].rig)),
      () => ensureRigTextures(this, BOSS_RIG),
      () => NPC_RIGS.forEach(s => ensureRigTextures(this, s)),
      () => WORKER_RIGS.forEach(s => ensureRigTextures(this, s)),
      () => ensureItemTextures(this),
      () => ensureObstacleTextures(this),
      () => ensurePropTextures(this),
      () => ensureLightTextures(this)
    ];
    let i = 0;
    const next = () => {
      if (i >= steps.length) {
        this.finish();
        return;
      }
      steps[i++]();
      this.time.delayedCall(8, next);
    };
    this.time.delayedCall(40, next);
  }

  private finish() {
    const ok = Object.keys(INTRO_ASSETS).every(k => this.textures.exists(`intro_${k}`));
    if (ok) {
      this.scene.start(SCENES.INTRO);
      return;
    }
    // Titelbild nicht geladen (z. B. offline beim ersten Start): direkt ins Menü
    hideSplash();
    go(this, SCENES.MENU, undefined, 220);
  }
}
