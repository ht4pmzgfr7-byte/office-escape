import Phaser from 'phaser';
import { makeTex, pic, txt } from '../game/view';
import { rr, shade, hex } from '../game/art/draw';

export interface ButtonOptions {
  width?: number;
  height?: number;
  color?: number;
  textColor?: string;
  fontSize?: number;
}

/** Moderner Button mit Verlauf, Glanz, Schatten und Druck-Animation. */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: ButtonOptions = {}
): Phaser.GameObjects.Container {
  const w = opts.width ?? 300;
  const h = opts.height ?? 58;
  const color = opts.color ?? 0x2f6fed;
  const key = `btn_${w}_${h}_${color.toString(16)}`;

  makeTex(scene, key, w, h + 6, c => {
    c.fillStyle = 'rgba(0,0,0,0.38)';
    rr(c, 0, 6, w, h, h * 0.3);
    c.fill();
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, hex(shade(color, 0.28)));
    g.addColorStop(1, hex(shade(color, -0.2)));
    c.fillStyle = g;
    rr(c, 0, 0, w, h, h * 0.3);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.20)';
    rr(c, 3, 3, w - 6, h * 0.42, h * 0.26);
    c.fill();
  });

  const cont = scene.add.container(x, y);
  const img = pic(scene, 0, -3, key);
  img.setInteractive({ useHandCursor: true });
  const text = txt(scene, 0, -2, label, opts.fontSize ?? Math.round(h * 0.4), opts.textColor ?? '#ffffff', {
    stroke: '#00000044',
    strokeThickness: 3
  });
  text.setOrigin(0.5);
  cont.add([img, text]);
  cont.setSize(w, h);

  let pressed = false;
  img.on('pointerdown', () => {
    pressed = true;
    scene.tweens.add({ targets: cont, scale: 0.94, duration: 70 });
  });
  img.on('pointerout', () => {
    pressed = false;
    scene.tweens.add({ targets: cont, scale: 1, duration: 90 });
  });
  img.on('pointerup', () => {
    scene.tweens.add({ targets: cont, scale: 1, duration: 90 });
    if (pressed) {
      pressed = false;
      onClick();
    }
  });

  return cont;
}
