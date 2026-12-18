import Phaser from 'phaser';
import { BOSS_RIG } from '../../config/characters';
import { Rig } from '../characters/Rig';
import { pic } from '../view';

/**
 * "Der Boss": ein großer, böser Hamster im Anzug, der den Spieler jagt.
 * Je mehr der Spieler stolpert, desto näher kommt er.
 */
export class Boss {
  public rig: Rig;
  public x: number;
  private shadow: Phaser.GameObjects.Image;
  private groundY: number;
  private lastSteps = 0;
  public onStomp: (() => void) | null = null;

  constructor(scene: Phaser.Scene, groundY: number) {
    this.groundY = groundY;
    this.x = -48;
    this.rig = new Rig(scene, BOSS_RIG, this.x, groundY);
    this.rig.root.setDepth(28);
    this.shadow = pic(scene, this.x, groundY + 2, 'ob_shadow', 0.5, 0.5);
    this.shadow.setDepth(3);
    this.shadow.setScale(2.6, 2);
  }

  /** danger: 0 = weit weg, 1 = hat den Spieler */
  update(dt: number, danger: number, playerX: number, caught = false) {
    const target = Phaser.Math.Linear(-48, playerX - 70, Phaser.Math.Clamp(danger, 0, 1));
    const lunging = target > this.x;
    const k = 1 - Math.exp(-dt / (lunging ? 120 : 600));
    this.x += (target - this.x) * k;

    this.rig.update(dt, 'chase', 0, 0.8 + danger * 0.6);
    this.rig.root.setPosition(this.x, this.groundY);
    this.shadow.setPosition(this.x + 10, this.groundY + 2);

    if (this.rig.steps !== this.lastSteps) {
      this.lastSteps = this.rig.steps;
      if (danger > 0.35 && !caught && this.x > -20) this.onStomp?.();
    }
  }

  setVisible(v: boolean) {
    this.rig.root.setVisible(v);
    this.shadow.setVisible(v);
  }

  destroy() {
    this.rig.destroy();
    this.shadow.destroy();
  }
}
