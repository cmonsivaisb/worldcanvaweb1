import Phaser from 'phaser';
import { AssetManager } from '../managers/AssetManager';

export class BootScene extends Phaser.Scene {
  private assetManager!: AssetManager;
  private loadingText!: Phaser.GameObjects.Text;
  private progressBar!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.assetManager = new AssetManager(this);

    this.createLoadingUI();

    this.load.on('progress', (value: number) => {
      this.progressBar.clear();
      this.progressBar.fillStyle(0x4a90d9, 1);
      this.progressBar.fillRoundedRect(
        this.cameras.main.width / 2 - 200,
        this.cameras.main.height / 2 + 20,
        400 * value,
        20,
        10
      );
      this.loadingText.setText(`Cargando assets... ${Math.round(value * 100)}%`);
    });

    this.load.on('complete', () => {
      this.loadingText.setText('¡Listo!');
    });
  }

  async create(): Promise<void> {
    await this.assetManager.loadCatalog();
    this.assetManager.preloadAssets(this);

    const characterTextures = [
      'explorer_idle_down', 'explorer_idle_up', 'explorer_idle_left', 'explorer_idle_right',
      'explorer_walk_down_01', 'explorer_walk_down_02',
      'explorer_walk_up_01', 'explorer_walk_up_02',
      'explorer_walk_left_01', 'explorer_walk_left_02',
      'explorer_walk_right_01', 'explorer_walk_right_02',
    ];
    for (const name of characterTextures) {
      this.load.image(name, `assets/characters/explorer/${name}.png`);
    }

    this.assetManager.createFallbackTexture();

    this.load.on('complete', () => {
      this.scene.start('EditorScene', { assetManager: this.assetManager });
    });

    this.load.start();
  }

  private createLoadingUI(): void {
    const { width, height } = this.cameras.main;

    this.cameras.main.setBackgroundColor('#1a1a2e');

    const title = this.add.text(width / 2, height / 2 - 80, 'WorldCanvas', {
      fontSize: '48px',
      color: '#4a90d9',
      fontFamily: 'Arial, sans-serif',
      fontStyle: 'bold',
    });
    title.setOrigin(0.5);

    this.loadingText = this.add.text(width / 2, height / 2 - 20, 'Inicializando...', {
      fontSize: '18px',
      color: '#cccccc',
      fontFamily: 'Arial, sans-serif',
    });
    this.loadingText.setOrigin(0.5);

    this.progressBar = this.add.graphics();
    this.progressBar.fillStyle(0x333333, 1);
    this.progressBar.fillRoundedRect(width / 2 - 202, height / 2 + 19, 404, 22, 11);
  }
}
