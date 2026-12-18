import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { BOSS_RIG, CHARACTER_ORDER, CHARACTERS, NPC_RIGS, WORKER_RIGS } from '../../config/characters';
import { ensureRigTextures } from '../characters/Rig';
import { ensureObstacleTextures } from '../art/obstacleArt';
import { ensurePropTextures } from '../art/propArt';
import { ensureUiTextures } from '../../ui/UiArt';
import { ensureItemTextures } from '../obstacles/Collectibles';
import { H, W, setupCamera, txt } from '../view';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create() {
    setupCamera(this);
    txt(this, W / 2, H / 2, 'OFFICE ESCAPE wird geladen …', 26, '#ffd23f').setOrigin(0.5);

    // Grafiken werden einmalig prozedural erzeugt (kurz warten, damit der Ladetext erscheint)
    this.time.delayedCall(80, () => {
      ensureUiTextures(this);
      CHARACTER_ORDER.forEach(id => ensureRigTextures(this, CHARACTERS[id].rig));
      ensureRigTextures(this, BOSS_RIG);
      NPC_RIGS.forEach(s => ensureRigTextures(this, s));
      WORKER_RIGS.forEach(s => ensureRigTextures(this, s));
      ensureItemTextures(this);
      ensureObstacleTextures(this);
      ensurePropTextures(this);
      this.scene.start(SCENES.MENU);
    });
  }
}
