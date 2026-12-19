import Phaser from 'phaser';
import { RigSpec } from '../../config/characters';
import { Rig, RigLike } from './Rig';
import { StickerRig, hasStickers, stickerHeadIcon } from './StickerRig';

/**
 * Erzeugt die Figur: aus den Titelbild-Ausschnitten, wenn diese geladen sind,
 * sonst als gezeichnetes Rig (z. B. wenn die Bilder offline fehlen).
 */
export function createRig(scene: Phaser.Scene, spec: RigSpec, x = 0, y = 0): RigLike {
  if (hasStickers(scene, spec.sticker)) return new StickerRig(scene, spec, x, y);
  return new Rig(scene, spec, x, y);
}

/** Kopf-Symbol für den Fortschrittsbalken: Textur-Schlüssel und Skalierung */
export function headIcon(scene: Phaser.Scene, spec: RigSpec, size: number): { key: string; scale: number } {
  if (hasStickers(scene, spec.sticker)) return stickerHeadIcon(scene, spec.sticker as string, size);
  return { key: `${spec.id}_head`, scale: 0.26 };
}
