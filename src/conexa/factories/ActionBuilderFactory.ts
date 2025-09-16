import { SupportedProtocol } from '../../types';
import { ActionManager } from '../ActionManager';
import { MultichainAavePool, MultichainEigen, MultichainLido, MultichainMorpho } from '../../protocols';
import { BaseActionBuilder, AaveActionBuilder, EigenActionBuilder, LidoActionBuilder, MorphoActionBuilder } from '../actions';

export class ActionBuilderFactory {
  constructor(
    private actionManager: ActionManager,
    private aavePool: MultichainAavePool,
    private eigen: MultichainEigen,
    private lido: MultichainLido,
    private morpho: MultichainMorpho,
    private multichainClient: any,
  ) {}

  getActionBuilder(protocol: SupportedProtocol): BaseActionBuilder {
    switch (protocol) {
      case 'aave':
        return new AaveActionBuilder(this.aavePool, this.actionManager);
      case 'eigen':
        return new EigenActionBuilder(this.eigen, this.actionManager);
      case 'lido':
        return new LidoActionBuilder(this.lido, this.actionManager);
      case 'morpho':
        return new MorphoActionBuilder(this.actionManager, this.multichainClient);
      default:
        throw new Error(`Unsupported protocol: ${protocol}`);
    }
  }
}
