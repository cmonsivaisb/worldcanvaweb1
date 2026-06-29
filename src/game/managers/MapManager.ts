import Phaser from 'phaser';
import { PlacedAssetData } from '../types/PlacedAsset';
import { AssetDefinition } from '../types/AssetDefinition';

const LAYER_ORDER = [
  'terrain', 'water', 'roads', 'nature', 'buildings', 'decoration', 'characters'
];

export class MapManager {
  private scene: Phaser.Scene;
  private worldWidth: number;
  private worldHeight: number;
  private placedAssets: PlacedAssetData[] = [];
  private assetSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private container: Phaser.GameObjects.Container;
  private background: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, width: number = 100000, height: number = 100000) {
    this.scene = scene;
    this.worldWidth = width;
    this.worldHeight = height;
    this.container = scene.add.container(0, 0);

    this.background = scene.add.graphics();
    const halfW = width / 2;
    const halfH = height / 2;
    this.background.fillStyle(0x3a7d44, 1);
    this.background.fillRect(-halfW, -halfH, width, height);
    this.background.setDepth(-100);
    this.container.add(this.background);

    this.drawCheckerboard();
  }

  private drawCheckerboard(): void {
    const g = this.scene.add.graphics();
    const tileSize = 128;
    const alpha = 0.03;
    const size = 10000;

    for (let x = -size; x < size; x += tileSize) {
      for (let y = -size; y < size; y += tileSize) {
        const isEven = (Math.floor((x + size) / tileSize) + Math.floor((y + size) / tileSize)) % 2 === 0;
        if (isEven) {
          g.fillStyle(0x000000, alpha);
          g.fillRect(x, y, tileSize, tileSize);
        }
      }
    }
    g.setDepth(-99);
    this.container.add(g);
  }

  getWidth(): number { return this.worldWidth; }
  getHeight(): number { return this.worldHeight; }

  placeAsset(
    assetDef: AssetDefinition,
    x: number,
    y: number,
    rotation: number = 0,
    scale: number = 1,
    instanceId?: string
  ): PlacedAssetData {
    const placed: PlacedAssetData = {
      instanceId: instanceId || Phaser.Math.RND.uuid(),
      assetId: assetDef.id,
      x,
      y,
      rotation,
      scale,
      layer: assetDef.rendering.layer,
      zIndex: assetDef.rendering.zIndex || 10,
    };

    this.placedAssets.push(placed);
    this.renderPlacedAsset(placed, assetDef);
    this.sortDepth();
    return placed;
  }

  private renderPlacedAsset(data: PlacedAssetData, assetDef: AssetDefinition): Phaser.GameObjects.Image {
    const sprite = this.scene.add.image(data.x, data.y, data.assetId);
    sprite.setRotation(data.rotation);
    sprite.setScale(data.scale);
    sprite.setDepth(this.getLayerDepth(data.layer, data.zIndex));
    sprite.setData('instanceId', data.instanceId);
    sprite.setInteractive({ pixelPerfect: false, useHandCursor: true });
    sprite.setOrigin(0.5, 0.5);
    this.container.add(sprite);
    this.assetSprites.set(data.instanceId, sprite);
    return sprite;
  }

  private getLayerDepth(layer: string, zIndex: number): number {
    const layerIdx = LAYER_ORDER.indexOf(layer);
    return layerIdx >= 0 ? layerIdx * 100 + zIndex : 500 + zIndex;
  }

  private sortDepth(): void {
    this.container.sort('depth');
  }

  removeAsset(instanceId: string): boolean {
    const idx = this.placedAssets.findIndex(a => a.instanceId === instanceId);
    if (idx < 0) return false;

    this.placedAssets.splice(idx, 1);

    const sprite = this.assetSprites.get(instanceId);
    if (sprite) {
      sprite.destroy();
      this.assetSprites.delete(instanceId);
    }
    return true;
  }

  getAssetAt(x: number, y: number): PlacedAssetData | null {
    for (let i = this.placedAssets.length - 1; i >= 0; i--) {
      const asset = this.placedAssets[i];
      const sprite = this.assetSprites.get(asset.instanceId);
      if (!sprite) continue;

      const bounds = sprite.getBounds();
      if (bounds.contains(x, y)) {
        return asset;
      }
    }
    return null;
  }

  getSpriteByInstanceId(instanceId: string): Phaser.GameObjects.Image | undefined {
    return this.assetSprites.get(instanceId);
  }

  updateSpriteTransform(instanceId: string): void {
    const sprite = this.assetSprites.get(instanceId);
    const data = this.placedAssets.find(a => a.instanceId === instanceId);
    if (!sprite || !data) return;

    sprite.setPosition(data.x, data.y);
    sprite.setRotation(data.rotation);
    sprite.setScale(data.scale);
    sprite.setDepth(this.getLayerDepth(data.layer, data.zIndex));
  }

  updateAssetData(instanceId: string, updates: Partial<PlacedAssetData>): void {
    const data = this.placedAssets.find(a => a.instanceId === instanceId);
    if (!data) return;

    Object.assign(data, updates);
    this.updateSpriteTransform(instanceId);
    this.sortDepth();
  }

  getAllPlacedAssets(): PlacedAssetData[] {
    return [...this.placedAssets];
  }

  clearAll(): void {
    for (const [id, sprite] of this.assetSprites) {
      sprite.destroy();
    }
    this.assetSprites.clear();
    this.placedAssets = [];
  }

  rebuildFromData(assets: PlacedAssetData[], getAssetDef: (id: string) => AssetDefinition | undefined): void {
    this.clearAll();
    for (const data of assets) {
      const def = getAssetDef(data.assetId);
      if (def) {
        this.placeAsset(def, data.x, data.y, data.rotation, data.scale, data.instanceId);
      }
    }
  }

  getContainer(): Phaser.GameObjects.Container {
    return this.container;
  }

  getPlacedAsset(instanceId: string): PlacedAssetData | undefined {
    return this.placedAssets.find(a => a.instanceId === instanceId);
  }
}
