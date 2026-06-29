import Phaser from 'phaser';

export class CameraManager {
  private scene: Phaser.Scene;
  private camera: Phaser.Cameras.Scene2D.Camera;
  private minZoom = 0.15;
  private maxZoom = 4;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartX = 0;
  private camStartY = 0;
  private baseSpeed = 1200;

  // Smooth movement (direction inputs, -1/0/1)
  private moveDirX = 0;
  private moveDirY = 0;

  // Wheel zoom accumulation (for smooth-scroll mice)
  private wheelDelta = 0;
  private wheelPointer = { x: 0, y: 0 };

  // Left-click pan enabled (only in select mode)
  private leftPanEnabled = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.camera = scene.cameras.main;
    this.camera.setBounds(-50000, -50000, 100000, 100000);
    this.setZoom(0.8);
    this.setupInput();
  }

  update(delta: number): void {
    const dt = delta / 1000;
    if (this.moveDirX !== 0 || this.moveDirY !== 0) {
      const speed = this.baseSpeed / this.camera.zoom;
      let vx = this.moveDirX * speed;
      let vy = this.moveDirY * speed;
      if (this.moveDirX !== 0 && this.moveDirY !== 0) {
        const inv = 1 / Math.SQRT2;
        vx *= inv;
        vy *= inv;
      }
      this.camera.scrollX += vx * dt;
      this.camera.scrollY += vy * dt;
    }

    // Process wheel zoom (once per frame, threshold-based)
    if (Math.abs(this.wheelDelta) >= 120) {
      const factor = this.wheelDelta > 0 ? 0.88 : 1 / 0.88;
      this.wheelDelta = 0;
      this.zoomAt(factor, this.wheelPointer);
    }
  }

  setMoveDirX(dx: number): void {
    this.moveDirX = Phaser.Math.Clamp(dx, -1, 1);
  }

  setMoveDirY(dy: number): void {
    this.moveDirY = Phaser.Math.Clamp(dy, -1, 1);
  }

  setMoveDirection(dx: number, dy: number): void {
    this.moveDirX = Phaser.Math.Clamp(dx, -1, 1);
    this.moveDirY = Phaser.Math.Clamp(dy, -1, 1);
  }

  zoomIn(): void {
    this.zoomAt(1 / 0.88, null);
  }

  zoomOut(): void {
    this.zoomAt(0.88, null);
  }

  private zoomAt(factor: number, point: { x: number; y: number } | null): void {
    const oldZoom = this.camera.zoom;
    const newZoom = Phaser.Math.Clamp(oldZoom * factor, this.minZoom, this.maxZoom);
    if (newZoom === oldZoom) return;

    if (point) {
      const world = this.camera.getWorldPoint(point.x, point.y);
      this.camera.setZoom(newZoom);
      this.camera.scrollX = world.x - (point.x - this.camera.x) / newZoom;
      this.camera.scrollY = world.y - (point.y - this.camera.y) / newZoom;
    } else {
      const cx = this.camera.width / 2 / oldZoom + this.camera.scrollX;
      const cy = this.camera.height / 2 / oldZoom + this.camera.scrollY;
      this.camera.setZoom(newZoom);
      this.camera.scrollX = cx - this.camera.width / 2 / newZoom;
      this.camera.scrollY = cy - this.camera.height / 2 / newZoom;
    }

    this.emitZoomChanged();
  }

  private emitZoomChanged(): void {
    const el = document.getElementById('status-zoom');
    if (el) {
      el.textContent = `Zoom: ${Math.round(this.camera.zoom * 100)}%`;
    }
  }

  private setupInput(): void {
    const input = this.scene.input;

    input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: any[], _deltaX: number, deltaY: number) => {
      this.wheelDelta += deltaY;
      // Use activePointer for coords (updated on every DOM event)
      this.wheelPointer.x = this.scene.input.activePointer.x;
      this.wheelPointer.y = this.scene.input.activePointer.y;
    });

    // Unified drag: record start on pointerdown, activate on pointermove after threshold
    input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartX = this.camera.scrollX;
      this.camStartY = this.camera.scrollY;
    });

    input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging) {
        if (!pointer.isDown) return;
        const canDrag = pointer.middleButtonDown()
          || pointer.rightButtonDown()
          || (pointer.leftButtonDown() && (pointer.wasTouch || this.leftPanEnabled));
        if (!canDrag) return;
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (dx * dx + dy * dy > 25) { // threshold ~5px
          this.isDragging = true;
        }
      }
      if (this.isDragging) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        this.camera.scrollX = this.camStartX - dx / this.camera.zoom;
        this.camera.scrollY = this.camStartY - dy / this.camera.zoom;
      }
    });

    input.on('pointerup', () => {
      this.isDragging = false;
    });

    // Keyboard zoom
    input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.key === '+' || event.key === '=') {
        this.zoomIn();
      } else if (event.key === '-') {
        this.zoomOut();
      }
    });
  }

  setZoom(zoom: number): void {
    this.camera.setZoom(Phaser.Math.Clamp(zoom, this.minZoom, this.maxZoom));
    this.emitZoomChanged();
  }

  getZoom(): number {
    return this.camera.zoom;
  }

  followTarget(target: Phaser.GameObjects.GameObject, offsetX: number = 0, offsetY: number = 0): void {
    this.camera.startFollow(target as any, true, 0.09, 0.09, offsetX, offsetY);
  }

  stopFollow(): void {
    this.camera.stopFollow();
  }

  setLeftPanEnabled(enabled: boolean): void {
    this.leftPanEnabled = enabled;
  }

  isLeftPanEnabled(): boolean {
    return this.leftPanEnabled;
  }

  isCurrentlyDragging(): boolean {
    return this.isDragging;
  }

  getCamera(): Phaser.Cameras.Scene2D.Camera {
    return this.camera;
  }

  getScroll(): { x: number; y: number } {
    return { x: this.camera.scrollX, y: this.camera.scrollY };
  }

  screenToWorld(x: number, y: number): { x: number; y: number } {
    const p = this.camera.getWorldPoint(x, y);
    return { x: p.x, y: p.y };
  }
}
