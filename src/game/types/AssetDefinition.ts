export interface AssetSize {
  width: number;
  height: number;
}

export interface AssetPlacement {
  snapToGrid: boolean;
  gridSize: number;
  rotatable: boolean;
  scalable: boolean;
  minScale: number;
  maxScale: number;
}

export interface AssetCollision {
  enabled: boolean;
}

export interface AssetRendering {
  layer: string;
  zIndex: number;
}

export interface AssetDefinition {
  id: string;
  displayName: string;
  category: string;
  subcategory: string;
  type: string;
  file: string;
  thumbnail: string;
  size: AssetSize;
  placement: AssetPlacement;
  collision: AssetCollision;
  rendering: AssetRendering;
  tags: string[];
}
