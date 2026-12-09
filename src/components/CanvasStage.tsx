import React, { useEffect, useRef } from 'react';
import { Download, Layers, Shuffle, SlidersHorizontal } from 'lucide-react';
import { ASPECT_RATIOS, RESOLUTION_TIERS } from '../engine/metadata';
import { ENGINE_DEFINITIONS } from '../engine/palettes';
import { renderProceduralBackground } from '../engine/renderer';
import {
  AspectRatioId,
  BackgroundParams,
  ResolutionTierId,
  SimilarityReport,
} from '../engine/types';

interface CanvasStageProps {
  params: BackgroundParams;
  report: SimilarityReport;
  resolutionTier: ResolutionTierId;
  aspectRatio: AspectRatioId;
  exportWidth: number;
  exportHeight: number;
  megapixels: number;
  isResolutionValid: boolean;
  onSelectTier: (tier: ResolutionTierId) => void;
  onSelectAspectRatio: (ratio: AspectRatioId) => void;
  onGenerateUnique: () => void;
  onRunBatch: (count: 5 | 10) => void;
  onDownloadJpg: () => void;
  onToggleDetailsDrawer: () => void;
  isExporting: boolean;
  isBatching: boolean;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  params,
  report,
  resolutionTier,
  aspectRatio,
  exportWidth,
  exportHeight,
  megapixels,
  isResolutionValid,
  onSelectTier,
  onSelectAspectRatio,
  onGenerateUnique,
  onRunBatch,
  onDownloadJpg,
  onToggleDetailsDrawer,
  isExporting,
  isBatching,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engine = ENGINE_DEFINITIONS.find((e) => e.id === params.engineId);

