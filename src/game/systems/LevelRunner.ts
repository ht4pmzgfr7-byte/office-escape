import Phaser from 'phaser';
import { LevelDefinition, ObstacleType } from '../../config/levels';
import { MOVE_EXTRA_SPEED, OBSTACLE_VISUALS } from '../../config/obstacles';
import { ObstacleManager } from '../obstacles/ObstacleManager';
import { Collectibles } from '../obstacles/Collectibles';

/** Globaler Tempo-Faktor (Level-Werte sind in "Basis-px/s" angegeben) */
export const SPEED_SCALE = 1.5;
/** Level wirken länger -> mehr Flow, mehr zu "grinden" */
export const LENGTH_SCALE = 1.6;

export interface RunnerOptions {
  /** X-Position des Spielers (für Münzbögen an beweglichen Hindernissen) */
  playerX: number;
  /** Sprungkraft der gewählten Figur */
  jumpMult: number;
  /** Tempo-Faktor der gewählten Figur */
  speedMult: number;
}

/**
 * Interpretiert eine LevelDefinition zur Laufzeit und spawnt Hindernisse
 * und Münzen datengetrieben. Spawnt nach zurückgelegter STRECKE (nicht nach Zeit),
 * damit Abstände auch bei Boost/Tempowechsel fair bleiben.
 */
export class LevelRunner {
  private def: LevelDefinition;
  private obstacles: ObstacleManager;
  private items: Collectibles;
  private spawnX: number;
  private groundY: number;

  private dist = 0;
  private prevSpawnDist = 0;
  private nextSpawnDist = 0;
  private spawnedCount = 0;
  private readonly total: number;
  private finished = false;
  private finishDoorAt = 0;
  private lastType: ObstacleType | null = null;
  private groupsSinceBoost = 0;

  public baseSpeed: number;
  public coinsSpawned = 0;
  public doorReady = false;

  private opts: RunnerOptions;

  constructor(
    def: LevelDefinition,
    obstacles: ObstacleManager,
    items: Collectibles,
    spawnX: number,
    groundY: number,
    opts: RunnerOptions
  ) {
    this.opts = opts;
    this.def = def;
    this.obstacles = obstacles;
    this.items = items;
    this.spawnX = spawnX;
    this.groundY = groundY;
    this.total = Math.round(def.length * LENGTH_SCALE);
    this.baseSpeed = def.speed * SPEED_SCALE;
    // Erste Hindernisse kommen erst nach einer kleinen Anlaufphase
    this.prevSpawnDist = 0;
    this.nextSpawnDist = this.baseSpeed * 2.1;
  }

  private pickType(): ObstacleType {
    const pool = this.def.obstaclePool;
    let t = Phaser.Utils.Array.GetRandom(pool) as ObstacleType;
    let guard = 0;
    while (t === this.lastType && pool.length > 1 && guard < 6) {
      t = Phaser.Utils.Array.GetRandom(pool) as ObstacleType;
      guard++;
    }
    return t;
  }

  update(dtMs: number, worldSpeed: number) {
    const progress = this.spawnedCount / this.total;
    this.baseSpeed = (this.def.speed + this.def.speedRamp * Math.min(1, progress)) * SPEED_SCALE;

    this.dist += (worldSpeed * dtMs) / 1000;

    if (!this.finished && this.dist >= this.nextSpawnDist) {
      const over = this.dist - this.nextSpawnDist;
      this.spawnGroup(this.spawnX + over);
    }

    if (this.finished && !this.doorReady && this.dist >= this.finishDoorAt) {
      this.doorReady = true;
    }
  }

