import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { BOSS_RIG, CHARACTER_ORDER, CHARACTERS, NPC_RIGS, WORKER_RIGS } from '../../config/characters';
import { ensureRigTextures } from '../characters/Rig';
import { ensureObstacleTextures } from '../art/obstacleArt';
import { ensurePropTextures } from '../art/propArt';
import { ensureUiTextures, backdrop } from '../../ui/UiArt';
import { ensureItemTextures } from '../obstacles/Collectibles';
import { ensureLightTextures } from '../systems/Lighting';
import { fadeIn, go } from '../../ui/transition';
import { FONT_BOLD, H, W, setupCamera, txt } from '../view';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create() {
    setupCamera(this);
    // HTML-Startbild ausblenden, sobald das Spiel selbst etwas zeigt
    const splash = document.getElementById('splash');
    if (splash) {
      splash.classList.add('gone');
      window.setTimeout(() => splash.remove(), 500);
    }
    fadeIn(this, 200);
    backdrop(this, 0x2b2f6b, 0x12122a);

    const l1 = txt(this, W / 2, H / 2 - 96, 'OFFICE', 92, '#ffd23f', {
      fontFamily: FONT_BOLD,
      stroke: '#1a1a2e',
      strokeThickness: 13,
      shadow: { offsetX: 0, offsetY: 6, color: '#00000066', blur: 0, fill: true }
    }).setOrigin(0.5);
    const l2 = txt(this, W / 2, H / 2 - 10, 'ESCAPE', 92, '#ffffff', {
      fontFamily: FONT_BOLD,
      stroke: '#c0392b',
      strokeThickness: 13,
      shadow: { offsetX: 0, offsetY: 6, color: '#00000066', blur: 0, fill: true }
    }).setOrigin(0.5);
    l1.setAngle(-3);
    l2.setAngle(-3);

    // Fortschrittsbalken
    const bw = 300;
    const by = H / 2 + 92;
    this.add.rectangle(W / 2, by, bw + 8, 16, 0x000000, 0.45);
    const fill = this.add.rectangle(W / 2 - bw / 2, by, 4, 8, 0xffd23f, 1).setOrigin(0, 0.5);

    // Grafiken werden einmalig prozedural erzeugt – in kleinen Häppchen, damit der Balken läuft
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
        fill.width = bw - 8;
        this.time.delayedCall(120, () => go(this, SCENES.MENU, undefined, 220));
        return;
      }
      steps[i++]();
      fill.width = Math.max(4, ((bw - 8) * i) / steps.length);
      this.time.delayedCall(16, next);
    };
    this.time.delayedCall(80, next);
  }
}
