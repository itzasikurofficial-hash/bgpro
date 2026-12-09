import { isActiveModule } from '../modules/registry';
import { ENGINE_DEFINITIONS } from './palettes';
import { RegistryEntry } from './types';

const STORAGE_KEY = 'evergreen_bg_studio_registry_v5';
const MAX_REGISTRY_ITEMS = 300;
const VALID_ENGINE_IDS = new Set(ENGINE_DEFINITIONS.map((e) => e.id));

export function loadRegistry(): RegistryEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        item.fingerprint &&
        typeof item.fingerprint.id === 'string' &&
        typeof item.fingerprint.vectorHash === 'string' &&
        Array.isArray(item.fingerprint.featureVector) &&
        Array.isArray(item.fingerprint.paletteLab) &&
        isActiveModule(item.fingerprint.mode) &&
        VALID_ENGINE_IDS.has(item.fingerprint.engineId) &&
        item.params &&
        typeof item.params.variationVariant === 'number' &&
        typeof item.params.warpStrength === 'number' &&
        item.params.backdrop &&
        typeof item.params.backdrop.falloffExponent === 'number' &&
        item.params.snowfall &&
        typeof item.params.snowfall.turbulence === 'number'
    );
  } catch {
    return [];
  }
}

export function saveRegistry(entries: RegistryEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const trimmed = entries.slice(0, MAX_REGISTRY_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      const compact = entries.slice(0, MAX_REGISTRY_ITEMS).map((entry, idx) =>
        idx < 40 ? entry : { ...entry, thumbnailDataUrl: undefined }
      );
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota errors
    }
  }
}

export function clearRegistryStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
