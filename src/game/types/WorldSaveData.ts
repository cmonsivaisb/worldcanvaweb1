import { PlacedAssetData } from './PlacedAsset';

export interface WorldMapData {
  width: number;
  height: number;
}

export interface WorldSaveData {
  worldName: string;
  version: string;
  map: WorldMapData;
  placedAssets: PlacedAssetData[];
}
