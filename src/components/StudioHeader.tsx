import React from 'react';
import { Shuffle, SlidersHorizontal } from 'lucide-react';

export type StudioTab = 'studio' | 'batch' | 'registry';

interface StudioHeaderProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onGenerateUnique: () => void;
  onToggleDetailsDrawer: () => void;
  detailsOpen: boolean;
  registryCount: number;
  isBusy: boolean;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  activeTab,
  onSelectTab,
  onGenerateUnique,
  onToggleDetailsDrawer,
  detailsOpen,
  registryCount,
  isBusy,
}) => {
  const navItems: Array<{ id: StudioTab; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'batch', label: 'Batch' },
    { id: 'registry', label: `Registry (${registryCount})` },
  ];

  return (
    <header className="h-14 border-b border-[#E5E5DF] bg-white px-3 sm:px-6 flex items-center justify-between gap-3 md:gap-8 shrink-0">
      {/* Zone 1: Calm single-line brand wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('studio');
        }}
        className="font-display text-[15px] sm:text-[17px] font-semibold tracking-tight text-[#1A1A1D] whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F242D] rounded"
      >
        Evergreen BG Studio
      </a>

      {/* Zone 2: Clean single-line text navigation */}
      <nav aria-label="Workspace sections" className="hidden md:flex items-center gap-7">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F242D] rounded ${
                isActive ? 'text-[#1A1A1D]' : 'text-[#6A6A73] hover:text-[#1A1A1D]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1F242D]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Primary Generate action + subtle Details drawer toggle */}
      <div className="flex items-center gap-2 shrink-0">
        {activeTab === 'studio' && (
          <button
            type="button"
            onClick={onToggleDetailsDrawer}
            aria-expanded={detailsOpen}
            aria-label="Export settings and metadata drawer"
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              detailsOpen
                ? 'bg-[#F0EFEA] border-[#BDBCB4] text-[#1A1A1D]'
                : 'bg-white border-[#E2E2DC] text-[#52525B] hover:text-[#1A1A1D] hover:bg-[#F7F7F4]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export &amp; Details</span>
          </button>
        )}

        <button
          type="button"
          onClick={onGenerateUnique}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-[#1F242D] hover:bg-[#2E3440] active:scale-[0.99] disabled:opacity-50 rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6232]"
        >
          <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Generate Unique</span>
        </button>
      </div>
    </header>
  );
};
