import Phaser from 'phaser';
import { AssetDefinition } from '../types/AssetDefinition';

export class PlacementSystem {
  private scene: Phaser.Scene;
  private previewSprite: Phaser.GameObjects.Image | null = null;
  private previewBorder: Phaser.GameObjects.Graphics | null = null;
  private crosshair: Phaser.GameObjects.Graphics | null = null;
  private currentAsset: AssetDefinition | null = null;
  private currentRotation = 0;
  private currentScale = 1;
  private snapToGrid = true;
  private gridSize = 64;
  private active = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.createCrosshair();
  }

  private createCrosshair(): void {
    this.crosshair = this.scene.add.graphics();
    this.crosshair.setDepth(9998);
    this.crosshair.setVisible(false);
  }

  setActive(active: boolean): void {
    this.active = active;
    if (!active) this.hidePreview();
  }

  selectAsset(asset: AssetDefinition): void {
    this.currentAsset = asset;
    this.currentRotation = 0;
    this.currentScale = 1;
    this.snapToGrid = asset.placement.snapToGrid;
    this.gridSize = asset.placement.gridSize;
    this.active = true;
  }

  clearSelection(): void {
    this.currentAsset = null;
    this.active = false;
    this.hidePreview();
  }

  getCurrentAsset(): AssetDefinition | null {
    return this.currentAsset;
  }

  updatePreview(worldX: number, worldY: number): void {
    if (!this.currentAsset || !this.active) {
      this.hidePreview();
      return;
    }

    let px = worldX;
    let py = worldY;

    if (this.snapToGrid) {
      px = Math.round(px / this.gridSize) * this.gridSize;
      py = Math.round(py / this.gridSize) * this.gridSize;
    }

    const textureKey = this.scene.textures.exists(this.currentAsset.id)
      ? this.currentAsset.id
      : '__fallback_asset';

    if (!this.previewSprite) {
      this.previewSprite = this.scene.add.image(px, py, textureKey);
      this.previewSprite.setAlpha(0.55);
      this.previewSprite.setDepth(9999);
      this.previewSprite.setTint(0xffffff);
      this.previewBorder = this.scene.add.graphics();
      this.previewBorder.setDepth(9999);
    } else {
      this.previewSprite.setTexture(textureKey);
      this.previewSprite.setPosition(px, py);
    }

    const s = this.currentScale;
    this.previewSprite.setRotation(this.currentRotation);
    this.previewSprite.setScale(s);
    this.previewSprite.setVisible(true);

    // Rebuild border + snap line
    this.previewBorder!.clear();
    const tex = this.scene.textures.get(textureKey);
    const frame = tex.get();
    const halfW = (frame.width / 2) * s;
    const halfH = (frame.height / 2) * s;

    // Snap connection line (from cursor world pos to snap pos)
    if (this.snapToGrid && (Math.abs(worldX - px) > 1 || Math.abs(worldY - py) > 1)) {
      this.previewBorder!.lineStyle(1, 0x4488ff, 0.2);
      this.previewBorder!.beginPath();
      this.previewBorder!.moveTo(worldX, worldY);
      this.previewBorder!.lineTo(px, py);
      this.previewBorder!.strokePath();
    }

    // Border rect
    this.previewBorder!.lineStyle(2, 0x00ff88, 0.8);
    this.previewBorder!.strokeRect(
      px - halfW - 2,
      py - halfH - 2,
      halfW * 2 + 4,
      halfH * 2 + 4
    );

    // Corner markers
    const cornerLen = 8;
    const corners = [
      { x: px - halfW - 3, y: py - halfH - 3, dx: 1, dy: 1 },
      { x: px + halfW + 3, y: py - halfH - 3, dx: -1, dy: 1 },
      { x: px - halfW - 3, y: py + halfH + 3, dx: 1, dy: -1 },
      { x: px + halfW + 3, y: py + halfH + 3, dx: -1, dy: -1 },
    ];
    this.previewBorder!.lineStyle(3, 0x00ff88, 1);
    for (const c of corners) {
      this.previewBorder!.beginPath();
      this.previewBorder!.moveTo(c.x, c.y);
      this.previewBorder!.lineTo(c.x + c.dx * cornerLen, c.y);
      this.previewBorder!.moveTo(c.x, c.y);
      this.previewBorder!.lineTo(c.x, c.y + c.dy * cornerLen);
      this.previewBorder!.strokePath();
    }

    // Center crosshair
    this.crosshair!.clear();
    this.crosshair!.lineStyle(1, 0x00ff88, 0.5);
    this.crosshair!.beginPath();
    this.crosshair!.moveTo(px - 12, py);
    this.crosshair!.lineTo(px + 12, py);
    this.crosshair!.moveTo(px, py - 12);
    this.crosshair!.lineTo(px, py + 12);
    this.crosshair!.strokePath();
    this.crosshair!.setVisible(true);
  }

  hidePreview(): void {
    if (this.previewSprite) this.previewSprite.setVisible(false);
    if (this.previewBorder) this.previewBorder.clear();
    if (this.crosshair) this.crosshair.setVisible(false);
  }

  getPlacementPosition(worldX: number, worldY: number): { x: number; y: number } {
    let px = worldX;
    let py = worldY;

    if (this.snapToGrid) {
      px = Math.round(px / this.gridSize) * this.gridSize;
      py = Math.round(py / this.gridSize) * this.gridSize;
    }

    return { x: px, y: py };
  }

  getCurrentRotation(): number { return this.currentRotation; }
  getCurrentScale(): number { return this.currentScale; }

  rotate(clockwise: boolean = true): void {
    if (!this.currentAsset?.placement.rotatable) return;
    this.currentRotation += clockwise ? Math.PI / 2 : -Math.PI / 2;
  }

  setRotation(rotation: number): void {
    if (!this.currentAsset?.placement.rotatable) return;
    this.currentRotation = rotation;
  }

  scaleUp(): void {
    if (!this.currentAsset?.placement.scalable) return;
    const maxScale = this.currentAsset.placement.maxScale;
    this.currentScale = Math.min(maxScale, this.currentScale + 0.1);
  }

  scaleDown(): void {
    if (!this.currentAsset?.placement.scalable) return;
    const minScale = this.currentAsset.placement.minScale;
    this.currentScale = Math.max(minScale, this.currentScale - 0.1);
  }

  setScale(scale: number): void {
    if (!this.currentAsset?.placement.scalable) return;
    const { minScale, maxScale } = this.currentAsset.placement;
    this.currentScale = Phaser.Math.Clamp(scale, minScale, maxScale);
  }

  setSnapToGrid(snap: boolean): void { this.snapToGrid = snap; }
  isSnapToGrid(): boolean { return this.snapToGrid; }
  getGridSize(): number { return this.gridSize; }

  destroy(): void {
    if (this.previewSprite) { this.previewSprite.destroy(); this.previewSprite = null; }
    if (this.previewBorder) { this.previewBorder.destroy(); this.previewBorder = null; }
    if (this.crosshair) { this.crosshair.destroy(); this.crosshair = null; }
  }
}
