import Phaser from 'phaser';
import { PlacedAssetData } from '../types/PlacedAsset';
import { MapManager } from '../managers/MapManager';

export class SelectionSystem {
  private scene: Phaser.Scene;
  private mapManager: MapManager;
  private selectedId: string | null = null;
  private selectionGraphics: Phaser.GameObjects.Graphics;
  private pulseTime = 0;

  constructor(scene: Phaser.Scene, mapManager: MapManager) {
    this.scene = scene;
    this.mapManager = mapManager;
    this.selectionGraphics = scene.add.graphics();
    this.selectionGraphics.setDepth(10000);
  }

  selectAt(x: number, y: number): PlacedAssetData | null {
    const asset = this.mapManager.getAssetAt(x, y);
    if (asset) {
      this.selectedId = asset.instanceId;
      this.updateSelectionVisual();
      return asset;
    }
    return null;
  }

  selectById(instanceId: string): void {
    this.selectedId = instanceId;
    this.updateSelectionVisual();
  }

  deselect(): void {
    this.selectedId = null;
    this.selectionGraphics.clear();
  }

  getSelected(): PlacedAssetData | null {
    if (!this.selectedId) return null;
    return this.mapManager.getPlacedAsset(this.selectedId) || null;
  }

  getSelectedId(): string | null {
    return this.selectedId;
  }

  deleteSelected(): boolean {
    if (!this.selectedId) return false;
    const id = this.selectedId;
    this.deselect();
    return this.mapManager.removeAsset(id);
  }

  update(_time: number, _delta: number): void {
    if (!this.selectedId) return;
    this.pulseTime += 0.03;
    this.updateSelectionVisual();
  }

  private updateSelectionVisual(): void {
    this.selectionGraphics.clear();
    if (!this.selectedId) return;

    const sprite = this.mapManager.getSpriteByInstanceId(this.selectedId);
    if (!sprite) return;

    const bounds = sprite.getBounds();
    const pulse = 0.7 + Math.sin(this.pulseTime) * 0.3;

    // Outer glow
    this.selectionGraphics.lineStyle(3, 0x00ff88, 0.7 * pulse);
    this.selectionGraphics.strokeRect(
      bounds.x - 4,
      bounds.y - 4,
      bounds.width + 8,
      bounds.height + 8
    );

    // Inner fill
    this.selectionGraphics.fillStyle(0x00ff88, 0.12 * pulse);
    this.selectionGraphics.fillRect(
      bounds.x,
      bounds.y,
      bounds.width,
      bounds.height
    );

    // Corner brackets (bright, non-pulsing)
    const cl = 10;
    const cx = bounds.x;
    const cy = bounds.y;
    const cw = bounds.width;
    const ch = bounds.height;

    this.selectionGraphics.lineStyle(3, 0x44ffaa, 1);
    // Top-left
    this.selectionGraphics.beginPath();
    this.selectionGraphics.moveTo(cx - 2, cy - 2 + cl);
    this.selectionGraphics.lineTo(cx - 2, cy - 2);
    this.selectionGraphics.lineTo(cx - 2 + cl, cy - 2);
    this.selectionGraphics.strokePath();
    // Top-right
    this.selectionGraphics.beginPath();
    this.selectionGraphics.moveTo(cx + cw + 2 - cl, cy - 2);
    this.selectionGraphics.lineTo(cx + cw + 2, cy - 2);
    this.selectionGraphics.lineTo(cx + cw + 2, cy - 2 + cl);
    this.selectionGraphics.strokePath();
    // Bottom-left
    this.selectionGraphics.beginPath();
    this.selectionGraphics.moveTo(cx - 2, cy + ch + 2 - cl);
    this.selectionGraphics.lineTo(cx - 2, cy + ch + 2);
    this.selectionGraphics.lineTo(cx - 2 + cl, cy + ch + 2);
    this.selectionGraphics.strokePath();
    // Bottom-right
    this.selectionGraphics.beginPath();
    this.selectionGraphics.moveTo(cx + cw + 2 - cl, cy + ch + 2);
    this.selectionGraphics.lineTo(cx + cw + 2, cy + ch + 2);
    this.selectionGraphics.lineTo(cx + cw + 2, cy + ch + 2 - cl);
    this.selectionGraphics.strokePath();
  }

  refreshVisual(): void {
    this.updateSelectionVisual();
  }

  getSelectedAsset(): PlacedAssetData | null {
    return this.getSelected();
  }

  destroy(): void {
    this.selectionGraphics.destroy();
  }
}
