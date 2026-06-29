import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { EditorScene } from './scenes/EditorScene';
import { ExploreScene } from './scenes/ExploreScene';

export class Game {
  private game: Phaser.Game;

  constructor(container: string) {
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.WEBGL,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight - 48,
      backgroundColor: '#1a1a2e',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [BootScene, EditorScene, ExploreScene],
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      input: {
        mouse: {
          preventDefaultWheel: true,
        },
      },
    };

    this.game = new Phaser.Game(config);

    window.addEventListener('resize', () => {
      this.game.scale.resize(window.innerWidth, window.innerHeight - 48);
    });
  }
}
