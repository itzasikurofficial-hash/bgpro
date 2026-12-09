import React from 'react';
import { Archive, Download, Layers, SlidersHorizontal } from 'lucide-react';
import { ENGINE_DEFINITIONS } from '../engine/palettes';
import { ActiveStudioMode, BatchItem } from '../engine/types';

interface BatchGalleryProps {
  mode: ActiveStudioMode;
  items: BatchItem[];
  exportWidth: number;
  exportHeight: number;
  isResolutionValid: boolean;
  isBatching: boolean;
  isZipping: boolean;
  zipProgressLabel: string;
  onRunBatch: (count: 5 | 10) => void;
  onDownloadItemJpg: (item: BatchItem) => void;
  onDownloadAllZip: () => void;
  onLoadInStudio: (item: BatchItem) => void;
}

export const BatchGallery: React.FC<BatchGalleryProps> = ({
  mode,
  items,
  exportWidth,
  exportHeight,
  isResolutionValid,
  isBatching,
  isZipping,
  zipProgressLabel,
  onRunBatch,
  onDownloadItemJpg,
  onDownloadAllZip,
  onLoadInStudio,
}) => {
  const modeLabel =
    mode === 'christmas-snowfall' ? 'Christmas Snow' : 'Backdrop Studio';

  return (
    <main className="flex-1 overflow-y-auto bg-[#F5F5F2] p-5 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E5E5DF]">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold text-[#1A1A1D]">
              Batch Generator — {modeLabel}
            </h1>
            <p className="text-xs text-[#606068]">
              Every generated item passes the ≤25% similarity check against prior registry fingerprints and all batch siblings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRunBatch(5)}
              disabled={isBatching || isZipping}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1A1A1D] bg-white hover:bg-[#FAF9F6] border border-[#DCDCD5] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#6A6A73]" aria-hidden="true" />
              <span>Generate 5 Unique</span>
            </button>

            <button
              type="button"
              onClick={() => onRunBatch(10)}
              disabled={isBatching || isZipping}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1A1A1D] bg-white hover:bg-[#FAF9F6] border border-[#DCDCD5] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#6A6A73]" aria-hidden="true" />
              <span>Generate 10 Unique</span>
            </button>

            {items.length > 0 && (
              <button
                type="button"
                onClick={onDownloadAllZip}
                disabled={isZipping || !isResolutionValid}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F242D] hover:bg-[#2E3440] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isZipping
                    ? zipProgressLabel || 'Packaging ZIP...'
                    : `Download ZIP (${items.length} JPGs + CSV)`}
                </span>
              </button>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="py-20 text-center border border-[#E5E5DF] rounded-lg bg-white space-y-4">
            <p className="text-sm font-medium text-[#1A1A1D]">No batch generated yet</p>
            <p className="text-xs text-[#606068] max-w-md mx-auto">
              Generate 5 or 10 distinct variations in your active mode, inspect each result, or export all full-resolution JPGs in one archive.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onRunBatch(5)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1F242D] hover:bg-[#2E3440] rounded-md cursor-pointer"
              >
                Generate 5 Unique
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" data-testid="batch-grid">
            {items.map((item, idx) => {
              const engine = ENGINE_DEFINITIONS.find((e) => e.id === item.params.engineId);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-[#E5E5DF] rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-[#EAEAE5] overflow-hidden border-b border-[#ECECE7]">
                    <img
                      src={item.previewDataUrl}
                      alt={item.metadata.title}
                      className="w-full h-full object-cover block"
                    />
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-semibold text-[#1A1A1D] truncate">
                          {String(idx + 1).padStart(2, '0')}. {engine?.shortName ?? item.params.engineId}
                        </h2>
                        <span className="font-mono text-xs font-semibold text-[#15803D] tabular-nums shrink-0">
                          {item.report.uniquenessPct.toFixed(1)}% Unique
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#606068]">
                        <span className="font-mono tabular-nums">{item.params.angleDeg}°</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Vec {item.report.vectorDistance.toFixed(2)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1" aria-label="Color palette swatches">
                          {item.params.colors.map((hex, cIdx) => (
                            <span
                              key={cIdx}
                              className="w-2.5 h-2.5 rounded-sm border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                        {item.params.mode === 'christmas-snowfall' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Snow {item.params.snowfall.density}%
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-[#606068] line-clamp-2 leading-relaxed">
                        {item.metadata.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#ECECE7]">
                      <button
                        type="button"
                        onClick={() => onLoadInStudio(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A1A1D] bg-[#FAF9F6] hover:bg-[#F0EFEA] border border-[#E2E2DC] rounded transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit in Studio</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadItemJpg(item)}
                        disabled={!isResolutionValid}
                        aria-label={`Download ${exportWidth} by ${exportHeight} JPG for item ${idx + 1}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1F242D] hover:bg-[#2E3440] disabled:opacity-45 rounded transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>JPG</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
