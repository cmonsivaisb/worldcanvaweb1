import { WorldSaveData } from '../types/WorldSaveData';
import { PlacedAssetData } from '../types/PlacedAsset';

const SAVE_KEY = 'worldcanvas_save';
const CURRENT_VERSION = '0.1.0';

export class SaveLoadManager {
  private defaultWorldName: string;

  constructor(worldName: string = 'Mi Mundo') {
    this.defaultWorldName = worldName;
  }

  saveToLocalStorage(data: WorldSaveData): void {
    try {
      data.version = CURRENT_VERSION;
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      console.log('World saved to localStorage');
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  loadFromLocalStorage(): WorldSaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data: WorldSaveData = JSON.parse(raw);
      console.log('World loaded from localStorage');
      return data;
    } catch (e) {
      console.error('Failed to load from localStorage:', e);
      return null;
    }
  }

  exportToJSON(data: WorldSaveData): void {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.worldName.replace(/\s+/g, '_')}.worldcanvas.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  importFromJSON(): Promise<WorldSaveData | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (e: Event) => {
        const target = e.target as HTMLInputElement;
        if (!target.files || target.files.length === 0) {
          resolve(null);
          return;
        }
        try {
          const text = await target.files[0].text();
          const data: WorldSaveData = JSON.parse(text);
          resolve(data);
        } catch (err) {
          console.error('Failed to import JSON:', err);
          resolve(null);
        }
      };
      input.click();
    });
  }

  createEmptySave(worldName?: string): WorldSaveData {
    return {
      worldName: worldName || this.defaultWorldName,
      version: CURRENT_VERSION,
      map: { width: 10000, height: 10000 },
      placedAssets: [],
    };
  }

  exists(): boolean {
    return localStorage.getItem(SAVE_KEY) !== null;
  }
}
