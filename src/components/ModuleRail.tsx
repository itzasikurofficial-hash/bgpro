import React from 'react';
import { Grid, Snowflake, SunMedium, Waves } from 'lucide-react';
import { STUDIO_MODULES } from '../modules/registry';
import { ActiveStudioMode, StudioModuleId } from '../engine/types';

interface ModuleRailProps {
  activeMode: ActiveStudioMode;
  onSelectMode: (mode: ActiveStudioMode) => void;
}

function getModuleIcon(id: StudioModuleId) {
  switch (id) {
    case 'backdrop-studio':
      return SunMedium;
    case 'christmas-snowfall':
      return Snowflake;
    case 'ribbons-contours':
      return Waves;
    case 'procedural-textures':
    default:
      return Grid;
  }
}

export const ModuleRail: React.FC<ModuleRailProps> = ({ activeMode, onSelectMode }) => {
  const activeModules = STUDIO_MODULES.filter((m) => m.status === 'active');
  const upcomingModules = STUDIO_MODULES.filter((m) => m.status === 'coming-soon');

  return (
    <nav
      aria-label="Studio Modules"
      className="order-1 lg:order-1 w-full lg:w-[228px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E5E5DF] bg-[#FAF9F6] p-3 lg:p-4 lg:overflow-y-auto flex flex-col justify-between gap-4"
    >
      <div className="space-y-4">
        {/* Active Phase 1 Modules */}
        <div className="space-y-2">
          <span className="block px-1 text-[11px] font-semibold uppercase tracking-wider text-[#787882]">
            Studio Modules
          </span>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {activeModules.map((mod) => {
              const Icon = getModuleIcon(mod.id);
              const isActive = activeMode === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectMode(mod.id as ActiveStudioMode)}
                  aria-pressed={isActive}
                  className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer flex items-start gap-2.5 ${
                    isActive
                      ? 'bg-white border-[#8C6232] text-[#1A1A1D] shadow-xs'
                      : 'bg-transparent border-transparent hover:bg-white/70 hover:border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isActive ? 'text-[#8C6232]' : 'text-[#787882]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{mod.name}</div>
                    <p className="hidden lg:block text-[11px] leading-snug text-[#71717A] mt-0.5 line-clamp-2">
                      {mod.tagline}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Planned Future Modules (Modular Roadmap Slots) */}
        <div className="hidden lg:block space-y-2 pt-2 border-t border-[#E8E8E2]">
          <span className="block px-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E8E96]">
            Planned Modules
          </span>
          <div className="space-y-1.5">
            {upcomingModules.map((mod) => {
              const Icon = getModuleIcon(mod.id);
              return (
                <div
                  key={mod.id}
                  aria-disabled="true"
                  className="px-2.5 py-2 rounded-md border border-dashed border-[#DFDFD8] bg-[#F4F4F0]/60 text-[#85858E] flex items-start gap-2 select-none"
                >
                  <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-snug text-[#6E6E77]">{mod.name}</div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] font-mono uppercase tracking-tight px-1.5 py-0.5 rounded bg-[#EAEAE4] text-[#71717A]">
                        Soon
                      </span>
                      <span className="text-[10px] text-[#8E8E96]">{mod.phase}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quiet Modular Architecture Note (Desktop only) */}
      <div className="hidden lg:block pt-3 border-t border-[#E8E8E2] px-1">
        <p className="text-[11px] leading-relaxed text-[#787882]">
          Self-contained procedural modules sharing the OKLCH harmony engine, 100K+/style vector guard, and 2K–10K JPG pipeline.
        </p>
      </div>
    </nav>
  );
};
