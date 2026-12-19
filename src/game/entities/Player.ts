import Phaser from 'phaser';
import { CharacterDefinition } from '../../config/characters';
import { RigLike, RigMode } from '../characters/Rig';
import { createRig } from '../characters/createRig';
import { pic } from '../view';
import {
  JUMP_GRAVITY_DOWN as GRAVITY_DOWN,
  JUMP_GRAVITY_UP as GRAVITY_UP,
  JUMP_VELOCITY,
  PLAYER_CENTER_RUN,
  PLAYER_CENTER_SLIDE
} from '../systems/jumpPath';

export type PlayerState = 'run' | 'jump' | 'slide' | 'hit' | 'victory';

// Sprung-Feeling: schneller Aufstieg, noch schnellerer Fall (snappy, wie bei
// Geometry Dash / Subway Surfers), dazu Eingabe-Puffer und Squash & Stretch.
// Die Physikwerte stehen in systems/jumpPath.ts (auch für die Münzbögen).
const SLIDE_MS = 640;
const BUFFER_MS = 150;
const HIT_MS = 420;
const INVULN_MS = 1700;

export class Player {
  public rig: RigLike;
  public shadow: Phaser.GameObjects.Image;
  public x: number;
  public y: number;
  public vy = 0;
  public state: PlayerState = 'run';
  public cadence = 1;
  public invulnerableMs = 0;
  public boostFlash = false;

  public onJump: (() => void) | null = null;
  public onLand: ((impact: number) => void) | null = null;
  public onSlide: (() => void) | null = null;

  private groundY: number;
  private def: CharacterDefinition;
  private jumpBuffer = 0;
  private slideQueued = false;
  private slideTimer = 0;
  private hitTimer = 0;
  private dead = false;
  private lastJumpAt = -9999;
  private clock = 0;

  constructor(scene: Phaser.Scene, x: number, groundY: number, def: CharacterDefinition) {
    this.x = x;
    this.y = groundY;
    this.groundY = groundY;
    this.def = def;

    this.shadow = pic(scene, x, groundY, 'ob_shadow', 0.5, 0.5);
    this.shadow.setDepth(4);
    this.shadow.setScale(0.9, 1);

    this.rig = createRig(scene, { ...def.rig, scale: def.rig.scale * 1.12 }, x, groundY);
    this.rig.root.setDepth(30);
  }

  get onGround(): boolean {
    return this.y >= this.groundY - 0.5;
  }

  /** Antippen / Wischen nach oben */
  jump(): boolean {
    if (this.dead || this.state === 'victory') return false;
    if (this.state === 'hit') {
      this.jumpBuffer = BUFFER_MS;
      return false;
    }
    if (this.onGround) {
      this.startJump();
      return true;
    }
    this.jumpBuffer = BUFFER_MS; // kurz vor der Landung gedrückt -> springt sofort nach Landung
    return false;
  }

  private startJump() {
    if (this.state === 'slide') this.endSlide();
    this.state = 'jump';
    this.vy = -JUMP_VELOCITY * this.def.stats.jumpMultiplier;
    this.y -= 1;
    this.slideQueued = false;
    this.lastJumpAt = this.clock;
    this.rig.squash(0.8, 1.25);
    this.onJump?.();
  }

  /** Wischen nach unten: rutschen. In der Luft = schneller Sturz + Rutschen bei Landung. */
  slide() {
    if (this.dead || this.state === 'victory' || this.state === 'hit') return;
    if (this.state === 'jump' || !this.onGround) {
      this.vy = Math.max(this.vy, 1100);
      this.slideQueued = true;
      return;
    }
    this.startSlide();
  }

  private startSlide() {
    this.state = 'slide';
    this.slideTimer = SLIDE_MS;
    this.slideQueued = false;
    this.rig.squash(1.1, 0.9);
    this.onSlide?.();
  }

  private endSlide() {
    if (this.state === 'slide') this.state = 'run';
  }

