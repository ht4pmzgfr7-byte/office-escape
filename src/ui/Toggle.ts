import Phaser from 'phaser';
import { makeTex, pic } from '../game/view';

const TW = 84;
const TH = 46;

/** Schalter im iOS-Stil (Spur + Knopf), animiert */
export function makeToggle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  initial: boolean,
  onChange: (v: boolean) => void
): Phaser.GameObjects.Container {
  const draw = (key: string, on: boolean) =>
    makeTex(scene, key, TW + 8, TH + 10, c => {
      c.fillStyle = 'rgba(0,0,0,0.35)';
      c.beginPath();
      c.roundRect?.(4, 8, TW, TH, TH / 2);
      if (!c.roundRect) c.rect(4, 8, TW, TH);
      c.fill();
      const g = c.createLinearGradient(0, 4, 0, 4 + TH);
      if (on) {
        g.addColorStop(0, '#5be08a');
        g.addColorStop(1, '#2aa857');
      } else {
        g.addColorStop(0, '#6b7290');
        g.addColorStop(1, '#474c68');
      }
      c.fillStyle = g;
      c.beginPath();
      c.roundRect?.(4, 4, TW, TH, TH / 2);
      if (!c.roundRect) c.rect(4, 4, TW, TH);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.22)';
      c.beginPath();
      c.roundRect?.(8, 7, TW - 8, TH * 0.42, TH * 0.21);
      if (!c.roundRect) c.rect(8, 7, TW - 8, TH * 0.42);
      c.fill();
    });
  draw('tg_on', true);
  draw('tg_off', false);
  makeTex(scene, 'tg_knob', 44, 48, c => {
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath();
    c.arc(22, 27, 19, 0, Math.PI * 2);
    c.fill();
    const g = c.createLinearGradient(0, 3, 0, 41);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#d5daea');
    c.fillStyle = g;
    c.beginPath();
    c.arc(22, 22, 19, 0, Math.PI * 2);
    c.fill();
  });

  let on = initial;
  const cont = scene.add.container(x, y);
  const track = pic(scene, 0, 0, on ? 'tg_on' : 'tg_off');
  track.setInteractive({ useHandCursor: true });
  const knob = pic(scene, on ? TW / 2 - TH / 2 : -(TW / 2 - TH / 2), -1, 'tg_knob');
  cont.add([track, knob]);
  cont.setSize(TW, TH);

  track.on('pointerup', () => {
    on = !on;
    track.setTexture(on ? 'tg_on' : 'tg_off');
    scene.tweens.add({ targets: knob, x: on ? TW / 2 - TH / 2 : -(TW / 2 - TH / 2), duration: 140, ease: 'Back.easeOut' });
    onChange(on);
  });
  return cont;
}
