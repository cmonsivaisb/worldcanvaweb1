import { AssetDefinition } from '../types/AssetDefinition';

export class AssetPalette {
  private container: HTMLElement;
  private onSelect: (asset: AssetDefinition) => void;
  private currentCategory: string | null = null;
  private currentAssets: AssetDefinition[] = [];
  private baseUrl = '/';

  constructor(containerId: string, onSelect: (asset: AssetDefinition) => void) {
    this.container = document.getElementById(containerId) as HTMLElement;
    this.onSelect = onSelect;
  }

  showCategory(category: string, assets: AssetDefinition[]): void {
    this.currentCategory = category;
    this.currentAssets = assets;
    this.render();
  }

  refresh(assets: AssetDefinition[]): void {
    this.currentAssets = assets;
    this.render();
  }

  private render(): void {
    this.container.innerHTML = '';

    if (this.currentAssets.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'asset-panel-empty';
      empty.textContent = 'Sin assets en esta categoría';
      this.container.appendChild(empty);
      return;
    }

    const header = document.createElement('div');
    header.className = 'asset-panel-header';
    header.textContent = `${this.currentCategory || 'Assets'} (${this.currentAssets.length})`;
    this.container.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'asset-grid-items';

    for (const asset of this.currentAssets) {
      const slot = document.createElement('div');
      slot.className = 'asset-slot';
      slot.title = asset.displayName;

      const imgWrap = document.createElement('div');
      imgWrap.className = 'asset-thumb-wrap';

      const img = document.createElement('img');
      img.alt = asset.displayName;
      img.className = 'asset-thumbnail';
      img.draggable = false;
      img.loading = 'eager';

      img.onerror = () => {
        img.style.display = 'none';
        const fb = document.createElement('div');
        fb.className = 'asset-thumb-fallback';
        fb.textContent = asset.displayName.charAt(0).toUpperCase();
        fb.style.backgroundColor = this.getCategoryColor(asset.category);
        if (!imgWrap.querySelector('.asset-thumb-fallback')) {
          imgWrap.appendChild(fb);
        }
      };

      img.src = this.resolveUrl(asset.thumbnail);

      const label = document.createElement('span');
      label.className = 'asset-label';
      label.textContent = asset.displayName;

      imgWrap.appendChild(img);
      slot.appendChild(imgWrap);
      slot.appendChild(label);

      slot.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.asset-slot').forEach(s => s.classList.remove('selected'));
        slot.classList.add('selected');
        this.onSelect(asset);
      });

      grid.appendChild(slot);
    }

    this.container.appendChild(grid);
  }

  private resolveUrl(path: string): string {
    if (path.startsWith('/')) return path;
    return this.baseUrl + path;
  }

  private getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      'Terreno': '#5a8f4a',
      'Naturaleza': '#3d7a3d',
      'Medieval': '#8b6b4a',
      'Moderno': '#6b8fa0',
      'Antiguo / Ruinas': '#9a8a7a',
      'Fantasía': '#7a4a8b',
      'Sci-fi': '#4a6b8b',
      'Decoración': '#8b7a4a',
    };
    return colors[category] || '#888888';
  }

  clearSelection(): void {
    document.querySelectorAll('.asset-slot').forEach(s => s.classList.remove('selected'));
  }
}
