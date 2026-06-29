import Phaser from 'phaser';
import { MapManager } from '../managers/MapManager';
import { AssetManager } from '../managers/AssetManager';

export interface CollisionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class CollisionSystem {
  private mapManager: MapManager;
  private assetManager: AssetManager;
  private collisionRects: CollisionRect[] = [];
  private needsRebuild = true;

  constructor(mapManager: MapManager, assetManager: AssetManager) {
    this.mapManager = mapManager;
    this.assetManager = assetManager;
  }

  markDirty(): void {
    this.needsRebuild = true;
  }

  private rebuild(): void {
    this.collisionRects = [];

    const assets = this.mapManager.getAllPlacedAssets();
    for (const data of assets) {
      const def = this.assetManager.getAssetById(data.assetId);
      if (!def || !def.collision.enabled) continue;

      const sprite = this.mapManager.getSpriteByInstanceId(data.instanceId);
      if (!sprite) continue;

      const bounds = sprite.getBounds();
      const shrinkX = bounds.width * 0.25;
      const shrinkY = bounds.height * 0.25;

      this.collisionRects.push({
        x: bounds.x + shrinkX / 2,
        y: bounds.y + shrinkY,
        width: bounds.width - shrinkX,
        height: bounds.height - shrinkY * 1.5,
      });
    }

    this.needsRebuild = false;
  }

  checkCollision(x: number, y: number, width: number, height: number): boolean {
    if (this.needsRebuild) this.rebuild();

    const margin = 4;

    for (const rect of this.collisionRects) {
      if (
        x + width - margin > rect.x &&
        x + margin < rect.x + rect.width &&
        y + height - margin > rect.y &&
        y + margin < rect.y + rect.height
      ) {
        return true;
      }
    }
    return false;
  }

  getCollisionRects(): CollisionRect[] {
    if (this.needsRebuild) this.rebuild();
    return this.collisionRects;
  }

  debugDraw(scene: Phaser.Scene): void {
    if (this.needsRebuild) this.rebuild();

    const g = scene.add.graphics();
    g.lineStyle(1, 0xff0000, 0.5);
    for (const rect of this.collisionRects) {
      g.strokeRect(rect.x, rect.y, rect.width, rect.height);
    }
    g.setDepth(9998);
    scene.time.delayedCall(100, () => g.destroy());
  }
}
