import { InputAsset, OutputAsset } from '../types';
import { AssetKeyGenerator } from './utils/AssetKeyGenerator';

export class AssetManager {
  private assets: Map<string, InputAsset | OutputAsset> = new Map();

  addAsset(asset: InputAsset | OutputAsset): void {
    const key = this.generateAssetKey(asset);
    this.assets.set(key, asset);
  }

  setAssets(assets: Array<InputAsset | OutputAsset>): void {
    this.assets.clear();
    assets.forEach((asset) => {
      const key = this.generateAssetKey(asset);
      this.assets.set(key, asset);
    });
  }

  getAssets(): Array<InputAsset | OutputAsset> {
    return Array.from(this.assets.values());
  }

  getAsset(key: string): InputAsset | OutputAsset | undefined {
    return this.assets.get(key);
  }

  removeAsset(key: string): boolean {
    return this.assets.delete(key);
  }

  clearAssets(): void {
    this.assets.clear();
  }

  getAssetCount(): number {
    return this.assets.size;
  }

  private generateAssetKey(asset: InputAsset | OutputAsset): string {
    return AssetKeyGenerator.generateKey(asset);
  }
}
