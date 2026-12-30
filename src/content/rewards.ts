import type { RelicDef, RewardId, SpecialChangeDef } from '../engine/types';

import { RELICS } from './relics';
import { SPECIAL_CHANGES } from './specialChanges';

/** Everything a boss can give. */
export const REWARDS: Record<RewardId, RelicDef | SpecialChangeDef> = { ...RELICS, ...SPECIAL_CHANGES };
