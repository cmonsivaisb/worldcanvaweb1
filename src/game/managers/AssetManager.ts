import Phaser from 'phaser';
import { AssetDefinition } from '../types/AssetDefinition';

export class AssetManager {
  private scene: Phaser.Scene;
  private catalog: AssetDefinition[] = [];
  private loaded = false;
  private categoryMap: Map<string, AssetDefinition[]> = new Map();
  private idMap: Map<string, AssetDefinition> = new Map();
  private fallbackTexture: string | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  async loadCatalog(): Promise<void> {
    try {
      const response = await fetch('assets/asset_catalog.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.catalog = await response.json();
    } catch (err) {
      console.warn('Could not load asset catalog, using empty catalog:', err);
      this.catalog = [];
    }

    for (const asset of this.catalog) {
      if (!this.categoryMap.has(asset.category)) {
        this.categoryMap.set(asset.category, []);
      }
      this.categoryMap.get(asset.category)!.push(asset);
      this.idMap.set(asset.id, asset);
    }

    this.loaded = true;
  }

  getCategories(): string[] {
    return Array.from(this.categoryMap.keys());
  }

  getAssetsByCategory(category: string): AssetDefinition[] {
    return this.categoryMap.get(category) || [];
  }

  getAssetById(id: string): AssetDefinition | undefined {
    return this.idMap.get(id);
  }

  getAllAssets(): AssetDefinition[] {
    return this.catalog;
  }

  preloadAssets(scene: Phaser.Scene): void {
    for (const asset of this.catalog) {
      try {
        scene.load.image(asset.id, asset.file);
      } catch (e) {
        console.warn(`Failed to queue asset: ${asset.id}`);
      }
    }
  }

  createFallbackTexture(): string {
    const key = '__fallback_asset';
    if (this.fallbackTexture === key) return key;

    const g = this.scene.add.graphics();
    g.fillStyle(0xcccccc, 1);
    g.fillRect(0, 0, 64, 64);
    g.lineStyle(2, 0x999999, 1);
    g.strokeRect(0, 0, 64, 64);
    g.lineBetween(0, 0, 64, 64);
    g.lineBetween(64, 0, 0, 64);
    g.generateTexture(key, 64, 64);
    g.destroy();

    this.fallbackTexture = key;
    return key;
  }

  getTextureKey(assetId: string): string {
    if (this.scene.textures.exists(assetId)) return assetId;
    return this.createFallbackTexture();
  }

  isLoaded(): boolean {
    return this.loaded;
  }
}
