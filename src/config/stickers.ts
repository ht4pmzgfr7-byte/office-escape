// Bild-Figuren aus dem Titelbild. Die Koordinaten beziehen sich auf das
// Original-Titelbild (1254 × 1254 px). Kopf und Körper sind getrennt
// ausgeschnitten, damit der Kopf beim Laufen mitwippen kann.
// Die Bilddateien liegen in public/assets/chars/ (Ausschnitte aus dem Titelbild).

export interface StickerPart {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StickerSet {
  head: StickerPart;
  body: StickerPart;
  /** Drehpunkt des Kopfes (Hals) im Titelbild */
  pivot: [number, number];
  /** Fußpunkt (Mitte unten) */
  feetX: number;
  feetY: number;
  /** Oberkante der Figur */
  top: number;
  /** Bildpixel der Datei pro Titelbild-Pixel */
  srcPpp: number;
  /** Höhe der Figur im Spiel (logische Pixel bei Skalierung 1) */
  gameH: number;
}

export const STICKERS: Record<string, StickerSet> = {
  flitzer: {
    head: { x: 182, y: 311, w: 276, h: 319 },
    body: { x: 132, y: 598, w: 353, h: 502 },
    pivot: [335, 620],
    feetX: 307,
    feetY: 1097,
    top: 312,
    srcPpp: 0.5,
    gameH: 112
  },
  chef: {
    head: { x: 424, y: 304, w: 352, h: 358 },
    body: { x: 345, y: 630, w: 581, h: 563 },
    pivot: [618, 650],
    feetX: 634,
    feetY: 1190,
    top: 306,
    srcPpp: 0.5,
    gameH: 108
  },
  gemuetlicher: {
    head: { x: 757, y: 286, w: 278, h: 364 },
    body: { x: 753, y: 618, w: 363, h: 487 },
    pivot: [905, 640],
    feetX: 933,
    feetY: 1104,
    top: 287,
    srcPpp: 0.5,
    gameH: 112
  }
};