  private spawnGroup(x: number) {
    const v = this.baseSpeed;
    const pool = this.def.obstaclePool;
    const first = this.pickType();
    const types: ObstacleType[] = [first];
    const xs: number[] = [x];

    if (Math.random() < this.def.comboChance && pool.length > 1) {
      let second = this.pickType();
      let g = 0;
      while (second === first && g < 5) {
        second = this.pickType();
        g++;
      }
      const a = OBSTACLE_VISUALS[first].requiredAction;
      const b = OBSTACLE_VISUALS[second].requiredAction;
      const mixed = (a === 'slide') !== (b === 'slide') && a !== 'either' && b !== 'either';
      // Gleiche Aktion: enges Paar (ein Sprung reicht). Gemischt: großzügiger Abstand.
      const spacing = mixed ? v * 0.95 : Math.max(62, v * 0.2);
      types.push(second);
      xs.push(x + spacing);
    }

    types.forEach((t, i) => this.obstacles.spawn(t, xs[i]));
    this.placeCoins(types, xs);
    this.lastType = types[types.length - 1];

    this.spawnedCount++;
    this.groupsSinceBoost++;

    const extent = xs[xs.length - 1] - x;
    const gapMs = Phaser.Math.Between(Math.max(this.def.minGapMs, 900), Math.max(this.def.maxGapMs, 1300));
    const gapPx = (v * gapMs) / 1000;

    // Zwischen den Gruppen: Münzreihe oder Espresso-Boost
    const midX = x + extent + gapPx * 0.55;
    if (gapPx > 340) {
      if (this.spawnedCount > 4 && this.groupsSinceBoost > 7 && Math.random() < 0.3) {
        this.items.spawn('boost', midX, this.groundY - 54);
        this.groupsSinceBoost = 0;
      } else if (Math.random() < 0.55) {
        this.coinsSpawned += this.items.coinLine(midX - 80, this.groundY - 34, 5, 40);
      }
    }

    this.prevSpawnDist = this.nextSpawnDist;
    this.nextSpawnDist += extent + gapPx;

    if (this.spawnedCount >= this.total) {
      this.finished = true;
      this.finishDoorAt = this.nextSpawnDist + v * 0.9;
    }
  }

  /**
   * Münzen:
   *  - Reihe unter Rutsch-Hindernissen (auch im Stehen erreichbar)
   *  - Bogen über Sprung-Hindernissen exakt auf der Flugbahn des Spielers: Wer
   *    zum richtigen Zeitpunkt abspringt, räumt Hindernis UND Münzen ab.
   *    Eng stehende Hindernispaare teilen sich einen Bogen.
   */
  private placeCoins(types: ObstacleType[], xs: number[]) {
    const jumpXs: number[] = [];
    types.forEach((t, i) => {
      const v = OBSTACLE_VISUALS[t];
      if (v.requiredAction === 'jump') {
        // Bewegliche Hindernisse sind schneller als die Welt: Der Spieler ist beim Scheitel
        // über dem Hindernis, wenn es ihn nach (x - playerX) / (1 + extra) erreicht.
        const px = this.opts.playerX;
        jumpXs.push(v.moves ? px + (xs[i] - px) / (1 + MOVE_EXTRA_SPEED) : xs[i]);
      } else {
        this.coinsSpawned += this.items.coinLine(xs[i] - v.width * 0.5 - 20, this.groundY - 14, 4, 34);
      }
    });
    if (jumpXs.length > 0 && Math.random() < 0.85) {
      const apexX = jumpXs.reduce((a, b) => a + b, 0) / jumpXs.length;
      const speed = this.baseSpeed * this.opts.speedMult;
      this.coinsSpawned += this.items.coinJumpArc(apexX, speed, this.opts.jumpMult);
    }
  }

  isFinished(): boolean {
    return this.finished;
  }

  /** 0..1 inkl. fließendem Anteil zwischen zwei Spawns */
  getProgress(): number {
    if (this.finished) return 1;
    const span = Math.max(1, this.nextSpawnDist - this.prevSpawnDist);
    const frac = Phaser.Math.Clamp((this.dist - this.prevSpawnDist) / span, 0, 1);
    return Math.min(1, (this.spawnedCount + (this.spawnedCount === 0 ? 0 : frac)) / this.total);
  }
}
