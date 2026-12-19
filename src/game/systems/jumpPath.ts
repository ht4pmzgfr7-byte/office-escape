// Single Source of Truth für die Sprungphysik. Player.ts springt damit, und der
// LevelRunner legt Münzbögen exakt entlang derselben Flugbahn. Bewusst ohne
// Phaser-Import, damit die Werte auch in Node-Tests (Simulation) nutzbar sind.

/** Schneller Aufstieg, noch schnellerer Fall (px/s²) */
export const JUMP_GRAVITY_UP = 2300;
export const JUMP_GRAVITY_DOWN = 3400;
/** Absprunggeschwindigkeit (px/s) bei jumpMultiplier = 1 */
export const JUMP_VELOCITY = 790;

/** Mittelpunkt des laufenden Spielers über dem Boden (Münzen werden dort eingesammelt) */
export const PLAYER_CENTER_RUN = 34;
/** Mittelpunkt beim Rutschen */
export const PLAYER_CENTER_SLIDE = 14;
/** Einsammelradius einer Münze (px) */
export const COIN_PICKUP_RADIUS = 38;
/** Wie viel der Sprunghöhe der Münzbogen nutzt (knapp unter dem Scheitel = verzeihender) */
export const COIN_ARC_LIFT = 0.97;

export interface JumpProfile {
  v0: number;
  tUp: number;
  tDown: number;
  total: number;
  apex: number;
}

export function jumpProfile(mult = 1): JumpProfile {
  const v0 = JUMP_VELOCITY * mult;
  const tUp = v0 / JUMP_GRAVITY_UP;
  const apex = (v0 * v0) / (2 * JUMP_GRAVITY_UP);
  const tDown = Math.sqrt((2 * apex) / JUMP_GRAVITY_DOWN);
  return { v0, tUp, tDown, total: tUp + tDown, apex };
}

/** Fußhöhe über dem Boden zur Zeit t (s) nach dem Absprung */
export function jumpHeightAt(t: number, mult = 1): number {
  const p = jumpProfile(mult);
  if (t <= 0 || t >= p.total) return 0;
  if (t <= p.tUp) return p.v0 * t - 0.5 * JUMP_GRAVITY_UP * t * t;
  const d = t - p.tUp;
  return Math.max(0, p.apex - 0.5 * JUMP_GRAVITY_DOWN * d * d);
}

export interface ArcPoint {
  /** Weltversatz zum Scheitelpunkt (px, negativ = davor) */
  dx: number;
  /** Fußhöhe des Spielers an dieser Stelle der Flugbahn */
  h: number;
}

/**
 * Punkte entlang der Sprungbahn eines Spielers, der mit `speed` (px/s)
 * durch die Welt läuft. Der Scheitelpunkt liegt bei dx = 0.
 */
export function jumpArc(speed: number, mult = 1, spacing = 40): ArcPoint[] {
  const p = jumpProfile(mult);
  const t0 = p.total * 0.12;
  const t1 = p.total * 0.88;
  const span = (t1 - t0) * speed;
  const count = Math.max(5, Math.min(9, Math.round(span / spacing) + 1));
  const pts: ArcPoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = t0 + ((t1 - t0) * i) / (count - 1);
    pts.push({ dx: speed * (t - p.tUp), h: jumpHeightAt(t, mult) });
  }
  return pts;
}
