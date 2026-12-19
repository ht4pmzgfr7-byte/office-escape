import { ObstacleType } from './levels';

export interface ObstacleVisual {
  /** Größe der (kollisionsrelevanten) Form in px */
  width: number;
  height: number;
  requiredAction: 'jump' | 'slide' | 'either';
  /** 0 = steht auf dem Boden, negativ = schwebt (Unterkante über dem Boden) */
  yOffset: number;
  /** Bewegt sich zusätzlich auf den Spieler zu */
  moves?: boolean;
  /** Extra-Grafik oberhalb der Form (z. B. Ketten) */
  above?: number;
  /** Extra-Grafik unterhalb der Form (z. B. Tischbeine) */
  below?: number;
  /** Mitarbeiter (Rig) wird als Grafik verwendet */
  npc?: 'stand' | 'desk';
}

/** Bewegliche Hindernisse sind um diesen Anteil schneller als die Welt */
export const MOVE_EXTRA_SPEED = 0.4;

// Größe/Verhalten je Hindernistyp. Balancing an einer Stelle.
export const OBSTACLE_VISUALS: Record<ObstacleType, ObstacleVisual> = {
  box:           { width: 44, height: 44, requiredAction: 'jump', yOffset: 0 },
  chair:         { width: 40, height: 58, requiredAction: 'jump', yOffset: 0 },
  papers:        { width: 52, height: 24, requiredAction: 'jump', yOffset: 0 },
  drawer:        { width: 54, height: 44, requiredAction: 'jump', yOffset: 0 },
  cable:         { width: 66, height: 14, requiredAction: 'jump', yOffset: 0 },
  printer:       { width: 62, height: 50, requiredAction: 'jump', yOffset: 0 },
  coffee:        { width: 36, height: 44, requiredAction: 'jump', yOffset: 0 },
  table:         { width: 56, height: 40, requiredAction: 'either', yOffset: -34, above: 380 },
  npc_stand:     { width: 28, height: 68, requiredAction: 'jump', yOffset: 0, npc: 'stand' },
  npc_arm:       { width: 52, height: 78, requiredAction: 'slide', yOffset: -34, below: 34, npc: 'desk' },
  rolling_chair: { width: 40, height: 58, requiredAction: 'jump', yOffset: 0, moves: true }
};
