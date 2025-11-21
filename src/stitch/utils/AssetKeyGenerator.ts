import { InputAsset, OutputAsset } from '../../types';

export class AssetKeyGenerator {
  static generateKey(asset: InputAsset | OutputAsset): string {
    if ('protocol' in asset) {
      // OutputAsset
      return `${asset.protocol}_${asset.protocolAddress || 'native'}_${asset.tokenAddress || 'native'}_${asset.chainId}_${asset.amount}_${asset.decimals}`;
    } else {
      // InputAsset
      return `${asset.chainId}_${asset.address || 'native'}_${asset.amount}_${asset.decimals}`;
    }
  }

  static generateActionKey(actionType: string): string {
    return `${actionType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  static validateKey(key: string): boolean {
    return key.length > 0 && key.includes('_');
  }
}
