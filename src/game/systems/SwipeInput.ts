import Phaser from 'phaser';
import { K } from '../view';

/**
 * Eingabe wie bei modernen Runnern:
 *  - Jeder Touch/Tap springt SOFORT (kein Warten bis zum Loslassen)
 *  - Wischen nach unten rutscht (wird schon während der Bewegung erkannt)
 * Funktioniert auch mit Maus (Desktop-Test).
 */
export class SwipeInput {
  private scene: Phaser.Scene;
  private startY = 0;
  private startX = 0;
  private active = false;
  private fired = false;

  // Schwelle in Canvas-Pixeln (Canvas ist K-fach aufgelöst)
  private readonly SWIPE_PX = 17 * K;

  public onPress: (() => void) | null = null;
  public onSwipeDown: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    scene.input.on('pointerdown', this.handleDown, this);
    scene.input.on('pointermove', this.handleMove, this);
    scene.input.on('pointerup', this.handleUp, this);
    scene.input.on('pointerupoutside', this.handleUp, this);
  }

  private handleDown(pointer: Phaser.Input.Pointer, over?: Phaser.GameObjects.GameObject[]) {
    if (over && over.length > 0) {
      this.active = false; // Touch auf einem Button
      return;
    }
    this.startX = pointer.x;
    this.startY = pointer.y;
    this.active = true;
    this.fired = false;
    this.onPress?.();
  }

  private handleMove(pointer: Phaser.Input.Pointer) {
    if (!this.active || this.fired || !pointer.isDown) return;
    const dy = pointer.y - this.startY;
    const dx = pointer.x - this.startX;
    if (dy > this.SWIPE_PX && dy > Math.abs(dx) * 1.1) {
      this.fired = true;
      this.onSwipeDown?.();
    }
  }

  private handleUp() {
    this.active = false;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.handleDown, this);
    this.scene.input.off('pointermove', this.handleMove, this);
    this.scene.input.off('pointerup', this.handleUp, this);
    this.scene.input.off('pointerupoutside', this.handleUp, this);
  }
}
