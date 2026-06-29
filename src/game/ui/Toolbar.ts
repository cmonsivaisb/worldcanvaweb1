export interface ToolbarCallbacks {
  onSave: () => void;
  onLoad: () => void;
  onExport: () => void;
  onImport: () => void;
  onToggleMode: () => void;
  onToggleGrid: () => void;
  onToggleDelete: () => void;
  onRotate: () => void;
  onScreenshot?: () => void;
  onToolSelect?: () => void;
  onToolPlace?: () => void;
  onToolDelete?: () => void;
}

export class Toolbar {
  private callbacks: ToolbarCallbacks | null = null;

  constructor() {
    this.setupButtons();
  }

  setCallbacks(callbacks: ToolbarCallbacks): void {
    this.callbacks = callbacks;
  }

  private setupButtons(): void {
    document.getElementById('btn-save')?.addEventListener('click', () => this.callbacks?.onSave());
    document.getElementById('btn-load')?.addEventListener('click', () => this.callbacks?.onLoad());
    document.getElementById('btn-export')?.addEventListener('click', () => this.callbacks?.onExport());
    document.getElementById('btn-import')?.addEventListener('click', () => this.callbacks?.onImport());
    document.getElementById('btn-toggle-mode')?.addEventListener('click', () => this.callbacks?.onToggleMode());
    document.getElementById('btn-grid')?.addEventListener('click', () => this.callbacks?.onToggleGrid());
    document.getElementById('btn-screenshot')?.addEventListener('click', () => this.callbacks?.onScreenshot?.());
    document.getElementById('btn-tool-select')?.addEventListener('click', () => this.callbacks?.onToolSelect?.());
    document.getElementById('btn-tool-place')?.addEventListener('click', () => this.callbacks?.onToolPlace?.());
    document.getElementById('btn-tool-delete')?.addEventListener('click', () => this.callbacks?.onToolDelete?.());
  }

  setActiveTool(tool: 'select' | 'place' | 'delete'): void {
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('tool-btn-active'));
    const id = tool === 'select' ? 'btn-tool-select' : tool === 'place' ? 'btn-tool-place' : 'btn-tool-delete';
    const btn = document.getElementById(id);
    if (btn) {
      btn.classList.add('tool-btn-active');
      btn.setAttribute('data-tool', tool);
    }
  }

  updateModeLabel(isExplore: boolean): void {
    const btn = document.getElementById('btn-toggle-mode');
    const indicator = document.getElementById('mode-indicator');
    if (btn) {
      btn.textContent = isExplore ? '✏️ Editar' : '🌍 Explorar';
    }
    if (indicator) {
      indicator.textContent = isExplore ? 'Modo Exploración' : 'Modo Creador';
      indicator.className = isExplore ? 'mode-explore' : 'mode-creator';
    }
  }

  showEditorUI(): void {
    document.getElementById('editor-panel')?.classList.remove('hidden');
    document.getElementById('status-bar')?.classList.remove('hidden');
    document.getElementById('controls-panel')?.classList.remove('hidden');
    document.getElementById('explore-hud')?.classList.add('hidden');
    document.getElementById('tool-btn-group')?.classList.remove('hidden');
    document.getElementById('btn-screenshot')?.classList.remove('hidden');
  }

  showExploreUI(): void {
    document.getElementById('editor-panel')?.classList.add('hidden');
    document.getElementById('status-bar')?.classList.add('hidden');
    document.getElementById('controls-panel')?.classList.add('hidden');
    document.getElementById('explore-hud')?.classList.remove('hidden');
    document.getElementById('tool-btn-group')?.classList.add('hidden');
    document.getElementById('btn-screenshot')?.classList.remove('hidden');
  }
}
