import Phaser from 'phaser';
import { AssetManager } from '../managers/AssetManager';
import { MapManager } from '../managers/MapManager';
import { CameraManager } from '../managers/CameraManager';
import { CollisionSystem } from '../systems/CollisionSystem';
import { SaveLoadManager } from '../managers/SaveLoadManager';
import { PlacedAssetData } from '../types/PlacedAsset';
import { Toolbar } from '../ui/Toolbar';

const PLAYER_SPEED = 200;
const PLAYER_SIZE = 24;

export class ExploreScene extends Phaser.Scene {
  private assetManager!: AssetManager;
  private mapManager!: MapManager;
  private cameraManager!: CameraManager;
  private collisionSystem!: CollisionSystem;
  private saveLoadManager!: SaveLoadManager;
  private player!: Phaser.GameObjects.Image;
  private toolbar!: Toolbar;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private placedAssets: PlacedAssetData[] = [];
  private initialScroll!: { x: number; y: number };
  private initialZoom!: number;

  constructor() {
    super({ key: 'ExploreScene' });
  }

  init(data: {
    assetManager: AssetManager;
    placedAssets: PlacedAssetData[];
    cameraScroll: { x: number; y: number };
    cameraZoom: number;
  }): void {
    this.assetManager = data.assetManager;
    this.placedAssets = data.placedAssets || [];
    this.initialScroll = data.cameraScroll || { x: 0, y: 0 };
    this.initialZoom = data.cameraZoom || 1;
  }

  create(): void {
    this.mapManager = new MapManager(this, 10000, 10000);
    this.cameraManager = new CameraManager(this);
    this.collisionSystem = new CollisionSystem(this.mapManager, this.assetManager);
    this.saveLoadManager = new SaveLoadManager();

    this.mapManager.rebuildFromData(this.placedAssets, (id) =>
      this.assetManager.getAssetById(id)
    );
    this.collisionSystem.markDirty();

    this.createPlayer();

    this.cameraManager.getCamera().setZoom(this.initialZoom);

    this.cameraManager.followTarget(this.player);

    this.setupInput();
    this.setupUI();
  }

  private createPlayer(): void {
    const textureKey = 'explorer_idle_down';

    if (!this.textures.exists(textureKey)) {
      const g = this.add.graphics();
      g.fillStyle(0x4a90d9, 1);
      g.fillCircle(16, 16, 14);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(16, 10, 4);
      g.fillStyle(0x333333, 1);
      g.fillCircle(16, 10, 2);
      g.fillStyle(0x5a7a9a, 1);
      g.fillRect(8, 20, 16, 12);
      g.generateTexture(textureKey, 32, 32);
      g.destroy();
    }

    const cx = this.initialScroll.x + this.cameras.main.width / (2 * this.initialZoom);
    const cy = this.initialScroll.y + this.cameras.main.height / (2 * this.initialZoom);

    this.player = this.add.image(cx, cy, textureKey);
    this.player.setDepth(1000);
    this.player.setData('type', 'player');
  }

  private setupInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();

    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        this.switchToEditor();
      }
    });
  }

  private setupUI(): void {
    this.toolbar = new Toolbar();
    this.toolbar.setCallbacks({
      onSave: () => {},
      onLoad: () => {},
      onExport: () => {},
      onImport: () => {},
      onToggleMode: () => this.switchToEditor(),
      onToggleGrid: () => {},
      onToggleDelete: () => {},
      onRotate: () => {},
      onScreenshot: () => this.takeScreenshot(),
    });
    this.toolbar.showExploreUI();
    this.toolbar.updateModeLabel(true);
  }

  private switchToEditor(): void {
    this.scene.start('EditorScene', {
      assetManager: this.assetManager,
    });
  }

  update(_time: number, delta: number): void {
    if (!this.player) return;

    let dx = 0;
    let dy = 0;

    if (this.wasd.A.isDown || this.cursors.left.isDown) dx -= 1;
    if (this.wasd.D.isDown || this.cursors.right.isDown) dx += 1;
    if (this.wasd.W.isDown || this.cursors.up.isDown) dy -= 1;
    if (this.wasd.S.isDown || this.cursors.down.isDown) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    const dt = delta / 1000;
    const moveX = dx * PLAYER_SPEED * dt;
    const moveY = dy * PLAYER_SPEED * dt;

    const newX = this.player.x + moveX;
    const newY = this.player.y + moveY;

    const worldBounds = { w: 10000, h: 10000 };
    const clampedX = Phaser.Math.Clamp(newX, PLAYER_SIZE, worldBounds.w - PLAYER_SIZE);
    const clampedY = Phaser.Math.Clamp(newY, PLAYER_SIZE, worldBounds.h - PLAYER_SIZE);

    const canMoveX = !this.collisionSystem.checkCollision(
      clampedX - PLAYER_SIZE / 2,
      this.player.y - PLAYER_SIZE / 2,
      PLAYER_SIZE,
      PLAYER_SIZE
    );

    const canMoveY = !this.collisionSystem.checkCollision(
      this.player.x - PLAYER_SIZE / 2,
      clampedY - PLAYER_SIZE / 2,
      PLAYER_SIZE,
      PLAYER_SIZE
    );

    if (dx !== 0 && canMoveX) {
      this.player.x = clampedX;
    }

    if (dy !== 0 && canMoveY) {
      this.player.y = clampedY;
    }

    if (dx !== 0 || dy !== 0) {
      this.player.setRotation(dx !== 0 ? (dx > 0 ? 0 : Math.PI) : dy > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
  }

  private takeScreenshot(): void {
    const overlay = document.getElementById('ui-overlay');
    const wasHidden = overlay?.classList.contains('hidden');
    overlay?.classList.add('hidden');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.game.renderer.snapshot((snapshot: HTMLImageElement | Phaser.Display.Color) => {
          const src = (snapshot as HTMLImageElement).src;
          if (src) {
            const link = document.createElement('a');
            link.download = `worldcanvas_${Date.now()}.png`;
            link.href = src;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
          if (!wasHidden) overlay?.classList.remove('hidden');
        });
      });
    });
  }

  shutdown(): void {
    this.toolbar?.showEditorUI();
  }
}
