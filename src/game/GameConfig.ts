import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { IntroScene } from './scenes/IntroScene';
import { MenuScene } from './scenes/MenuScene';
import { CharacterSelectScene } from './scenes/CharacterSelectScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { SettingsScene } from './scenes/SettingsScene';
import { GameScene } from './scenes/GameScene';
import { GameOverScene } from './scenes/GameOverScene';
import { VictoryScene } from './scenes/VictoryScene';
import { W, H, K } from './view';

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#12122a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: W * K,
      height: H * K
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance'
    },
    input: { activePointers: 3 },
    scene: [
      BootScene,
      IntroScene,
      MenuScene,
      CharacterSelectScene,
      LevelSelectScene,
      SettingsScene,
      GameScene,
      GameOverScene,
      VictoryScene
    ]
  };
}
