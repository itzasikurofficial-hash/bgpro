import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, Download, ShieldCheck, X } from 'lucide-react';
import {
  ASPECT_RATIOS,
  MIN_HIGHRES_MEGAPIXELS,
  RESOLUTION_TIERS,
} from '../engine/metadata';
import {
  AspectRatioId,
  ParameterFingerprint,
  ResolutionTierId,
  SimilarityReport,
  StockMetadata,
} from '../engine/types';

interface DetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  resolutionTier: ResolutionTierId;
  aspectRatio: AspectRatioId;
  exportWidth: number;
  exportHeight: number;
  megapixels: number;
  isResolutionValid: boolean;
  jpgQuality: number;
  onSelectTier: (tier: ResolutionTierId) => void;
  onSelectAspectRatio: (ratio: AspectRatioId) => void;
  onChangeCustomDimensions: (width: number, height: number) => void;
  onChangeQuality: (quality: number) => void;
  metadata: StockMetadata;
  onChangeTitle: (title: string) => void;
  onChangeKeywordsText: (raw: string) => void;
  report: SimilarityReport;
  fingerprint: ParameterFingerprint;
  registryCount: number;
  onDownloadJpg: () => void;
  isExporting: boolean;
}

export const DetailsDrawer: React.FC<DetailsDrawerProps> = ({
  isOpen,
  onClose,
  resolutionTier,
  aspectRatio,
  exportWidth,
  exportHeight,
  megapixels,
  isResolutionValid,
  jpgQuality,
  onSelectTier,
  onSelectAspectRatio,
  onChangeCustomDimensions,
  onChangeQuality,
  metadata,
  onChangeTitle,
  onChangeKeywordsText,
  report,
  fingerprint,
  registryCount,
  onDownloadJpg,
  isExporting,
}) => {
  const [copiedField, setCopiedField] = useState<'title' | 'keywords' | 'filename' | null>(null);

  if (!isOpen) return null;

  const handleCopy = async (field: 'title' | 'keywords' | 'filename', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <aside
      aria-label="Export Settings and Details"
      className="order-3 w-full lg:w-[340px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#E5E5DF] bg-white p-4 lg:overflow-y-auto space-y-5"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#ECECE7]">
        <h2 className="text-xs font-semibold text-[#1A1A1D]">Export &amp; Metadata</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Export & Details drawer"
          className="p-1 text-[#6A6A73] hover:text-[#1A1A1D] rounded cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Resolution Tier, Aspect Ratio & Custom Dimensions */}
      <section aria-labelledby="drawer-export-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 id="drawer-export-heading" className="text-xs font-semibold text-[#27272A]">
            JPG Resolution &amp; Aspect
          </h3>
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums ${
              isResolutionValid ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {megapixels.toFixed(2)} MP
          </span>
        </div>

        {/* Tier Selector */}
        <div className="space-y-1.5">
          <span className="block text-[11px] text-[#6A6A73]">Resolution Tier (2K–10K)</span>
          <div className="grid grid-cols-4 gap-1.5">
            {RESOLUTION_TIERS.map((tier) => {
              const active = resolutionTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onSelectTier(tier.id)}
                  aria-pressed={active}
                  className={`px-2 py-1.5 rounded border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F242D] border-[#1F242D] text-white'
                      : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D]'
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onSelectTier('custom')}
              aria-pressed={resolutionTier === 'custom'}
              className={`col-span-2 px-2 py-1.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                resolutionTier === 'custom'
                  ? 'bg-[#8C6232] border-[#8C6232] text-white'
                  : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D]'
              }`}
            >
              Custom Size
            </button>
          </div>
        </div>

        {/* Aspect Ratio Selector */}
        <div className="space-y-1.5">
          <span className="block text-[11px] text-[#6A6A73]">Aspect Ratio</span>
          <div className="grid grid-cols-3 gap-1.5">
            {ASPECT_RATIOS.map((ratio) => {
              const active = resolutionTier !== 'custom' && aspectRatio === ratio.id;
              return (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => onSelectAspectRatio(ratio.id)}
                  aria-pressed={active}
                  className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5F4F0] border-[#8C6232] text-[#1A1A1D]'
                      : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D]'
                  }`}
                >
                  {ratio.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="custom-width" className="block text-[11px] text-[#6A6A73] mb-1">
              Width (px)
            </label>
            <input
              id="custom-width"
              type="number"
              min={800}
              max={12000}
              step={64}
              value={exportWidth}
              onChange={(e) => onChangeCustomDimensions(Number(e.target.value), exportHeight)}
              className="w-full px-2.5 py-1.5 rounded bg-[#FAF9F6] border border-[#E2E2DC] text-xs font-mono text-[#1A1A1D] focus:outline-none focus:border-[#8C6232]"
            />
          </div>
          <div>
            <label htmlFor="custom-height" className="block text-[11px] text-[#6A6A73] mb-1">
              Height (px)
            </label>
            <input
              id="custom-height"
              type="number"
              min={800}
              max={12000}
              step={64}
              value={exportHeight}
              onChange={(e) => onChangeCustomDimensions(exportWidth, Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded bg-[#FAF9F6] border border-[#E2E2DC] text-xs font-mono text-[#1A1A1D] focus:outline-none focus:border-[#8C6232]"
            />
          </div>
        </div>

        {!isResolutionValid && (
          <div
            role="alert"
            className="flex items-start gap-2 p-2.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Export requires 800px+ edges and 1.0–150.0 MP total pixel budget.
            </span>
          </div>
        )}

        {isResolutionValid && megapixels < MIN_HIGHRES_MEGAPIXELS && (
          <div className="flex items-start gap-2 p-2.5 rounded-md bg-[#FEF9EC] border border-[#F2DFAA] text-[11px] text-[#7A5617]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Below {MIN_HIGHRES_MEGAPIXELS.toFixed(1)} MP microstock threshold. Select 4K–8K for commercial stock upload.
            </span>
          </div>
        )}

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="jpg-quality" className="text-[#52525B]">
              JPG Quality
            </label>
            <span className="font-mono text-[#1A1A1D] tabular-nums">{jpgQuality}%</span>
          </div>
          <input
            id="jpg-quality"
            type="range"
            min={95}
            max={100}
            value={jpgQuality}
            onChange={(e) => onChangeQuality(Number(e.target.value))}
            className="w-full studio-slider"
          />
        </div>

        <button
          type="button"
          onClick={onDownloadJpg}
          disabled={isExporting || !isResolutionValid}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1F242D] hover:bg-[#2E3440] disabled:opacity-45 rounded-md transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isExporting ? 'Rendering JPG...' : 'Download High-Res JPG'}</span>
        </button>
      </section>

      <div className="h-px bg-[#ECECE7]" />

      {/* Similarity Metrics */}
      <section aria-labelledby="drawer-sim-heading" className="space-y-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
          <h3 id="drawer-sim-heading" className="text-xs font-semibold text-[#27272A]">
            Similarity &amp; Fingerprinting
          </h3>
        </div>
        <div className="text-xs text-[#52525B] space-y-1.5">
          <div className="flex justify-between">
            <span>Parameter Space</span>
            <span className="font-mono text-[11px] font-medium text-[#1A1A1D]">
              {report.totalSpaceLabel}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Uniqueness Score</span>
            <span className="font-mono font-semibold text-[#15803D] tabular-nums">
              {report.uniquenessPct.toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span>Max Registry Overlap</span>
            <span className="font-mono text-[#1A1A1D] tabular-nums">
              {report.maxSimilarityPct.toFixed(1)}% (Limit 25%)
            </span>
          </div>
          <div className="flex justify-between">
            <span>18D Vector Distance</span>
            <span className="font-mono text-[#1A1A1D] tabular-nums">
              {report.vectorDistance.toFixed(3)} (Min 0.280)
            </span>
          </div>
          <div className="flex justify-between">
            <span>Vector Hash</span>
            <span className="font-mono text-[#1A1A1D]">{fingerprint.vectorHash}</span>
          </div>
          <div className="flex justify-between">
            <span>Topology Variant</span>
            <span className="font-mono text-[#1A1A1D]">#{fingerprint.variationVariant + 1} / 16</span>
          </div>
          <div className="flex justify-between">
            <span>Noise Basis</span>
            <span className="font-mono text-[11px] text-[#1A1A1D]">{fingerprint.noiseModel}</span>
          </div>
          <div className="flex justify-between">
            <span>Tracked Fingerprints</span>
            <span className="font-mono text-[#1A1A1D] tabular-nums">{registryCount}</span>
          </div>
        </div>
      </section>

      <div className="h-px bg-[#ECECE7]" />

      {/* Metadata */}
      <section aria-labelledby="drawer-meta-heading" className="space-y-3">
        <h3 id="drawer-meta-heading" className="text-xs font-semibold text-[#27272A]">
          Asset Metadata
        </h3>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#6A6A73]">Filename</span>
            <button
              type="button"
              onClick={() => handleCopy('filename', metadata.filename)}
              className="inline-flex items-center gap-1 text-[#8C6232] hover:text-[#5F411E] cursor-pointer"
            >
              {copiedField === 'filename' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedField === 'filename' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <div className="px-2.5 py-1.5 rounded bg-[#FAF9F6] border border-[#E5E5DF] font-mono text-[11px] text-[#3F3F46] truncate">
            {metadata.filename}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="stock-title" className="text-[#6A6A73]">
              Title
            </label>
            <button
              type="button"
              onClick={() => handleCopy('title', metadata.title)}
              className="inline-flex items-center gap-1 text-[#8C6232] hover:text-[#5F411E] cursor-pointer"
            >
              {copiedField === 'title' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedField === 'title' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            id="stock-title"
            rows={3}
            value={metadata.title}
            onChange={(e) => onChangeTitle(e.target.value)}
            className="w-full px-2.5 py-2 rounded bg-[#FAF9F6] border border-[#E2E2DC] text-xs text-[#1A1A1D] leading-relaxed focus:outline-none focus:border-[#8C6232] resize-none"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="stock-keywords" className="text-[#6A6A73]">
              Keywords ({metadata.keywords.length} / 50)
            </label>
            <button
              type="button"
              onClick={() => handleCopy('keywords', metadata.keywords.join(', '))}
              className="inline-flex items-center gap-1 text-[#8C6232] hover:text-[#5F411E] cursor-pointer"
            >
              {copiedField === 'keywords' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedField === 'keywords' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            id="stock-keywords"
            rows={4}
            value={metadata.keywords.join(', ')}
            onChange={(e) => onChangeKeywordsText(e.target.value)}
            className="w-full px-2.5 py-2 rounded bg-[#FAF9F6] border border-[#E2E2DC] text-xs text-[#3F3F46] leading-relaxed focus:outline-none focus:border-[#8C6232] resize-none"
          />
        </div>
      </section>
    </aside>
  );
};