  const aspect = exportWidth > 0 && exportHeight > 0 ? exportWidth / exportHeight : 16 / 9;
  const previewW = aspect >= 1 ? 1120 : Math.max(480, Math.round(840 * aspect));
  const previewH = aspect >= 1 ? Math.max(360, Math.round(1120 / aspect)) : 840;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderProceduralBackground(canvas, params, previewW, previewH);
  }, [params, previewW, previewH]);

  const uniquenessColor =
    report.uniquenessPct >= 85
      ? 'text-[#15803D]'
      : report.uniquenessPct >= 75
        ? 'text-[#9A6B2F]'
        : 'text-[#B91C1C]';

  const tierLabel =
    resolutionTier === 'custom' ? 'Custom' : resolutionTier.toUpperCase();

  return (
    <main className="order-2 lg:order-3 flex-1 min-w-0 min-h-0 bg-[#F5F5F2] flex flex-col justify-between p-4 lg:p-6 lg:overflow-y-auto">
      {/* Quiet Status & All Aspect Ratios Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#606068]">
          <span className="inline-flex items-center gap-2">
            <span className="font-semibold text-[#1A1A1D]">{engine?.name}</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-mono font-semibold tabular-nums ${uniquenessColor}`}
              data-testid="uniqueness-score"
            >
              {report.uniquenessPct.toFixed(1)}% Unique
            </span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-mono tabular-nums" data-testid="vector-distance-readout">
              Vec {report.vectorDistance.toFixed(2)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#1A1A1D]" data-testid="resolution-readout">
              {tierLabel} · {exportWidth}×{exportHeight} ({megapixels.toFixed(1)} MP)
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#787882]">
              V{params.variationVariant + 1} · {params.seed.toString(16).toUpperCase().slice(0, 6)}
            </span>
          </span>
        </div>

        {/* All Aspect Ratios Selector + Mobile Details */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Aspect Ratio"
            data-testid="aspect-ratio-group"
            className="flex flex-wrap items-center gap-0.5 p-0.5 bg-[#EAEAE4] rounded-md border border-[#DFDFD8]"
          >
            {ASPECT_RATIOS.map((ratio) => {
              const active = resolutionTier !== 'custom' && aspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => onSelectAspectRatio(ratio.id)}
                  aria-pressed={active}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#1A1A1D] shadow-xs'
                      : 'text-[#606068] hover:text-[#1A1A1D]'
                  }`}
                >
                  {ratio.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleDetailsDrawer}
            className="inline-flex sm:hidden items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCDCD5] bg-white text-[#1A1A1D] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Details</span>
          </button>
        </div>
      </div>

      {/* Prominent Canvas Stage + Side Resolution Tier Selector (2K–10K + Custom) */}
      <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-3 min-h-[240px] py-2">
        <div className="flex-1 w-full h-full flex items-center justify-center min-w-0 min-h-0">
          <div
            className="relative max-w-full max-h-[64vh] border border-[#DCDCD4] rounded-sm overflow-hidden bg-[#EAEAE5] shadow-sm"
            style={{ aspectRatio: `${exportWidth} / ${exportHeight}` }}
          >
            <canvas
              ref={canvasRef}
              data-testid="studio-canvas"
              width={previewW}
              height={previewH}
              aria-label={`Procedural background preview generated with ${engine?.name ?? 'procedural'} style`}
              className="w-full h-full block object-cover"
            />
          </div>
        </div>

        {/* Side Resolution Rail (2K through 10K + Custom) */}
        <aside
          aria-label="Resolution Tiers"
          data-testid="resolution-tier-rail"
          className="shrink-0 flex md:flex-col flex-wrap items-center justify-center gap-1 p-1.5 bg-white border border-[#E2E2DC] rounded-lg shadow-2xs"
        >
          <span className="hidden md:block text-[9px] font-semibold uppercase tracking-wider text-[#787882] px-1 pt-0.5 pb-1">
            Res
          </span>
          {RESOLUTION_TIERS.map((tier) => {
            const active = resolutionTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onSelectTier(tier.id)}
                aria-pressed={active}
                title={`${tier.label} (${tier.longEdge}px long edge)`}
                className={`min-w-[44px] md:w-14 py-1.5 px-2 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer text-center ${
                  active
                    ? 'bg-[#1F242D] text-white'
                    : 'text-[#52525B] hover:text-[#1A1A1D] hover:bg-[#F5F5F2]'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
          <div className="hidden md:block w-8 h-px bg-[#ECECE7] my-0.5" />
          <button
            type="button"
            onClick={() => onSelectTier('custom')}
            aria-pressed={resolutionTier === 'custom'}
            className={`min-w-[54px] md:w-14 py-1.5 px-1.5 rounded text-[10px] font-semibold transition-colors cursor-pointer text-center ${
              resolutionTier === 'custom'
                ? 'bg-[#8C6232] text-white'
                : 'text-[#606068] hover:text-[#1A1A1D] hover:bg-[#F5F5F2]'
            }`}
          >
            Custom
          </button>
        </aside>
      </div>

      {/* Bottom Action Bar */}
      <div className="mt-3 pt-4 border-t border-[#E5E5DF] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGenerateUnique}
            disabled={isBatching}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1F242D] hover:bg-[#2E3440] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Generate Unique</span>
          </button>

          <button
            type="button"
            onClick={() => onRunBatch(5)}
            disabled={isBatching}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1A1A1D] bg-white hover:bg-[#FAF9F6] border border-[#DCDCD5] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5 text-[#6A6A73]" aria-hidden="true" />
            <span>Batch 5</span>
          </button>

          <button
            type="button"
            onClick={() => onRunBatch(10)}
            disabled={isBatching}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1A1A1D] bg-white hover:bg-[#FAF9F6] border border-[#DCDCD5] disabled:opacity-50 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5 text-[#6A6A73]" aria-hidden="true" />
            <span>Batch 10</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onDownloadJpg}
          disabled={isExporting || !isResolutionValid}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1A1A1D] bg-white hover:bg-[#FAF9F6] border border-[#BDBCB4] disabled:opacity-45 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isExporting ? 'Rendering JPG...' : `Export JPG (${exportWidth}×${exportHeight})`}</span>
        </button>
      </div>
    </main>
  );
};
