import Phaser from 'phaser';

export interface InputActions {
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onMoveStopX?: () => void;
  onMoveStopY?: () => void;
  onRotate?: () => void;
  onScaleUp?: () => void;
  onScaleDown?: () => void;
  onToggleGrid?: () => void;
  onToggleDelete?: () => void;
  onDelete?: () => void;
  onSave?: () => void;
  onLoad?: () => void;
  onToggleMode?: () => void;
  onEscape?: () => void;
  onPlace?: () => void;
  onCancelPlacement?: () => void;
}

export class InputManager {
  private scene: Phaser.Scene;
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private actions: InputActions = {};

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.setupKeys();
  }

  private setupKeys(): void {
    const kb = this.scene.input.keyboard!;

    this.keys = {
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      R: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      Q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      G: kb.addKey(Phaser.Input.Keyboard.KeyCodes.G),
      B: kb.addKey(Phaser.Input.Keyboard.KeyCodes.B),
      TAB: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB),
      ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      DELETE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DELETE),
      UP: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      DOWN: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      LEFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      RIGHT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
    };

    this.scene.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) {
        if (event.key === 's') { event.preventDefault(); this.actions.onSave?.(); }
        if (event.key === 'o') { event.preventDefault(); this.actions.onLoad?.(); }
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        this.actions.onToggleMode?.();
      }
    });
  }

  setActions(actions: InputActions): void {
    this.actions = actions;
  }

  update(): void {
    const isWPressed = this.keys.W.isDown || this.keys.UP.isDown;
    const isSPressed = this.keys.S.isDown || this.keys.DOWN.isDown;
    const isAPressed = this.keys.A.isDown || this.keys.LEFT.isDown;
    const isDPressed = this.keys.D.isDown || this.keys.RIGHT.isDown;

    if (isWPressed) this.actions.onMoveUp?.();
    if (isSPressed) this.actions.onMoveDown?.();
    if (isAPressed) this.actions.onMoveLeft?.();
    if (isDPressed) this.actions.onMoveRight?.();

    if (!isWPressed && !isSPressed) this.actions.onMoveStopY?.();
    if (!isAPressed && !isDPressed) this.actions.onMoveStopX?.();

    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) this.actions.onRotate?.();
    if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) this.actions.onScaleDown?.();
    if (Phaser.Input.Keyboard.JustDown(this.keys.E)) this.actions.onScaleUp?.();
    if (Phaser.Input.Keyboard.JustDown(this.keys.G)) this.actions.onToggleGrid?.();
    if (Phaser.Input.Keyboard.JustDown(this.keys.B)) this.actions.onToggleDelete?.();
    if (Phaser.Input.Keyboard.JustDown(this.keys.ESC)) this.actions.onEscape?.();
    if (Phaser.Input.Keyboard.JustDown(this.keys.DELETE)) this.actions.onDelete?.();
  }
}
