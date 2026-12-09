import React, { useState } from 'react';
import { ChevronDown, Lock, RefreshCw, ShieldCheck, Unlock } from 'lucide-react';
import {
  getEnginesForMode,
  getHarmoniesForMode,
  NOISE_MODEL_OPTIONS,
} from '../engine/palettes';
import {
  BackdropSettings,
  BackgroundParams,
  EngineId,
  HarmonyId,
  ParameterFingerprint,
  SimilarityReport,
  SnowfallSettings,
  SnowLayerDistribution,
} from '../engine/types';

interface ControlsSidebarProps {
  params: BackgroundParams;
  report: SimilarityReport;
  fingerprint: ParameterFingerprint;
  registryCount: number;
  lockEngine: boolean;
  lockSeed: boolean;
  onToggleLockEngine: (locked: boolean) => void;
  onToggleLockSeed: (locked: boolean) => void;
  onSelectEngine: (engineId: EngineId) => void;
  onSelectHarmony: (harmonyId: HarmonyId) => void;
  onUpdateColor: (index: number, hex: string) => void;
  onUpdateParam: <K extends keyof BackgroundParams>(key: K, value: BackgroundParams[K]) => void;
  onUpdateBackdrop: <K extends keyof BackdropSettings>(
    key: K,
    value: BackdropSettings[K]
  ) => void;
  onUpdateSnowfall: <K extends keyof SnowfallSettings>(
    key: K,
    value: SnowfallSettings[K]
  ) => void;
  onRerollSeed: () => void;
}

const SNOW_DISTRIBUTION_OPTIONS: Array<{ id: SnowLayerDistribution; label: string }> = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'foreground-heavy', label: 'Fore Heavy' },
  { id: 'distant-drift', label: 'Far Drift' },
];

