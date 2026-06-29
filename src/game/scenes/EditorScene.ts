import Phaser from 'phaser';
import { AssetManager } from '../managers/AssetManager';
import { MapManager } from '../managers/MapManager';
import { SaveLoadManager } from '../managers/SaveLoadManager';
import { CameraManager } from '../managers/CameraManager';
import { InputManager } from '../managers/InputManager';
import { PlacementSystem } from '../systems/PlacementSystem';
import { SelectionSystem } from '../systems/SelectionSystem';
import { GridSystem } from '../systems/GridSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { AssetPalette } from '../ui/AssetPalette';
import { Toolbar } from '../ui/Toolbar';
import { EditorUI } from '../ui/EditorUI';
import { AssetDefinition } from '../types/AssetDefinition';

export class EditorScene extends Phaser.Scene {
  private assetManager!: AssetManager;
  private mapManager!: MapManager;
  private saveLoadManager!: SaveLoadManager;
  private cameraManager!: CameraManager;
  private inputManager!: InputManager;
  private placementSystem!: PlacementSystem;
  private selectionSystem!: SelectionSystem;
  private gridSystem!: GridSystem;
  private collisionSystem!: CollisionSystem;
  private assetPalette!: AssetPalette;
  private toolbar!: Toolbar;
  private editorUI!: EditorUI;

  private deleteMode = false;
  private isPlacing = false;
  private initialized = false;
  private leftClicked = false;

  constructor() {
    super({ key: 'EditorScene' });
  }

  create(data?: { assetManager?: AssetManager }): void {
    if (data?.assetManager) {
      this.assetManager = data.assetManager;
    } else {
      this.assetManager = new AssetManager(this);
    }

    this.mapManager = new MapManager(this, 100000, 100000);
    this.saveLoadManager = new SaveLoadManager();
    this.cameraManager = new CameraManager(this);
    this.inputManager = new InputManager(this);
    this.placementSystem = new PlacementSystem(this);
    this.selectionSystem = new SelectionSystem(this, this.mapManager);
    this.gridSystem = new GridSystem(this, 10000, 10000);
    this.collisionSystem = new CollisionSystem(this.mapManager, this.assetManager);
    this.editorUI = new EditorUI();
    this.editorUI.init(this.input);

    this.deleteMode = false;
    this.isPlacing = false;

    this.setupUI();
    this.setupInput();

    this.gridSystem.setVisible(true);

    if (!this.assetManager.isLoaded()) {
      this.loadingSequence();
    } else {
      this.setupCategories();
    }

    this.editorUI.setTool('select');
    this.cameraManager.setLeftPanEnabled(true);

    this.cameras.main.setBackgroundColor('#2d5a27');

    this.initialized = true;
  }

  private async loadingSequence(): Promise<void> {
    await this.assetManager.loadCatalog();
    this.assetManager.preloadAssets(this);

    return new Promise((resolve) => {
      this.load.once('complete', () => {
        this.setupCategories();
        resolve();
      });
      this.load.start();
    });
  }

  private setupUI(): void {
    this.toolbar = new Toolbar();
    this.toolbar.setCallbacks({
      onSave: () => this.handleSave(),
      onLoad: () => this.handleLoad(),
      onExport: () => this.handleExport(),
      onImport: () => this.handleImport(),
      onToggleMode: () => this.switchToExplore(),
      onToggleGrid: () => this.toggleGrid(),
      onToggleDelete: () => this.toggleDeleteMode(),
      onRotate: () => this.rotateSelected(),
      onScreenshot: () => this.takeScreenshot(),
      onToolSelect: () => this.cancelSelection(),
      onToolPlace: () => this.focusPlaceTool(),
      onToolDelete: () => this.toggleDeleteMode(),
    });

    this.toolbar.showEditorUI();
    this.toolbar.updateModeLabel(false);

    this.assetPalette = new AssetPalette('asset-grid', (asset) => {
      this.selectAsset(asset);
    });

    this.setupCategoryButtons();
    this.setupControlsPanel();
    this.setupStatusBarButtons();
    this.setupGuide();
  }

