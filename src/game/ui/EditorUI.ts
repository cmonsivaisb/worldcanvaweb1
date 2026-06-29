import Phaser from 'phaser';

export class EditorUI {
  private input: Phaser.Input.InputPlugin | null = null;

  init(input: Phaser.Input.InputPlugin): void {
    this.input = input;
  }

  updateStatusBar(info: {
    selectedAsset?: string;
    rotation?: number;
    scale?: number;
    gridOn?: boolean;
    deleteOn?: boolean;
    coords?: { x: number; y: number };
  }): void {
    if (info.selectedAsset !== undefined) {
      const el = document.getElementById('status-selection');
      if (el) el.textContent = info.selectedAsset || 'Ningún asset seleccionado';
    }

    if (info.rotation !== undefined) {
      const el = document.getElementById('status-rotation');
      if (el) el.textContent = `Rot: ${Math.round(info.rotation * 180 / Math.PI)}°`;
    }

    if (info.scale !== undefined) {
      const el = document.getElementById('status-scale');
      if (el) el.textContent = `Esc: ${info.scale.toFixed(2)}`;
    }

    if (info.gridOn !== undefined) {
      const el = document.getElementById('status-grid');
      if (el) el.textContent = `Grid: ${info.gridOn ? 'ON' : 'OFF'}`;
    }

    if (info.deleteOn !== undefined) {
      const el = document.getElementById('status-delete');
      if (el) {
        el.textContent = `Borrar: ${info.deleteOn ? 'ON' : 'OFF'}`;
        el.style.color = info.deleteOn ? '#f44336' : '#777';
      }
    }

    if (info.coords) {
      const el = document.getElementById('status-coords');
      if (el) el.textContent = `X: ${Math.round(info.coords.x)}  Y: ${Math.round(info.coords.y)}`;
    }
  }

  setCursorPosition(x: number, y: number, extra?: string): void {
    const el = document.getElementById('status-coords');
    if (el) el.textContent = `X: ${Math.round(x)}  Y: ${Math.round(y)}${extra || ''}`;
  }

  setTool(tool: 'select' | 'place' | 'delete'): void {
    const indicator = document.getElementById('tool-indicator');
    if (!indicator) return;

    indicator.className = 'tool-indicator';
    switch (tool) {
      case 'select':
        indicator.classList.add('tool-select');
        indicator.textContent = 'Seleccionar';
        this.input?.setDefaultCursor('default');
        break;
      case 'place':
        indicator.classList.add('tool-place');
        indicator.textContent = 'Colocar';
        this.input?.setDefaultCursor('crosshair');
        break;
      case 'delete':
        indicator.classList.add('tool-delete');
        indicator.textContent = 'Borrar';
        this.input?.setDefaultCursor('pointer');
        break;
    }
  }
}