export const ControlsSidebar: React.FC<ControlsSidebarProps> = ({
  params,
  report,
  fingerprint,
  registryCount,
  lockEngine,
  lockSeed,
  onToggleLockEngine,
  onToggleLockSeed,
  onSelectEngine,
  onSelectHarmony,
  onUpdateColor,
  onUpdateParam,
  onUpdateBackdrop,
  onUpdateSnowfall,
  onRerollSeed,
}) => {
  const [openSections, setOpenSections] = useState({
    style: true,
    palette: true,
    backdropLighting: true,
    snowfall: true,
    geometry: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const modeEngines = getEnginesForMode(params.mode);
  const modeHarmonies = getHarmoniesForMode(params.mode);
  const activeEngine = modeEngines.find((e) => e.id === params.engineId);

  return (
    <aside
      aria-label="Generator Controls"
      className="order-3 lg:order-2 w-full lg:w-[296px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E5E5DF] bg-white p-4 lg:overflow-y-auto space-y-4"
    >
      {/* Compact 1M+ Space & Vector Guard Status */}
      <div
        data-testid="uniqueness-guard-card"
        className="rounded-md border border-[#E5E5DF] bg-[#FAF9F6] px-3 py-2.5 space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1A1A1D]">
            <ShieldCheck
              className={`w-3.5 h-3.5 shrink-0 ${
                report.passedThreshold ? 'text-[#15803D]' : 'text-[#9A6B2F]'
              }`}
              aria-hidden="true"
            />
            <span>{report.totalSpaceLabel}</span>
          </span>
          <span className="font-mono text-[10px] font-semibold text-[#15803D] tabular-nums">
            {report.uniquenessPct.toFixed(1)}%
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[10px] text-[#6A6A73] font-mono tabular-nums">
          <div>
            <span className="block text-[#8E8E96] font-sans">Vec Dist</span>
            <span className="text-[#1A1A1D] font-medium">{report.vectorDistance.toFixed(3)}</span>
          </div>
          <div>
            <span className="block text-[#8E8E96] font-sans">Vector Hash</span>
            <span className="text-[#1A1A1D] font-medium">{fingerprint.vectorHash}</span>
          </div>
          <div className="text-right">
            <span className="block text-[#8E8E96] font-sans">Logged</span>
            <span className="text-[#1A1A1D] font-medium">{registryCount}</span>
          </div>
        </div>
      </div>

      {/* Section 1: Sub-Style & Seed */}
      <CollapsibleSection
        title="Style & Seed"
        isOpen={openSections.style}
        onToggle={() => toggleSection('style')}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] text-[#6A6A73]">Sub-Style Variation</span>
          <button
            type="button"
            onClick={() => onToggleLockEngine(!lockEngine)}
            aria-pressed={lockEngine}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              lockEngine
                ? 'bg-[#F5EFE6] border-[#C7A982] text-[#6E4D24]'
                : 'bg-[#FAF9F6] border-[#E2E2DC] text-[#6A6A73] hover:text-[#1A1A1D]'
            }`}
          >
            {lockEngine ? (
              <Lock className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Unlock className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{lockEngine ? 'Style Locked' : 'Auto-Vary'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5" data-testid="engine-selector-grid">
          {modeEngines.map((engine) => {
            const active = params.engineId === engine.id;
            return (
              <button
                key={engine.id}
                type="button"
                onClick={() => onSelectEngine(engine.id)}
                aria-pressed={active}
                className={`text-left px-2.5 py-2 rounded-md border text-[11px] leading-tight font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F5F4F0] border-[#8C6232] text-[#1A1A1D]'
                    : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D] hover:bg-[#FAF9F6]'
                }`}
              >
                {engine.shortName}
              </button>
            );
          })}
        </div>

        {activeEngine && (
          <p className="text-[11px] leading-relaxed text-[#71717A] pt-1">
            {activeEngine.description}
          </p>
        )}

        {/* Deterministic Seed Control */}
        <div className="pt-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="seed-input" className="text-[11px] text-[#6A6A73]">
              Deterministic Seed
            </label>
            <button
              type="button"
              onClick={() => onToggleLockSeed(!lockSeed)}
              aria-pressed={lockSeed}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border cursor-pointer ${
                lockSeed
                  ? 'bg-[#F5EFE6] border-[#C7A982] text-[#6E4D24]'
                  : 'bg-[#FAF9F6] border-[#E2E2DC] text-[#6A6A73]'
              }`}
            >
              {lockSeed ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{lockSeed ? 'Locked' : 'Unlocked'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              id="seed-input"
              type="number"
              min={1}
              value={params.seed}
              onChange={(e) => {
                const next = Math.max(1, Math.floor(Number(e.target.value) || 1));
                onUpdateParam('seed', next);
              }}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E2E2DC] bg-[#FAF9F6] font-mono text-xs text-[#1A1A1D] focus:outline-none focus:border-[#8C6232]"
            />
            <button
              type="button"
              onClick={onRerollSeed}
              disabled={lockSeed}
              aria-label="Re-roll seed"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E2E2DC] bg-white hover:bg-[#F5F5F2] disabled:opacity-45 text-xs font-medium text-[#1A1A1D] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              <span>Re-roll</span>
            </button>
          </div>
        </div>

        {/* Procedural Noise Basis */}
        <div className="pt-2 space-y-1.5">
          <span className="block text-[11px] text-[#6A6A73]">Noise Basis Field</span>
          <div className="grid grid-cols-2 gap-1.5">
            {NOISE_MODEL_OPTIONS.map((opt) => {
              const active = params.noiseModel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateParam('noiseModel', opt.id)}
                  aria-pressed={active}
                  className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-[#F5F4F0] border-[#8C6232] text-[#1A1A1D]'
                      : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D] hover:bg-[#FAF9F6]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </CollapsibleSection>

      <div className="h-px bg-[#ECECE7]" />

      {/* Section 2: Color Palette & Harmony */}
      <CollapsibleSection
        title="Color Harmony"
        isOpen={openSections.palette}
        onToggle={() => toggleSection('palette')}
      >
        <div className="space-y-1.5">
          {modeHarmonies.map((palette) => {
            const active = params.harmonyId === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => onSelectHarmony(palette.id)}
                aria-pressed={active}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F5F4F0] border-[#8C6232] text-[#1A1A1D]'
                    : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D] hover:bg-[#FAF9F6]'
                }`}
              >
                <span className="truncate font-medium">{palette.name}</span>
                <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  {palette.colors.map((hex, i) => (
                    <span
                      key={i}
                      className="w-3 h-3 rounded-sm border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Channel Pickers */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-[#6A6A73]">Custom Channels</span>
            {params.harmonyId === 'custom' && (
              <span className="text-[11px] font-medium text-[#8C6232]">Custom</span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {(['Base', 'Mid 1', 'Mid 2', 'Accent'] as const).map((label, idx) => (
              <label key={label} className="flex flex-col items-center gap-1 cursor-pointer">
                <input
                  type="color"
                  aria-label={`${label} color`}
                  value={params.colors[idx]}
                  onChange={(e) => onUpdateColor(idx, e.target.value)}
                  className="w-full h-7 rounded border border-[#D4D4CD] bg-white cursor-pointer p-0.5"
                />
                <span className="text-[10px] text-[#71717A] font-mono">{label}</span>
              </label>
            ))}
          </div>
        </div>
      </CollapsibleSection>

      {/* Section 3A: Studio Lighting & Surface (Backdrop Mode Only) */}
      {params.mode === 'backdrop-studio' && (
        <>
          <div className="h-px bg-[#ECECE7]" />
          <CollapsibleSection
            title="Lighting & Surface"
            isOpen={openSections.backdropLighting}
            onToggle={() => toggleSection('backdropLighting')}
          >
            <div className="space-y-3">
              <SliderControl
                id="slider-key-light"
                label="Key Light Intensity"
                value={params.backdrop.keyLightIntensity}
                min={20}
                max={100}
                unit="%"
                onChange={(v) => onUpdateBackdrop('keyLightIntensity', v)}
              />
              <SliderControl
                id="slider-shadow-softness"
                label="Shadow Softness"
                value={params.backdrop.shadowSoftness}
                min={30}
                max={100}
                unit="%"
                onChange={(v) => onUpdateBackdrop('shadowSoftness', v)}
              />
              <SliderControl
                id="slider-falloff-exponent"
                label="Falloff Exponent"
                value={params.backdrop.falloffExponent}
                min={1.1}
                max={3.2}
                step={0.05}
                unit=""
                onChange={(v) => onUpdateBackdrop('falloffExponent', v)}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <SliderControl
                  id="slider-contrast-curve"
                  label="Contrast Curve"
                  value={params.backdrop.contrastCurve}
                  min={0.78}
                  max={1.35}
                  step={0.02}
                  unit=""
                  onChange={(v) => onUpdateBackdrop('contrastCurve', v)}
                />
                <SliderControl
                  id="slider-octave-count"
                  label="FBM Octaves"
                  value={params.backdrop.octaveCount}
                  min={2}
                  max={6}
                  step={1}
                  unit=""
                  onChange={(v) => onUpdateBackdrop('octaveCount', v)}
                />
              </div>
              <div className="pt-1 flex items-center justify-between gap-3">
                <div>
                  <label
                    htmlFor="toggle-surface-plane"
                    className="block text-[11px] font-medium text-[#1A1A1D] cursor-pointer"
                  >
                    Optional Surface Fade
                  </label>
                  <span className="block text-[10px] text-[#787882]">
                    Off by default for seamless full-frame wall
                  </span>
                </div>
                <button
                  id="toggle-surface-plane"
                  type="button"
                  role="switch"
                  aria-checked={params.backdrop.surfacePlane}
                  onClick={() => onUpdateBackdrop('surfacePlane', !params.backdrop.surfacePlane)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors ${
                    params.backdrop.surfacePlane
                      ? 'bg-[#1F242D] border-[#1F242D]'
                      : 'bg-[#E5E5DF] border-[#D4D4CD]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform mt-[1px] ${
                      params.backdrop.surfacePlane ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>
          </CollapsibleSection>
        </>
      )}

      {/* Section 3B: Snowfall Controls (Christmas Mode Only) */}
      {params.mode === 'christmas-snowfall' && (
        <>
          <div className="h-px bg-[#ECECE7]" />
          <CollapsibleSection
            title="Snowfall & Glow"
            isOpen={openSections.snowfall}
            onToggle={() => toggleSection('snowfall')}
          >
            <div className="space-y-3">
              <SliderControl
                id="slider-snow-density"
                label="Snowfall Density"
                value={params.snowfall.density}
                min={15}
                max={100}
                unit="%"
                onChange={(v) => onUpdateSnowfall('density', v)}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <SliderControl
                  id="slider-snow-min"
                  label="Min Flake"
                  value={params.snowfall.sizeMin}
                  min={1}
                  max={4}
                  step={0.2}
                  unit="px"
                  onChange={(v) =>
                    onUpdateSnowfall('sizeMin', Math.min(v, params.snowfall.sizeMax - 1))
                  }
                />
                <SliderControl
                  id="slider-snow-max"
                  label="Max Flake"
                  value={params.snowfall.sizeMax}
                  min={5}
                  max={16}
                  step={0.5}
                  unit="px"
                  onChange={(v) =>
                    onUpdateSnowfall('sizeMax', Math.max(v, params.snowfall.sizeMin + 1))
                  }
                />
              </div>
              <SliderControl
                id="slider-snow-blur"
                label="DoF Bokeh Blur Ratio"
                value={params.snowfall.depthBlur}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateSnowfall('depthBlur', v)}
              />
              <SliderControl
                id="slider-snow-wind"
                label="Wind Drift Angle"
                value={params.snowfall.windTiltDeg}
                min={-40}
                max={40}
                unit="°"
                onChange={(v) => onUpdateSnowfall('windTiltDeg', v)}
              />
              <SliderControl
                id="slider-snow-glow"
                label="Festive Bokeh Glow"
                value={params.snowfall.ambientGlow}
                min={10}
                max={100}
                unit="%"
                onChange={(v) => onUpdateSnowfall('ambientGlow', v)}
              />
              <SliderControl
                id="slider-snow-turbulence"
                label="Curl Drift Turbulence"
                value={params.snowfall.turbulence}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateSnowfall('turbulence', v)}
              />
              <div className="space-y-1.5 pt-0.5">
                <span className="block text-[11px] text-[#52525B]">Depth Layer Bias</span>
                <div className="grid grid-cols-3 gap-1">
                  {SNOW_DISTRIBUTION_OPTIONS.map((opt) => {
                    const active = params.snowfall.layerDistribution === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSnowfall('layerDistribution', opt.id)}
                        aria-pressed={active}
                        className={`px-1.5 py-1 rounded border text-[10px] font-medium transition-colors cursor-pointer truncate ${
                          active
                            ? 'bg-[#F5F4F0] border-[#8C6232] text-[#1A1A1D]'
                            : 'bg-white border-[#E5E5DF] text-[#52525B] hover:text-[#1A1A1D]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </CollapsibleSection>
        </>
      )}

      <div className="h-px bg-[#ECECE7]" />

      {/* Section 4: Flow, Density & Grain */}
      <CollapsibleSection
        title="Composition & Grain"
        isOpen={openSections.geometry}
        onToggle={() => toggleSection('geometry')}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <SliderControl
              id="slider-variation-variant"
              label="Topology Variant"
              value={params.variationVariant + 1}
              min={1}
              max={16}
              step={1}
              unit="/16"
              onChange={(v) => onUpdateParam('variationVariant', Math.max(0, Math.min(15, v - 1)))}
            />
            <SliderControl
              id="slider-warp-strength"
              label="Warp & Flow"
              value={params.warpStrength}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(v) => onUpdateParam('warpStrength', v)}
            />
          </div>
          <SliderControl
            id="slider-complexity"
            label={
              params.mode === 'christmas-snowfall' ? 'Ambient Detail Density' : 'Tonal Detail'
            }
            value={params.complexity}
            min={15}
            max={100}
            unit="%"
            onChange={(v) => onUpdateParam('complexity', v)}
          />
          <SliderControl
            id="slider-frequency"
            label={params.mode === 'backdrop-studio' ? 'Texture Scale' : 'Wave Frequency'}
            value={params.frequency}
            min={0.35}
            max={2.8}
            step={0.01}
            unit="×"
            onChange={(v) => onUpdateParam('frequency', v)}
          />
          <SliderControl
            id="slider-scale"
            label="Light Spread"
            value={params.scale}
            min={20}
            max={100}
            unit="%"
            onChange={(v) => onUpdateParam('scale', v)}
          />
          <SliderControl
            id="slider-angle"
            label="Light Angle"
            value={params.angleDeg}
            min={0}
            max={359}
            unit="°"
            onChange={(v) => onUpdateParam('angleDeg', v)}
          />
          <SliderControl
            id="slider-grain"
            label="Grain & Anti-Banding"
            value={params.grain}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onUpdateParam('grain', v)}
          />
        </div>
      </CollapsibleSection>
    </aside>
  );
};

interface CollapsibleSectionProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  isOpen,
  onToggle,
  children,
}) => (
  <section className="space-y-2.5">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="w-full flex items-center justify-between text-left py-0.5 cursor-pointer group"
    >
      <span className="text-xs font-semibold text-[#27272A] group-hover:text-black">{title}</span>
      <ChevronDown
        className={`w-3.5 h-3.5 text-[#71717A] transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
        aria-hidden="true"
      />
    </button>
    {isOpen && <div className="space-y-2.5 pt-0.5">{children}</div>}
  </section>
);

interface SliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-[11px]">
      <label htmlFor={id} className="text-[#52525B]">
        {label}
      </label>
      <span className="font-mono text-[#1A1A1D] tabular-nums">
        {value}
        {unit}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full studio-slider"
    />
  </div>
);
