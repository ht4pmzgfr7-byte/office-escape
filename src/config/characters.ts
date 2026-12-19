// Zentrale Charakter-Konfiguration.
// Die Figuren sind Cartoon-Charaktere, die dem Titelbild des Spiels nachempfunden
// sind. Im Spiel werden sie aus dem Titelbild ausgeschnitten (Kopf + Körper,
// src/game/characters/StickerRig.ts); fehlen die Bilder, zeichnet das
// prozedurale Rig (src/game/characters/Rig.ts) Ersatzfiguren.

export type CharacterId = 'flitzer' | 'chef' | 'gemuetlicher';

export interface RigSpec {
  /** Präfix für die Texturen */
  id: string;
  kind: 'human' | 'hamster';
  /** Hautfarbe bzw. Fellfarbe */
  skin: number;
  /** Hamster: helle Bauch-/Wangenfarbe */
  belly?: number;
  outfit: number;
  outfit2: number;
  pants: number;
  shoes: number;
  hair?: number;
  hairStyle?: 'short' | 'parted' | 'bald' | 'fade' | 'curly';
  /** Bartfarbe (Stoppelbart/Vollbart) */
  beard?: number;
  /** Kapuzenpulli statt Hemd */
  hoodie?: boolean;
  tie?: number;
  emblem?: string;
  /** Körperbreite (1 = normal) */
  width?: number;
  /** Anzeige-Skalierung des gesamten Rigs */
  scale: number;
  /** Name des Bild-Figuren-Satzes (src/config/stickers.ts); ohne Bilder wird gezeichnet */
  sticker?: string;
  /** Böser Gesichtsausdruck, rote Augen, Anzug (Boss) */
  angry?: boolean;
}

export interface CharacterStats {
  /** Multiplikator auf die Grundgeschwindigkeit des Levels */
  speedMultiplier: number;
  /** Multiplikator auf die Sprunghöhe */
  jumpMultiplier: number;
}

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  tagline: string;
  description: string;
  primaryColor: number;
  secondaryColor: number;
  isHamster: boolean;
  emblem?: string;
  stats: CharacterStats;
  rig: RigSpec;
}

export const CHARACTERS: Record<CharacterId, CharacterDefinition> = {
  flitzer: {
    id: 'flitzer',
    name: 'Der Flitzer',
    tagline: 'Schnell und wendig.',
    description: 'Ist gedanklich schon im Feierabend, bevor die Mittagspause vorbei ist.',
    primaryColor: 0x2f6fed,
    secondaryColor: 0x1a4bb8,
    isHamster: false,
    stats: { speedMultiplier: 1.08, jumpMultiplier: 1.0 },
    rig: {
      id: 'flitzer',
      kind: 'human',
      skin: 0xf0b98e,
      outfit: 0x2f6fed,
      outfit2: 0x1f56c4,
      pants: 0x2b3350,
      shoes: 0xf5f5f5,
      hair: 0x3a281d,
      hairStyle: 'fade',
      beard: 0x4a3426,
      hoodie: true,
      sticker: 'flitzer',
      scale: 0.9
    }
  },
  chef: {
    id: 'chef',
    name: 'Der Chef',
    tagline: 'Pelzig. Rot. Entschlossen.',
    description: 'Ein Hamster im roten Hoodie mit großem "A" – der Auffälligste im ganzen Büro.',
    primaryColor: 0xe23b3b,
    secondaryColor: 0x9c1f1f,
    isHamster: true,
    emblem: 'A',
    stats: { speedMultiplier: 1.0, jumpMultiplier: 1.0 },
    rig: {
      id: 'chef',
      kind: 'hamster',
      skin: 0xd9a55f,
      belly: 0xf7e3c4,
      outfit: 0xe23b3b,
      outfit2: 0xffe9e9,
      pants: 0xd9a55f,
      shoes: 0xd9a55f,
      emblem: 'A',
      sticker: 'chef',
      scale: 0.9
    }
  },
  gemuetlicher: {
    id: 'gemuetlicher',
    name: 'Der Gemütliche',
    tagline: 'Springt höher, rennt gemütlicher.',
    description: 'Groß, kräftig, unaufgeregt – kommt trotzdem immer an.',
    primaryColor: 0x2fa84f,
    secondaryColor: 0x1c6e33,
    isHamster: false,
    stats: { speedMultiplier: 0.94, jumpMultiplier: 1.1 },
    rig: {
      id: 'gemuetlicher',
      kind: 'human',
      skin: 0xeaa874,
      outfit: 0x3a9a3c,
      outfit2: 0x2a7a2e,
      pants: 0x5b4a3a,
      shoes: 0x3a2f28,
      hair: 0xb07a45,
      hairStyle: 'curly',
      hoodie: true,
      width: 1.3,
      sticker: 'gemuetlicher',
      scale: 0.9
    }
  }
};

export const CHARACTER_ORDER: CharacterId[] = ['flitzer', 'chef', 'gemuetlicher'];

/** Der große böse Verfolger-Hamster (frei erfunden, "Der Boss"). */
export const BOSS_RIG: RigSpec = {
  id: 'boss',
  kind: 'hamster',
  skin: 0xb4602c,
  belly: 0xf0cf9a,
  outfit: 0x23305e,
  outfit2: 0xe8281e,
  pants: 0xb4602c,
  shoes: 0xb4602c,
  scale: 1.9,
  angry: true
};

/** Büro-Kollegen (NPC-Hindernisse und Deko) */
export const NPC_RIGS: RigSpec[] = [
  {
    id: 'npc1',
    kind: 'human',
    skin: 0xf0c8a0,
    outfit: 0xb7c4d9,
    outfit2: 0xffffff,
    pants: 0x3c3f4a,
    shoes: 0x222222,
    hair: 0x8a5a2b,
    hairStyle: 'parted',
    tie: 0xc0392b,
    scale: 0.86
  },
  {
    id: 'npc2',
    kind: 'human',
    skin: 0xb97d56,
    outfit: 0xf2e6d0,
    outfit2: 0xffffff,
    pants: 0x4a4a5e,
    shoes: 0x2a2a2a,
    hair: 0x1a1a1a,
    hairStyle: 'short',
    tie: 0x2f6fed,
    scale: 0.86
  },
  {
    id: 'npc3',
    kind: 'human',
    skin: 0xf4d3b5,
    outfit: 0xd96a8a,
    outfit2: 0xffffff,
    pants: 0x2f3347,
    shoes: 0x5b2a3a,
    hair: 0xd8b24a,
    hairStyle: 'parted',
    scale: 0.86
  }
];

/** Hamster-Kollegen im Hintergrund */
export const WORKER_RIGS: RigSpec[] = [
  { id: 'wk1', kind: 'hamster', skin: 0xd9a55f, belly: 0xf7e3c4, outfit: 0x7aa7d9, outfit2: 0xffffff, pants: 0xd9a55f, shoes: 0xd9a55f, scale: 0.8 },
  { id: 'wk2', kind: 'hamster', skin: 0xeeeeee, belly: 0xffffff, outfit: 0x9bd59b, outfit2: 0xffffff, pants: 0xeeeeee, shoes: 0xeeeeee, scale: 0.8 },
  { id: 'wk3', kind: 'hamster', skin: 0x8a6a52, belly: 0xe2cdb0, outfit: 0xe5b84a, outfit2: 0xffffff, pants: 0x8a6a52, shoes: 0x8a6a52, scale: 0.8 }
];
