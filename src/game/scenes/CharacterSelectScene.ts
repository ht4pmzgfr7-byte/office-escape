import Phaser from 'phaser';
import { SCENES } from './SceneKeys';
import { CHARACTER_ORDER, CHARACTERS, CharacterId } from '../../config/characters';
import { SaveSystem } from '../systems/SaveSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { RigLike } from '../characters/Rig';
import { createRig } from '../characters/createRig';
import { makeButton } from '../../ui/Button';
import { backdrop, cardTexture } from '../../ui/UiArt';
import { fadeIn, go } from '../../ui/transition';
import { FONT_BOLD, H, SAFE, W, marginL, pic, setupCamera, txt } from '../view';

interface SceneData {
  pickOnly?: boolean;
}

interface Card {
  id: CharacterId;
  bg: Phaser.GameObjects.Image;
  cont: Phaser.GameObjects.Container;
  rig: RigLike;
}

const CW = 232;
const CH = 300;

export class CharacterSelectScene extends Phaser.Scene {
  private audio!: AudioSystem;
  private selected: CharacterId = 'flitzer';
  private cards: Card[] = [];
  private pickOnly = false;

  constructor() {
    super(SCENES.CHARACTER_SELECT);
  }

  init(data: SceneData) {
    this.pickOnly = !!data?.pickOnly;
    this.cards = [];
  }

  create() {
    setupCamera(this);
    fadeIn(this);
    this.audio = new AudioSystem(this);
    this.selected = SaveSystem.getSelectedCharacter();
    backdrop(this, 'red');

    txt(this, W / 2, 34, 'CHARAKTER WÄHLEN', 38, '#ffd23f', { fontFamily: FONT_BOLD, stroke: '#2a0f0c', strokeThickness: 7 }).setOrigin(0.5);

    CHARACTER_ORDER.forEach((id, i) => {
      this.cards.push(this.buildCard(id, W / 2 + (i - 1) * 262, 216));
    });
    this.refresh();

    makeButton(this, W / 2, H - Math.max(40, SAFE.b + 36), this.pickOnly ? 'ÜBERNEHMEN' : 'WEITER', () => {
      this.audio.play('button_click');
      SaveSystem.setSelectedCharacter(this.selected);
      if (this.pickOnly) go(this, SCENES.MENU);
      else go(this, SCENES.LEVEL_SELECT);
    }, { width: 300, height: 56, color: 0x2fa84f });

    makeButton(this, marginL(14) + 32, 34, '‹', () => {
      go(this, SCENES.MENU);
    }, { width: 64, height: 50, color: 0x555b73, fontSize: 34 });
  }

  private buildCard(id: CharacterId, x: number, y: number): Card {
    const def = CHARACTERS[id];
    const cont = this.add.container(x, y);
    const bg = pic(this, 0, 0, cardTexture(this, CW, CH, 0x4a1a14, 0x8a3a2a));
    bg.setInteractive({ useHandCursor: true });
    cont.add(bg);

    const floor = this.add.ellipse(0, 50, 130, 16, 0x1a0505, 0.45);
    cont.add(floor);
    const rig = createRig(this, { ...def.rig, scale: def.rig.scale * 1.5 }, 0, 50);
    cont.add(rig.root);

    cont.add(txt(this, 0, -CH / 2 + 24, def.name, 24, '#ffffff', { fontFamily: FONT_BOLD, stroke: '#2a0f0c', strokeThickness: 5 }).setOrigin(0.5));
    cont.add(
      txt(this, 0, 62, def.tagline, 13, '#ffe6c0', { align: 'center', wordWrap: { width: CW - 24 } }).setOrigin(0.5, 0)
    );

    // Werte-Balken
    const stat = (label: string, v: number, yy: number) => {
      cont.add(txt(this, -CW / 2 + 22, yy, label, 12, '#ffd6a0').setOrigin(0, 0.5));
      cont.add(this.add.rectangle(-10, yy, 110, 9, 0x1a0505, 0.85).setStrokeStyle(1.5, 0x2a0f0c).setOrigin(0, 0.5));
      cont.add(this.add.rectangle(-10, yy, 110 * Phaser.Math.Clamp(v, 0.1, 1), 9, def.primaryColor, 1).setOrigin(0, 0.5));
    };
    stat('TEMPO', (def.stats.speedMultiplier - 0.85) / 0.3, 108);
    stat('SPRUNG', (def.stats.jumpMultiplier - 0.92) / 0.2, 130);

    bg.on('pointerup', () => {
      this.audio.play('character_select');
      this.selected = id;
      this.refresh();
    });

    return { id, bg, cont, rig };
  }

  private refresh() {
    this.cards.forEach(card => {
      const sel = card.id === this.selected;
      const def = CHARACTERS[card.id];
      card.bg.setTexture(cardTexture(this, CW, CH, sel ? 0x7a2a1c : 0x4a1a14, sel ? 0xffd23f : def.primaryColor, sel));
      this.tweens.add({ targets: card.cont, scale: sel ? 1.06 : 0.97, duration: 160, ease: 'Back.easeOut' });
    });
  }

  update(_t: number, delta: number) {
    const dt = Math.min(delta, 50);
    this.cards.forEach(c => c.rig.update(dt, c.id === this.selected ? 'run' : 'idle', 0, 0.9));
  }
}
