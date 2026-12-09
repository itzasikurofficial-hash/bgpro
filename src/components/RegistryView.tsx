import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { ENGINE_DEFINITIONS } from '../engine/palettes';
import { EngineId, RegistryEntry } from '../engine/types';

interface RegistryViewProps {
  entries: RegistryEntry[];
  onLoadEntry: (entry: RegistryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearRegistry: () => void;
}

export const RegistryView: React.FC<RegistryViewProps> = ({
  entries,
  onLoadEntry,
  onDeleteEntry,
  onClearRegistry,
}) => {
  const [query, setQuery] = useState('');
  const [engineFilter, setEngineFilter] = useState<EngineId | 'all'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (engineFilter !== 'all' && entry.fingerprint.engineId !== engineFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.fingerprint.engineId.toLowerCase().includes(q) ||
        entry.fingerprint.harmonyId.toLowerCase().includes(q)
      );
    });
  }, [entries, query, engineFilter]);

  return (
    <main className="flex-1 overflow-y-auto bg-[#F5F5F2] p-5 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5E5DF]">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold text-[#1A1A1D]">
              Fingerprint Registry ({entries.length})
            </h1>
            <p className="text-xs text-[#606068]">
              Stored locally in your browser. New outputs are checked against OKLCH color, 16D feature vectors, and angle/density rules to enforce ≤25% similarity and ≥0.28 vector distance.
            </p>
          </div>

          {entries.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearRegistry();
                      setConfirmClear(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#DC2626] rounded-md cursor-pointer"
                  >
                    Confirm Reset All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1.5 text-xs font-medium text-[#1A1A1D] bg-white border border-[#DCDCD5] rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white hover:bg-[#FEF2F2] border border-[#FECACA] rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Registry</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#787882] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter registered fingerprints"
              placeholder="Search by style, palette, or title..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E2E2DC] rounded-md text-xs text-[#1A1A1D] placeholder:text-[#8E8E96] focus:outline-none focus:border-[#8C6232]"
            />
          </div>

          <select
            aria-label="Filter by procedural style"
            value={engineFilter}
            onChange={(e) => setEngineFilter(e.target.value as EngineId | 'all')}
            className="px-3 py-2 bg-white border border-[#E2E2DC] rounded-md text-xs text-[#1A1A1D] focus:outline-none focus:border-[#8C6232]"
          >
            <option value="all">All Styles</option>
            {ENGINE_DEFINITIONS.map((eng) => (
              <option key={eng.id} value={eng.id}>
                {eng.name}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center border border-[#E5E5DF] rounded-lg bg-white text-xs text-[#606068]">
            {entries.length === 0
              ? 'No fingerprints recorded yet. Generate a background in the Studio.'
              : 'No matching fingerprints for your current filter.'}
          </div>
        ) : (
          <div className="border border-[#E5E5DF] rounded-lg overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5DF] text-[11px] font-semibold text-[#606068] bg-[#FAF9F6]">
                    <th className="py-3 px-4">Preview</th>
                    <th className="py-3 px-4">Style &amp; Title</th>
                    <th className="py-3 px-4">Palette</th>
                    <th className="py-3 px-4">Angle &amp; Vector Hash</th>
                    <th className="py-3 px-4 text-right">Uniqueness</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE7] text-xs">
                  {filtered.map((entry) => {
                    const engine = ENGINE_DEFINITIONS.find(
                      (e) => e.id === entry.fingerprint.engineId
                    );
                    return (
                      <tr key={entry.fingerprint.id} className="hover:bg-[#FAF9F6] transition-colors">
                        <td className="py-2.5 px-4 w-24">
                          {entry.thumbnailDataUrl ? (
                            <img
                              src={entry.thumbnailDataUrl}
                              alt={entry.title}
                              className="w-20 h-12 object-cover rounded border border-[#E2E2DC]"
                            />
                          ) : (
                            <div
                              className="w-20 h-12 rounded border border-[#E2E2DC]"
                              style={{
                                background: `linear-gradient(${entry.fingerprint.angleDeg}deg, ${entry.fingerprint.colors[0]}, ${entry.fingerprint.colors[2]})`,
                              }}
                            />
                          )}
                        </td>
                        <td className="py-2.5 px-4 max-w-xs">
                          <div className="font-semibold text-[#1A1A1D]">
                            {engine?.name ?? entry.fingerprint.engineId}
                          </div>
                          <div className="text-[11px] text-[#606068] truncate">
                            {entry.title}
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-1">
                            {entry.fingerprint.colors.map((hex, i) => (
                              <span
                                key={i}
                                title={hex}
                                className="w-4 h-4 rounded-sm border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-[#52525B] whitespace-nowrap font-mono tabular-nums">
                          {entry.fingerprint.angleDeg}° · {entry.fingerprint.vectorHash}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#15803D] tabular-nums whitespace-nowrap">
                          {entry.uniquenessPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onLoadEntry(entry)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#1A1A1D] bg-[#FAF9F6] hover:bg-[#F0EFEA] border border-[#E2E2DC] rounded cursor-pointer"
                            >
                              <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                              <span>Load</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEntry(entry.fingerprint.id)}
                              aria-label={`Delete ${engine?.shortName ?? 'entry'} fingerprint`}
                              className="p-1.5 text-[#787882] hover:text-[#B91C1C] rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
