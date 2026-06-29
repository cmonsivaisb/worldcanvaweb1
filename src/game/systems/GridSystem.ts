import Phaser from 'phaser';

export class GridSystem {
  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private visible = true;
  private gridSize = 64;
  private halfW: number;
  private halfH: number;

  constructor(scene: Phaser.Scene, worldWidth: number = 100000, worldHeight: number = 100000) {
    this.scene = scene;
    this.halfW = worldWidth / 2;
    this.halfH = worldHeight / 2;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(-50);
    this.draw();
  }

  private draw(): void {
    this.graphics.clear();
    if (!this.visible) return;

    // Minor grid lines (every 64px)
    this.graphics.lineStyle(1, 0x88aaff, 0.08);
    for (let x = -this.halfW; x <= this.halfW; x += this.gridSize) {
      this.graphics.moveTo(x, -this.halfH);
      this.graphics.lineTo(x, this.halfH);
    }
    for (let y = -this.halfH; y <= this.halfH; y += this.gridSize) {
      this.graphics.moveTo(-this.halfW, y);
      this.graphics.lineTo(this.halfW, y);
    }
    this.graphics.strokePath();

    // Major grid lines (every 512px = 8 cells)
    const majorSize = this.gridSize * 8;
    this.graphics.lineStyle(1, 0xaaccff, 0.2);
    for (let x = -this.halfW; x <= this.halfW; x += majorSize) {
      this.graphics.moveTo(x, -this.halfH);
      this.graphics.lineTo(x, this.halfH);
    }
    for (let y = -this.halfH; y <= this.halfH; y += majorSize) {
      this.graphics.moveTo(-this.halfW, y);
      this.graphics.lineTo(this.halfW, y);
    }
    this.graphics.strokePath();

    // Axis lines
    this.graphics.lineStyle(2, 0x4488ff, 0.3);
    this.graphics.moveTo(-this.halfW, 0);
    this.graphics.lineTo(this.halfW, 0);
    this.graphics.moveTo(0, -this.halfH);
    this.graphics.lineTo(0, this.halfH);
    this.graphics.strokePath();
  }

  toggle(): void {
    this.visible = !this.visible;
    this.draw();
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.draw();
  }

  isVisible(): boolean {
    return this.visible;
  }

  getGridSize(): number {
    return this.gridSize;
  }

  setGridSize(size: number): void {
    this.gridSize = size;
    this.draw();
  }

  snapToGrid(value: number): number {
    return Math.round(value / this.gridSize) * this.gridSize;
  }

  destroy(): void {
    this.graphics.destroy();
  }
}
