import { ActiveStudioMode, StudioModuleId } from '../engine/types';
import { BackdropStudioModule } from './backdrop/BackdropModule';
import { ChristmasSnowModule } from './christmas/ChristmasModule';
import { StudioModuleManifest } from './types';

const RibbonsRoadmapModule: StudioModuleManifest = {
  id: 'ribbons-contours',
  name: 'Ribbons & Contours',
  shortName: 'Ribbons & Lines',
  tagline: 'Sculptural flowing curves and Marching Squares elevation isolines.',
  phase: 'Phase 2',
  status: 'coming-soon',
  engines: [],
  harmonies: [],
};

const TexturesRoadmapModule: StudioModuleManifest = {
  id: 'procedural-textures',
  name: 'Procedural Textures',
  shortName: 'Textures',
  tagline: 'Mineral grain, woven linen, brushed metal, and archival cotton paper.',
  phase: 'Phase 3',
  status: 'coming-soon',
  engines: [],
  harmonies: [],
};

export const STUDIO_MODULES: StudioModuleManifest[] = [
  BackdropStudioModule,
  ChristmasSnowModule,
  RibbonsRoadmapModule,
  TexturesRoadmapModule,
];

export function getActiveModules(): StudioModuleManifest[] {
  return STUDIO_MODULES.filter((m) => m.status === 'active');
}

export function getModuleById(id: StudioModuleId): StudioModuleManifest {
  return STUDIO_MODULES.find((m) => m.id === id) ?? BackdropStudioModule;
}

export function isActiveModule(id: StudioModuleId): id is ActiveStudioMode {
  return id === 'backdrop-studio' || id === 'christmas-snowfall';
}