  /** Wurde durch denselben Finger-Druck gerade gesprungen? Dann Sprung zurücknehmen (Wischen nach unten). */
  cancelRecentJump(): boolean {
    if (this.state === 'jump' && this.clock - this.lastJumpAt < 170) {
      this.y = this.groundY;
      this.vy = 0;
      this.state = 'run';
      this.rig.squash(1, 1);
      return true;
    }
    return false;
  }

  /** Stolpern: kurz hinfallen, dann mit Schutzzeit weiterlaufen */
  hurt() {
    if (this.dead) return;
    this.state = 'hit';
    this.hitTimer = HIT_MS;
    this.invulnerableMs = INVULN_MS;
    this.y = this.groundY;
    this.vy = 0;
    this.slideQueued = false;
    this.rig.setOuch(true);
    this.rig.squash(1.2, 0.85);
  }

  setDead() {
    this.dead = true;
    this.state = 'hit';
    this.hitTimer = Infinity;
    this.rig.setOuch(true);
  }

  victory() {
    this.dead = true;
    this.state = 'victory';
    this.rig.setOuch(false);
  }

  isDead(): boolean {
    return this.dead;
  }

  update(dt: number) {
    this.clock += dt;
    const s = dt / 1000;

    if (this.invulnerableMs > 0) this.invulnerableMs -= dt;
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;

    if (this.state === 'jump') {
      this.vy += (this.vy < 0 ? GRAVITY_UP : GRAVITY_DOWN) * s;
      this.y += this.vy * s;
      if (this.y >= this.groundY) {
        const impact = this.vy;
        this.y = this.groundY;
        this.vy = 0;
        this.state = 'run';
        this.rig.squash(1.25, 0.78);
        this.onLand?.(impact);
        if (this.slideQueued) {
          this.startSlide();
        } else if (this.jumpBuffer > 0) {
          this.jumpBuffer = 0;
          this.startJump();
        }
      }
    } else if (this.state === 'slide') {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.endSlide();
    } else if (this.state === 'hit' && !this.dead) {
      this.hitTimer -= dt;
      if (this.hitTimer <= 0) {
        this.state = 'run';
        this.rig.setOuch(false);
        if (this.jumpBuffer > 0) {
          this.jumpBuffer = 0;
          this.startJump();
        }
      }
    }

    const mode: RigMode =
      this.state === 'jump' ? 'jump' : this.state === 'slide' ? 'slide' : this.state === 'hit' ? 'hit' : this.state === 'victory' ? 'victory' : 'run';
    this.rig.update(dt, mode, this.vy, this.cadence);
    this.rig.root.setPosition(this.x, this.y);

    // Blinken während der Schutzzeit
    if (this.invulnerableMs > 0 && !this.dead && !this.boostFlash) {
      this.rig.root.setAlpha(Math.floor(this.clock / 90) % 2 === 0 ? 0.35 : 1);
    } else {
      this.rig.root.setAlpha(1);
    }

    // Schatten schrumpft mit der Höhe
    const h = this.groundY - this.y;
    const sc = Math.max(0.45, 1 - h / 300);
    this.shadow.setPosition(this.x + 4, this.groundY + 2);
    this.shadow.setScale(0.95 * sc, sc);
    this.shadow.setAlpha(0.5 + 0.5 * sc);
  }

  /** Unsichtbare, verzeihende Kollisionsform */
  getBounds(): Phaser.Geom.Rectangle {
    if (this.state === 'slide') {
      return new Phaser.Geom.Rectangle(this.x - 24, this.y - 22, 46, 22);
    }
    return new Phaser.Geom.Rectangle(this.x - 11, this.y - 48, 22, 48);
  }

  /** Brust-/Mittelpunkt (für Münzen-Einsammeln) */
  getCenter(): { x: number; y: number } {
    if (this.state === 'slide') return { x: this.x, y: this.y - PLAYER_CENTER_SLIDE };
    return { x: this.x, y: this.y - PLAYER_CENTER_RUN };
  }

  destroy() {
    this.rig.destroy();
    this.shadow.destroy();
  }
}