  private setupCategoryButtons(): void {
    if (!this.assetManager.isLoaded()) return;

    const categories = this.assetManager.getCategories();
    const container = document.getElementById('category-list');
    if (!container) return;

    container.innerHTML = '';

    for (const cat of categories) {
      const btn = document.createElement('button');
      btn.className = 'category-btn';
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const assets = this.assetManager.getAssetsByCategory(cat);
        this.assetPalette.showCategory(cat, assets);
      });
      container.appendChild(btn);
    }

    if (categories.length > 0) {
      const firstBtn = container.querySelector('.category-btn') as HTMLButtonElement;
      if (firstBtn) {
        firstBtn.click();
      }
    }
  }

  private setupCategories(): void {
    this.setupCategoryButtons();
    const categories = this.assetManager.getCategories();
    if (categories.length > 0) {
      const assets = this.assetManager.getAssetsByCategory(categories[0]);
      this.assetPalette.showCategory(categories[0], assets);
    }
  }

  private setupControlsPanel(): void {
    const bindDir = (id: string, dx: number, dy: number): void => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.cameraManager.setMoveDirX(dx); this.cameraManager.setMoveDirY(dy); });
      el.addEventListener('pointerup', () => { if (dx) this.cameraManager.setMoveDirX(0); if (dy) this.cameraManager.setMoveDirY(0); });
      el.addEventListener('pointerleave', () => { if (dx) this.cameraManager.setMoveDirX(0); if (dy) this.cameraManager.setMoveDirY(0); });
    };
    bindDir('ctrl-up', 0, -1);
    bindDir('ctrl-down', 0, 1);
    bindDir('ctrl-left', -1, 0);
    bindDir('ctrl-right', 1, 0);

    document.getElementById('ctrl-zoom-in')?.addEventListener('click', () => this.cameraManager.zoomIn());
    document.getElementById('ctrl-zoom-out')?.addEventListener('click', () => this.cameraManager.zoomOut());
  }

  private setupStatusBarButtons(): void {
    document.getElementById('sel-scale-up')?.addEventListener('click', () => this.scaleSelectedUp());
    document.getElementById('sel-scale-down')?.addEventListener('click', () => this.scaleSelectedDown());
    document.getElementById('sel-rot-btn')?.addEventListener('click', () => this.rotateSelected());
  }

  private showSelectionPanel(scale: number, rotation: number): void {
    document.getElementById('selection-panel')?.classList.remove('hidden');
    this.updateSelectionPanelValues(scale, rotation);
  }

  private hideSelectionPanel(): void {
    document.getElementById('selection-panel')?.classList.add('hidden');
  }

  private updateSelectionPanelValues(scale: number, rotation: number): void {
    const sv = document.getElementById('sel-scale-val');
    if (sv) sv.textContent = scale.toFixed(1);
    const rv = document.getElementById('sel-rot-val');
    if (rv) rv.textContent = `${Math.round(rotation * 180 / Math.PI)}°`;
  }

  private setupGuide(): void {
    const overlay = document.getElementById('guide-overlay');
    const open = () => overlay?.classList.remove('hidden');
    const close = () => overlay?.classList.add('hidden');

    document.getElementById('btn-guide')?.addEventListener('click', open);
    document.getElementById('guide-close')?.addEventListener('click', close);
    overlay?.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  }

  private setupInput(): void {
    this.inputManager.setActions({
      onMoveUp: () => this.cameraManager.setMoveDirY(-1),
      onMoveDown: () => this.cameraManager.setMoveDirY(1),
      onMoveLeft: () => this.cameraManager.setMoveDirX(-1),
      onMoveRight: () => this.cameraManager.setMoveDirX(1),
      onMoveStopX: () => this.cameraManager.setMoveDirX(0),
      onMoveStopY: () => this.cameraManager.setMoveDirY(0),
      onRotate: () => this.rotateSelected(),
      onScaleUp: () => this.scaleSelectedUp(),
      onScaleDown: () => this.scaleSelectedDown(),
      onToggleGrid: () => this.toggleGrid(),
      onToggleDelete: () => this.toggleDeleteMode(),
      onSave: () => this.handleSave(),
      onLoad: () => this.handleLoad(),
      onToggleMode: () => this.switchToExplore(),
      onEscape: () => this.cancelSelection(),
      onDelete: () => this.deleteSelected(),
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonDown() && !pointer.wasTouch) {
        this.leftClicked = true;
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.leftClicked) {
        this.leftClicked = false;
        // If the pointer moved significantly, it was a drag (handled by CameraManager)
        if (pointer.getDistance() > 5) return;
        this.handleLeftClick(pointer);
      }
    });

    const canvas = this.game.canvas;
    canvas.addEventListener('contextmenu', (e: Event) => e.preventDefault());

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const world = this.cameraManager.screenToWorld(pointer.x, pointer.y);
      if (this.isPlacing) {
        this.placementSystem.updatePreview(world.x, world.y);
      }
      let snapInfo = '';
      if (this.isPlacing && this.placementSystem.isSnapToGrid()) {
        const snapped = this.placementSystem.getPlacementPosition(world.x, world.y);
        snapInfo = ` (snap: ${Math.round(snapped.x)}, ${Math.round(snapped.y)})`;
      }
      this.editorUI.setCursorPosition(world.x, world.y, snapInfo);
    });
  }

  private handleLeftClick(pointer: Phaser.Input.Pointer): void {
    const world = this.cameraManager.screenToWorld(pointer.x, pointer.y);

    if (this.deleteMode) {
      const asset = this.mapManager.getAssetAt(world.x, world.y);
      if (asset) {
        this.mapManager.removeAsset(asset.instanceId);
        this.collisionSystem.markDirty();
        this.selectionSystem.deselect();
      }
      return;
    }

    if (this.isPlacing && this.placementSystem.getCurrentAsset()) {
      const pos = this.placementSystem.getPlacementPosition(world.x, world.y);
      const assetDef = this.placementSystem.getCurrentAsset()!;
      const placed = this.mapManager.placeAsset(
        assetDef,
        pos.x,
        pos.y,
        this.placementSystem.getCurrentRotation(),
        this.placementSystem.getCurrentScale()
      );
      this.collisionSystem.markDirty();
      return;
    }

    const clicked = this.mapManager.getAssetAt(world.x, world.y);
    if (clicked) {
      this.selectionSystem.selectById(clicked.instanceId);
      this.editorUI.setTool('select');
      this.toolbar.setActiveTool('select');
      this.updateStatusForSelected();
    } else {
      this.selectionSystem.deselect();
      this.hideSelectionPanel();
      this.editorUI.setTool('select');
      this.toolbar.setActiveTool('select');
      this.editorUI.updateStatusBar({ selectedAsset: undefined });
    }
  }

  private selectAsset(asset: AssetDefinition): void {
    this.placementSystem.selectAsset(asset);
    this.isPlacing = true;
    this.deleteMode = false;
    this.selectionSystem.deselect();
    this.cameraManager.setLeftPanEnabled(false);

    this.editorUI.setTool('place');
    this.toolbar.setActiveTool('place');

    this.editorUI.updateStatusBar({
      selectedAsset: `Colocar: ${asset.displayName}`,
      rotation: 0,
      scale: 1,
    });
    this.showSelectionPanel(1, 0);
  }

  private cancelSelection(): void {
    this.placementSystem.clearSelection();
    this.isPlacing = false;
    this.cameraManager.setLeftPanEnabled(true);
    this.hideSelectionPanel();
    if (!this.deleteMode) {
      this.editorUI.setTool('select');
      this.toolbar.setActiveTool('select');
    }
    this.selectionSystem.deselect();
    this.assetPalette.clearSelection();
    this.editorUI.updateStatusBar({ selectedAsset: undefined });
  }

  private deleteSelected(): void {
    if (this.deleteMode) return;
    if (this.selectionSystem.deleteSelected()) {
      this.collisionSystem.markDirty();
      this.hideSelectionPanel();
      this.editorUI.updateStatusBar({ selectedAsset: undefined });
    }
  }

  private rotateSelected(): void {
    if (this.isPlacing) {
      this.placementSystem.rotate(true);
      const rot = this.placementSystem.getCurrentRotation();
      this.editorUI.updateStatusBar({ rotation: rot });
      this.updateSelectionPanelValues(this.placementSystem.getCurrentScale(), rot);
      return;
    }

    const selected = this.selectionSystem.getSelectedAsset();
    if (selected) {
      const newRotation = selected.rotation + Math.PI / 2;
      this.mapManager.updateAssetData(selected.instanceId, { rotation: newRotation });
      this.selectionSystem.refreshVisual();
      this.collisionSystem.markDirty();
      this.editorUI.updateStatusBar({ rotation: newRotation });
      this.updateSelectionPanelValues(selected.scale, newRotation);
    }
  }

  private scaleSelectedUp(): void {
    if (this.isPlacing) {
      this.placementSystem.scaleUp();
      const scale = this.placementSystem.getCurrentScale();
      this.editorUI.updateStatusBar({ scale });
      this.updateSelectionPanelValues(scale, this.placementSystem.getCurrentRotation());
      return;
    }

    const selected = this.selectionSystem.getSelectedAsset();
    if (selected) {
      const newScale = Math.min(1.5, selected.scale + 0.1);
      this.mapManager.updateAssetData(selected.instanceId, { scale: newScale });
      this.selectionSystem.refreshVisual();
      this.collisionSystem.markDirty();
      this.editorUI.updateStatusBar({ scale: newScale });
      this.updateSelectionPanelValues(newScale, selected.rotation);
    }
  }

  private scaleSelectedDown(): void {
    if (this.isPlacing) {
      this.placementSystem.scaleDown();
      const scale = this.placementSystem.getCurrentScale();
      this.editorUI.updateStatusBar({ scale });
      this.updateSelectionPanelValues(scale, this.placementSystem.getCurrentRotation());
      return;
    }

    const selected = this.selectionSystem.getSelectedAsset();
    if (selected) {
      const newScale = Math.max(0.5, selected.scale - 0.1);
      this.mapManager.updateAssetData(selected.instanceId, { scale: newScale });
      this.selectionSystem.refreshVisual();
      this.collisionSystem.markDirty();
      this.editorUI.updateStatusBar({ scale: newScale });
      this.updateSelectionPanelValues(newScale, selected.rotation);
    }
  }

  private toggleGrid(): void {
    this.gridSystem.toggle();
    this.editorUI.updateStatusBar({ gridOn: this.gridSystem.isVisible() });
  }

  private toggleDeleteMode(): void {
    this.deleteMode = !this.deleteMode;
    this.isPlacing = false;
    this.placementSystem.clearSelection();
    this.assetPalette.clearSelection();
    this.selectionSystem.deselect();
    this.hideSelectionPanel();
    this.cameraManager.setLeftPanEnabled(!this.deleteMode);
    if (this.deleteMode) {
      this.editorUI.setTool('delete');
      this.toolbar.setActiveTool('delete');
    } else {
      this.editorUI.setTool('select');
      this.toolbar.setActiveTool('select');
    }
    this.editorUI.updateStatusBar({ deleteOn: this.deleteMode, selectedAsset: undefined });
  }

  private focusPlaceTool(): void {
    this.deleteMode = false;
    this.isPlacing = false;
    this.placementSystem.clearSelection();
    this.selectionSystem.deselect();
    this.hideSelectionPanel();
    this.cameraManager.setLeftPanEnabled(true);
    this.editorUI.setTool('select');
    this.toolbar.setActiveTool('select');
    this.editorUI.updateStatusBar({ deleteOn: false, selectedAsset: 'Selecciona un asset del panel' });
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

  private updateStatusForSelected(): void {
    const selected = this.selectionSystem.getSelectedAsset();
    if (selected) {
      this.editorUI.updateStatusBar({
        selectedAsset: `ID: ${selected.assetId}`,
        rotation: selected.rotation,
        scale: selected.scale,
      });
      this.showSelectionPanel(selected.scale, selected.rotation);
    }
  }

  private handleSave(): void {
    const saveData = this.saveLoadManager.createEmptySave();
    saveData.placedAssets = this.mapManager.getAllPlacedAssets();
    this.saveLoadManager.saveToLocalStorage(saveData);
  }

  private handleLoad(): void {
    const data = this.saveLoadManager.loadFromLocalStorage();
    if (data) {
      this.mapManager.rebuildFromData(data.placedAssets, (id) =>
        this.assetManager.getAssetById(id)
      );
      this.collisionSystem.markDirty();
      this.selectionSystem.deselect();
    }
  }

  private handleExport(): void {
    const saveData = this.saveLoadManager.createEmptySave();
    saveData.placedAssets = this.mapManager.getAllPlacedAssets();
    this.saveLoadManager.exportToJSON(saveData);
  }

  private async handleImport(): Promise<void> {
    const data = await this.saveLoadManager.importFromJSON();
    if (data) {
      this.mapManager.rebuildFromData(data.placedAssets, (id) =>
        this.assetManager.getAssetById(id)
      );
      this.collisionSystem.markDirty();
      this.selectionSystem.deselect();
    }
  }

  private switchToExplore(): void {
    this.placementSystem.setActive(false);
    this.inputManager.setActions({});

    this.scene.start('ExploreScene', {
      assetManager: this.assetManager,
      placedAssets: this.mapManager.getAllPlacedAssets(),
      cameraScroll: this.cameraManager.getScroll(),
      cameraZoom: this.cameraManager.getZoom(),
    });
  }

  update(time: number, delta: number): void {
    if (!this.initialized) return;
    this.cameraManager.update(delta);
    this.inputManager.update();
    this.selectionSystem.update(time, delta);
  }

  shutdown(): void {
    if (this.placementSystem) this.placementSystem.destroy();
    if (this.selectionSystem) this.selectionSystem.destroy();
    if (this.gridSystem) this.gridSystem.destroy();
  }
}
