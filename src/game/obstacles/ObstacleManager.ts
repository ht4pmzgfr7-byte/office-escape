import Phaser from 'phaser';
import { ObstacleType } from '../../config/levels';
import { NPC_RIGS } from '../../config/characters';
import { OBSTACLE_VISUALS, ObstacleVisual } from '../../config/obstacles';
import { ensureObstacleTextures } from '../art/obstacleArt';
import { Rig, RigMode } from '../characters/Rig';
import { pic } from '../view';

export { OBSTACLE_VISUALS };
export type { ObstacleVisual };

export interface ActiveObstacle {
  container: Phaser.GameObjects.Container;
  type: ObstacleType;
  visual: ObstacleVisual;
  active: boolean;
  smashing: boolean;
  rig?: Rig;
  rigMode: RigMode;
  /** Geringster vertikaler Abstand zum Spieler beim Überqueren (für "Knapp!") */
  minClear: number;
  passed: boolean;
  spoke: boolean;
}

const DEPTH = 20;

/**
 * Verwaltet Hindernisse mit Object Pooling. Die Hindernisse haben
 * bewusst KEINE sichtbare Hitbox-Umrandung – die Kollisionsform ist
 * unsichtbar und etwas kleiner als die Grafik (fair und verzeihend).
 */
export class ObstacleManager {
  private scene: Phaser.Scene;
  private pool: ActiveObstacle[] = [];
  private groundY: number;
  private npcCounter = 0;

  constructor(scene: Phaser.Scene, groundY: number) {
    this.scene = scene;
    this.groundY = groundY;
    ensureObstacleTextures(scene);
  }

  spawn(type: ObstacleType, x: number): ActiveObstacle {
    const visual = OBSTACLE_VISUALS[type];
    let obj = this.pool.find(o => !o.active && o.type === type);
    if (!obj) {
      obj = this.create(type, visual);
      this.pool.push(obj);
    }
    obj.active = true;
    obj.smashing = false;
    obj.passed = false;
    obj.spoke = false;
    obj.minClear = 999;
    obj.container.setVisible(true);
    obj.container.setAlpha(1);
    obj.container.setAngle(0);
    obj.container.setPosition(x, this.groundY + visual.yOffset);
    if (obj.rig) {
      obj.rigMode = type === 'npc_arm' ? 'wave' : Math.random() < 0.5 ? 'point' : 'idle';
    }
    return obj;
  }

  private create(type: ObstacleType, visual: ObstacleVisual): ActiveObstacle {
    const scene = this.scene;
    const c = scene.add.container(0, 0);
    c.setDepth(DEPTH);

    // Bodenschatten
    const shadow = pic(scene, 0, -visual.yOffset - 1, 'ob_shadow', 0.5, 0.5);
    shadow.setScale((visual.width * 1.45) / 100 / 1, 0.9 / 1);
    shadow.setScale((visual.width * 1.45) / 100, 0.9);
    c.add(shadow);

    let rig: Rig | undefined;
    if (visual.npc === 'desk') {
      const above = 0;
      const below = visual.below ?? 0;
      const total = 12 + below;
      const desk = pic(scene, 0, 0, `ob_${type}`, 0.5, 12 / total);
      void above;
      c.add(desk);
      rig = new Rig(scene, NPC_RIGS[this.npcCounter++ % NPC_RIGS.length], 0, -12);
      rig.setFlip(-1);
      c.add(rig.root);
    } else if (visual.npc === 'stand') {
      rig = new Rig(scene, NPC_RIGS[this.npcCounter++ % NPC_RIGS.length], 0, 0);
      rig.setFlip(-1);
      c.add(rig.root);
    } else {
      const above = visual.above ?? 0;
      const total = visual.height + above;
      const body = pic(scene, 0, 0, `ob_${type}`, 0.5, 1);
      void total;
      c.add(body);
    }

    return {
      container: c,
      type,
      visual,
      active: true,
      smashing: false,
      rig,
      rigMode: 'idle',
      minClear: 999,
      passed: false,
      spoke: false
    };
  }

  update(dt: number) {
    for (const o of this.pool) {
      if (o.active && o.rig) o.rig.update(dt, o.rigMode);
    }
  }

  getActive(): ActiveObstacle[] {
    return this.pool.filter(o => o.active && !o.smashing);
  }

  deactivate(obj: ActiveObstacle) {
    obj.active = false;
    obj.smashing = false;
    obj.container.setVisible(false);
    obj.container.setAngle(0);
    obj.container.setAlpha(1);
  }

  /** Boost-Rempler: Hindernis fliegt weg */
  smash(obj: ActiveObstacle) {
    if (obj.smashing) return;
    obj.smashing = true;
    this.scene.tweens.add({
      targets: obj.container,
      x: obj.container.x + 220,
      y: obj.container.y - 140,
      angle: 260,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => this.deactivate(obj)
    });
  }

  cullOffscreen(leftBound: number) {
    for (const o of this.pool) {
      if (o.active && !o.smashing && o.container.x < leftBound) this.deactivate(o);
    }
  }

  reset() {
    for (const o of this.pool) this.deactivate(o);
  }

  /** Unsichtbare, etwas verkleinerte Kollisionsform */
  getBounds(obj: ActiveObstacle): Phaser.Geom.Rectangle {
    const v = obj.visual;
    const insetX = v.width * 0.14;
    const insetTop = Math.min(8, v.height * 0.12);
    return new Phaser.Geom.Rectangle(
      obj.container.x - v.width / 2 + insetX,
      obj.container.y - v.height + insetTop,
      v.width - insetX * 2,
      v.height - insetTop
    );
  }
}
