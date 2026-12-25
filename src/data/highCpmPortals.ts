import { type HighCpmPortal, type HighCpmCountryGroup } from './portals/types';
import { COUNTRIES_01_10 } from './portals/c01_10';
import { COUNTRIES_11_20 } from './portals/c11_20';
import { COUNTRIES_21_30 } from './portals/c21_30';
import { COUNTRIES_31_40 } from './portals/c31_40';
import { COUNTRIES_41_50 } from './portals/c41_50';
import { COUNTRIES_51_60 } from './portals/c51_60';
import { COUNTRIES_61_70 } from './portals/c61_70';
import { COUNTRIES_71_80 } from './portals/c71_80';
import { COUNTRIES_81_90 } from './portals/c81_90';
import { COUNTRIES_91_100 } from './portals/c91_100';
import { COUNTRIES_101_IR } from './portals/c101_ir';

export type { HighCpmPortal, HighCpmCountryGroup };

export const HIGH_CPM_COUNTRY_GROUPS: HighCpmCountryGroup[] = [
  ...COUNTRIES_01_10,
  ...COUNTRIES_11_20,
  ...COUNTRIES_21_30,
  ...COUNTRIES_31_40,
  ...COUNTRIES_41_50,
  ...COUNTRIES_51_60,
  ...COUNTRIES_61_70,
  ...COUNTRIES_71_80,
  ...COUNTRIES_81_90,
  ...COUNTRIES_91_100,
  ...COUNTRIES_101_IR,
];

export const ALL_HIGH_CPM_PORTALS: HighCpmPortal[] = HIGH_CPM_COUNTRY_GROUPS.flatMap(
  (g) => g.portals
);

// Preserved alias for backwards-compatible imports across server.ts and components
export const TOP_20_HIGH_CPM_PORTALS: HighCpmPortal[] = ALL_HIGH_CPM_PORTALS;
