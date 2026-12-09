import {
  EngineDefinition,
  HarmonyPalette,
  StudioModuleId,
} from '../engine/types';

export type ModuleAvailability = 'active' | 'coming-soon';

export interface StudioModuleManifest {
  id: StudioModuleId;
  name: string;
  shortName: string;
  tagline: string;
  phase: 'Phase 1' | 'Phase 2' | 'Phase 3';
  status: ModuleAvailability;
  engines: EngineDefinition[];
  harmonies: HarmonyPalette[];
}
