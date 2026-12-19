import Phaser from 'phaser';

const FADE_COLOR = [18, 18, 42] as const;
const leaving = new WeakSet<Phaser.Scene>();

/** Sanftes Einblenden beim Start einer Szene */
export function fadeIn(scene: Phaser.Scene, ms = 260) {
  leaving.delete(scene);
  scene.cameras.main.fadeIn(ms, ...FADE_COLOR);
}

/** Szenenwechsel mit kurzem Ausblenden (Doppeltipps werden ignoriert) */
export function go(scene: Phaser.Scene, key: string, data?: object, ms = 170) {
  if (leaving.has(scene)) return;
  leaving.add(scene);
  scene.input.enabled = false;
  scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => scene.scene.start(key, data));
  scene.cameras.main.fadeOut(ms, ...FADE_COLOR);
}
