import Phaser from 'phaser';

export class ModeSwitcher {
  private scene: Phaser.Scene;
  private currentMode: 'creator' | 'explore' = 'creator';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  switchToExplore(): void {
    this.currentMode = 'explore';
    this.scene.scene.start('ExploreScene');
  }

  switchToCreator(): void {
    this.currentMode = 'creator';
    this.scene.scene.start('EditorScene');
  }

  getMode(): 'creator' | 'explore' {
    return this.currentMode;
  }

  isExplore(): boolean {
    return this.currentMode === 'explore';
  }
}
