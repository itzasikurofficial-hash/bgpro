import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { BatchGallery } from './components/BatchGallery';
import { CanvasStage } from './components/CanvasStage';
import { ControlsSidebar } from './components/ControlsSidebar';
import { DetailsDrawer } from './components/DetailsDrawer';
import { ModuleRail } from './components/ModuleRail';
import { RegistryView } from './components/RegistryView';
import { StudioHeader, StudioTab } from './components/StudioHeader';
import {
  computeFingerprint,
  evaluateAgainstRegistry,
  generateGuaranteedUniqueParams,
} from './engine/antiDuplicate';
import {
  buildMetadataCsv,
  calculateMegapixels,
  computeDimensionsForTierAndRatio,
  DEFAULT_ASPECT_RATIO,
  DEFAULT_RESOLUTION_TIER,
  generateStockMetadata,
  isResolutionValid,
} from './engine/metadata';
import { getHarmonyPalette } from './engine/palettes';
import { COMBINATORIAL_SPACE_SPEC } from './engine/prng';
import { clearRegistryStorage, loadRegistry, saveRegistry } from './engine/registry';
import { exportHighResJpgBlob, renderThumbnailDataUrl } from './engine/renderer';
import {
  ActiveStudioMode,
  AspectRatioId,
  BackdropSettings,
  BackgroundParams,
  BatchItem,
  EngineId,
  HarmonyId,
  RegistryEntry,
  ResolutionTierId,
  SimilarityReport,
  SnowfallSettings,
  StockMetadata,
} from './engine/types';

const INITIAL_EXPORT_DIMS = computeDimensionsForTierAndRatio(
  DEFAULT_RESOLUTION_TIER,
  DEFAULT_ASPECT_RATIO
);

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [registry, setRegistry] = useState<RegistryEntry[]>(() => loadRegistry());

  const [initialBoot] = useState(() => {
    const existing = loadRegistry();
    if (existing.length > 0) {
      const latest = existing[0];
      const evalRes = evaluateAgainstRegistry(
        latest.fingerprint,
        existing.slice(1).map((e) => e.fingerprint)
      );
      const maxSim = existing.length > 1
        ? evalRes.maxSimilarityPct
        : Math.round((100 - latest.uniquenessPct) * 10) / 10;
      const meta = generateStockMetadata(
        latest.params,
        INITIAL_EXPORT_DIMS.width,
        INITIAL_EXPORT_DIMS.height
      );
      return {
        params: latest.params,
        fingerprint: latest.fingerprint,
        report: {
          uniquenessPct: existing.length > 1 ? evalRes.uniquenessPct : latest.uniquenessPct,
          maxSimilarityPct: maxSim,
          vectorDistance: evalRes.minVectorDistance,
          totalSpaceLabel: COMBINATORIAL_SPACE_SPEC.displayLabel,
          nearestId: evalRes.nearestId,
          passedThreshold: maxSim <= 25 && (existing.length <= 1 || evalRes.minVectorDistance >= 0.28),
          consecutiveClean: true,
          mutationsApplied: 0,
        } satisfies SimilarityReport,
        meta,
        wasRestored: true,
      };
    }

    const res = generateGuaranteedUniqueParams({
      mode: 'backdrop-studio',
      registry: [],
      previous: null,
    });
    const meta = generateStockMetadata(
      res.params,
      INITIAL_EXPORT_DIMS.width,
      INITIAL_EXPORT_DIMS.height
    );
    return {
      params: res.params,
      fingerprint: res.fingerprint,
      report: res.report,
      meta,
      wasRestored: false,
    };
  });

  const [params, setParams] = useState<BackgroundParams>(initialBoot.params);
  const paramsRef = useRef<BackgroundParams>(initialBoot.params);
  paramsRef.current = params;
  const activeEntryIdRef = useRef<string | null>(initialBoot.fingerprint.id);
  const [report, setReport] = useState<SimilarityReport>(initialBoot.report);
  const [metadata, setMetadata] = useState<StockMetadata>(initialBoot.meta);
  const activeFingerprint = useMemo(() => computeFingerprint(params), [params]);

  const [lockEngine, setLockEngine] = useState(false);
  const [lockSeed, setLockSeed] = useState(false);

  const [resolutionTier, setResolutionTier] = useState<ResolutionTierId>(DEFAULT_RESOLUTION_TIER);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>(DEFAULT_ASPECT_RATIO);
  const [exportWidth, setExportWidth] = useState(INITIAL_EXPORT_DIMS.width);
  const [exportHeight, setExportHeight] = useState(INITIAL_EXPORT_DIMS.height);
  const [jpgQuality, setJpgQuality] = useState(97);

  const [isExporting, setIsExporting] = useState(false);
  const [isBatching, setIsBatching] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgressLabel, setZipProgressLabel] = useState('');
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);

  useEffect(() => {
    saveRegistry(registry);
  }, [registry]);

  useEffect(() => {
    if (!initialBoot.wasRestored && registry.length === 0) {
      const thumb = renderThumbnailDataUrl(initialBoot.params, 320, 180);
      const entry: RegistryEntry = {
        fingerprint: initialBoot.fingerprint,
        params: initialBoot.params,
        uniquenessPct: initialBoot.report.uniquenessPct,
        title: initialBoot.meta.title,
        thumbnailDataUrl: thumb,
      };
      setRegistry([entry]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const megapixels = useMemo(
    () => calculateMegapixels(exportWidth, exportHeight),
    [exportWidth, exportHeight]
  );
  const resolutionValid = useMemo(
    () => isResolutionValid(exportWidth, exportHeight),
    [exportWidth, exportHeight]
  );

  const updateExportDimensions = useCallback(
    (w: number, h: number) => {
      const cleanW = Number.isFinite(w) ? Math.max(0, Math.round(w)) : INITIAL_EXPORT_DIMS.width;
      const cleanH = Number.isFinite(h) ? Math.max(0, Math.round(h)) : INITIAL_EXPORT_DIMS.height;
      setExportWidth(cleanW);
      setExportHeight(cleanH);
      const refreshed = generateStockMetadata(paramsRef.current, cleanW, cleanH);
      setMetadata((prev) => ({
        ...refreshed,
        title: prev.title,
        keywords: prev.keywords,
      }));
    },
    []
  );

  const handleSelectResolutionTier = useCallback(
    (tier: ResolutionTierId) => {
      if (tier === 'custom') {
        setResolutionTier('custom');
        setDetailsOpen(true);
        return;
      }
      setResolutionTier(tier);
      const dims = computeDimensionsForTierAndRatio(tier, aspectRatio);
      updateExportDimensions(dims.width, dims.height);
    },
    [aspectRatio, updateExportDimensions]
  );

  const handleSelectAspectRatio = useCallback(
    (ratio: AspectRatioId) => {
      setAspectRatio(ratio);
      const effectiveTier = resolutionTier === 'custom' ? '8k' : resolutionTier;
      if (resolutionTier === 'custom') {
        setResolutionTier('8k');
      }
      const dims = computeDimensionsForTierAndRatio(effectiveTier, ratio);
      updateExportDimensions(dims.width, dims.height);
    },
    [resolutionTier, updateExportDimensions]
  );

  const handleChangeCustomDimensions = useCallback(
    (w: number, h: number) => {
      setResolutionTier('custom');
      updateExportDimensions(w, h);
    },
    [updateExportDimensions]
  );

  const commitGeneratedDesign = useCallback(
    (
      nextParams: BackgroundParams,
      nextFingerprint: ReturnType<typeof computeFingerprint>,
      nextReport: SimilarityReport,
      currentRegistry: RegistryEntry[]
    ): RegistryEntry[] => {
      const nextMeta = generateStockMetadata(nextParams, exportWidth, exportHeight);
      const thumb = renderThumbnailDataUrl(nextParams, 320, 180);
      const entry: RegistryEntry = {
        fingerprint: nextFingerprint,
        params: nextParams,
        uniquenessPct: nextReport.uniquenessPct,
        title: nextMeta.title,
        thumbnailDataUrl: thumb,
      };
      const updated = [entry, ...currentRegistry].slice(0, 300);
      activeEntryIdRef.current = nextFingerprint.id;
      paramsRef.current = nextParams;
      setParams(nextParams);
      setReport(nextReport);
      setMetadata(nextMeta);
      setRegistry(updated);
      return updated;
    },
    [exportWidth, exportHeight]
  );

  const applyManualEdit = useCallback(
    (updater: (prev: BackgroundParams) => BackgroundParams) => {
      const nextParams = updater(paramsRef.current);
      paramsRef.current = nextParams;
      setParams(nextParams);
      const fp = computeFingerprint(nextParams);
      const fps = registry
        .filter((e) => e.fingerprint.id !== activeEntryIdRef.current)
        .map((e) => e.fingerprint);
      const evalRes = evaluateAgainstRegistry(fp, fps);
      setReport({
        uniquenessPct: evalRes.uniquenessPct,
        maxSimilarityPct: evalRes.maxSimilarityPct,
        vectorDistance: evalRes.minVectorDistance,
        totalSpaceLabel: COMBINATORIAL_SPACE_SPEC.displayLabel,
        nearestId: evalRes.nearestId,
        passedThreshold:
          evalRes.maxSimilarityPct <= 25 &&
          (fps.length === 0 || evalRes.minVectorDistance >= 0.28),
        consecutiveClean: true,
        mutationsApplied: 0,
      });
      setMetadata(generateStockMetadata(nextParams, exportWidth, exportHeight));
    },
    [registry, exportWidth, exportHeight]
  );

  const handleGenerateUnique = useCallback(() => {
    const fps = registry.map((e) => e.fingerprint);
    const res = generateGuaranteedUniqueParams({
      mode: paramsRef.current.mode,
      registry: fps,
      previous: fps[0] ?? null,
      lockedEngineId: lockEngine ? paramsRef.current.engineId : null,
      baseSeed: lockSeed ? paramsRef.current.seed : undefined,
      backdropOverride: {
        surfacePlane: paramsRef.current.backdrop.surfacePlane,
      },
    });
    commitGeneratedDesign(res.params, res.fingerprint, res.report, registry);
    if (activeTab !== 'studio') {
      setActiveTab('studio');
    }
  }, [registry, lockEngine, lockSeed, commitGeneratedDesign, activeTab]);

  const handleSelectMode = useCallback(
    (nextMode: ActiveStudioMode) => {
      if (nextMode === paramsRef.current.mode) return;
      const fps = registry.map((e) => e.fingerprint);
      const res = generateGuaranteedUniqueParams({
        mode: nextMode,
        registry: fps,
        previous: fps[0] ?? null,
      });
      commitGeneratedDesign(res.params, res.fingerprint, res.report, registry);
      if (activeTab !== 'studio') {
        setActiveTab('studio');
      }
    },
    [registry, commitGeneratedDesign, activeTab]
  );

  const handleSelectEngine = useCallback(
    (engineId: EngineId) => {
      applyManualEdit((prev) => ({ ...prev, engineId }));
    },
    [applyManualEdit]
  );

  const handleSelectHarmony = useCallback(
    (harmonyId: HarmonyId) => {
      applyManualEdit((prev) => {
        const palette = getHarmonyPalette(harmonyId, prev.mode);
        return {
          ...prev,
          harmonyId,
          colors: [...palette.colors] as [string, string, string, string],
        };
      });
    },
    [applyManualEdit]
  );

  const handleUpdateColor = useCallback(
    (index: number, hex: string) => {
      applyManualEdit((prev) => {
        const nextColors = [...prev.colors] as [string, string, string, string];
        nextColors[index] = hex;
        return {
          ...prev,
          harmonyId: 'custom',
          colors: nextColors,
        };
      });
    },
    [applyManualEdit]
  );

  const handleUpdateParam = useCallback(
    <K extends keyof BackgroundParams>(key: K, value: BackgroundParams[K]) => {
      applyManualEdit((prev) => ({ ...prev, [key]: value }));
    },
    [applyManualEdit]
  );

  const handleUpdateBackdrop = useCallback(
    <K extends keyof BackdropSettings>(key: K, value: BackdropSettings[K]) => {
      applyManualEdit((prev) => ({
        ...prev,
        backdrop: {
          ...prev.backdrop,
          [key]: value,
        },
      }));
    },
    [applyManualEdit]
  );

  const handleUpdateSnowfall = useCallback(
    <K extends keyof SnowfallSettings>(key: K, value: SnowfallSettings[K]) => {
      applyManualEdit((prev) => ({
        ...prev,
        snowfall: {
          ...prev.snowfall,
          [key]: value,
        },
      }));
    },
    [applyManualEdit]
  );

  const handleRerollSeed = useCallback(() => {
    if (lockSeed) return;
    const nextSeed = Math.floor(Math.random() * 0xfffffffe) + 1;
    applyManualEdit((prev) => ({ ...prev, seed: nextSeed }));
  }, [lockSeed, applyManualEdit]);

  const handleDownloadJpg = useCallback(async () => {
    if (!resolutionValid) return;
    setIsExporting(true);
    try {
      const current = paramsRef.current;
      const fp = computeFingerprint(current);
      const alreadyExists = registry.some(
        (r) =>
          r.fingerprint.vectorHash === fp.vectorHash &&
          r.fingerprint.seed === fp.seed &&
          r.fingerprint.engineId === fp.engineId
      );
      if (!alreadyExists) {
        activeEntryIdRef.current = fp.id;
        const thumb = renderThumbnailDataUrl(current, 320, 180);
        setRegistry((prev) =>
          [
            {
              fingerprint: fp,
              params: current,
              uniquenessPct: report.uniquenessPct,
              title: metadata.title,
              thumbnailDataUrl: thumb,
            },
            ...prev,
          ].slice(0, 300)
        );
      }

      const blob = await exportHighResJpgBlob(
        current,
        exportWidth,
        exportHeight,
        jpgQuality / 100
      );
      triggerBlobDownload(blob, metadata.filename);
    } finally {
      setIsExporting(false);
    }
  }, [
    resolutionValid,
    registry,
    report.uniquenessPct,
    metadata,
    exportWidth,
    exportHeight,
    jpgQuality,
  ]);

  const handleRunBatch = useCallback(
    (count: 5 | 10) => {
      setIsBatching(true);
      setTimeout(() => {
        try {
          let workingRegistry = [...registry];
          const generated: BatchItem[] = [];
          const activeMode = paramsRef.current.mode;
          const keepSurfacePlane = paramsRef.current.backdrop.surfacePlane;

          for (let i = 0; i < count; i++) {
            const fps = workingRegistry.map((e) => e.fingerprint);
            const res = generateGuaranteedUniqueParams({
              mode: activeMode,
              registry: fps,
              previous: fps[0] ?? null,
              backdropOverride: {
                surfacePlane: keepSurfacePlane,
              },
            });
            const meta = generateStockMetadata(res.params, exportWidth, exportHeight);
            const previewDataUrl = renderThumbnailDataUrl(res.params, 480, 288);

            const entry: RegistryEntry = {
              fingerprint: res.fingerprint,
              params: res.params,
              uniquenessPct: res.report.uniquenessPct,
              title: meta.title,
              thumbnailDataUrl: previewDataUrl,
            };
            workingRegistry = [entry, ...workingRegistry].slice(0, 300);

            generated.push({
              id: res.fingerprint.id,
              params: res.params,
              fingerprint: res.fingerprint,
              report: res.report,
              metadata: meta,
              previewDataUrl,
            });
          }

          setRegistry(workingRegistry);
          setBatchItems(generated);
          if (generated.length > 0) {
            const head = generated[0];
            activeEntryIdRef.current = head.fingerprint.id;
            paramsRef.current = head.params;
            setParams(head.params);
            setReport(head.report);
            setMetadata(head.metadata);
          }
          setActiveTab('batch');
        } finally {
          setIsBatching(false);
        }
      }, 20);
    },
    [registry, exportWidth, exportHeight]
  );

  const handleDownloadBatchItemJpg = useCallback(
    async (item: BatchItem) => {
      if (!resolutionValid) return;
      const meta = generateStockMetadata(item.params, exportWidth, exportHeight);
      const blob = await exportHighResJpgBlob(
        item.params,
        exportWidth,
        exportHeight,
        jpgQuality / 100
      );
      triggerBlobDownload(blob, meta.filename);
    },
    [resolutionValid, exportWidth, exportHeight, jpgQuality]
  );

  const handleDownloadAllZip = useCallback(async () => {
    if (!resolutionValid || batchItems.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const refreshedItems: Array<{ metadata: StockMetadata }> = [];

      for (let i = 0; i < batchItems.length; i++) {
        setZipProgressLabel(`Rendering ${i + 1}/${batchItems.length}...`);
        const item = batchItems[i];
        const meta = generateStockMetadata(item.params, exportWidth, exportHeight);
        refreshedItems.push({ metadata: meta });
        const blob = await exportHighResJpgBlob(
          item.params,
          exportWidth,
          exportHeight,
          jpgQuality / 100
        );
        zip.file(meta.filename, blob);
      }

      setZipProgressLabel('Adding CSV...');
      zip.file('evergreen-metadata.csv', buildMetadataCsv(refreshedItems));
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const stamp = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(
        zipBlob,
        `evergreen-${paramsRef.current.mode}-batch-${batchItems.length}-${stamp}.zip`
      );
    } finally {
      setIsZipping(false);
      setZipProgressLabel('');
    }
  }, [resolutionValid, batchItems, exportWidth, exportHeight, jpgQuality]);

  const handleLoadInStudio = useCallback(
    (entry: { params: BackgroundParams; fingerprint: ReturnType<typeof computeFingerprint> }) => {
      activeEntryIdRef.current = entry.fingerprint.id;
      paramsRef.current = entry.params;
      setParams(entry.params);
      const others = registry
        .filter((r) => r.fingerprint.id !== entry.fingerprint.id)
        .map((r) => r.fingerprint);
      const evalRes = evaluateAgainstRegistry(entry.fingerprint, others);
      setReport({
        uniquenessPct: evalRes.uniquenessPct,
        maxSimilarityPct: evalRes.maxSimilarityPct,
        vectorDistance: evalRes.minVectorDistance,
        totalSpaceLabel: COMBINATORIAL_SPACE_SPEC.displayLabel,
        nearestId: evalRes.nearestId,
        passedThreshold:
          evalRes.maxSimilarityPct <= 25 &&
          (others.length === 0 || evalRes.minVectorDistance >= 0.28),
        consecutiveClean: true,
        mutationsApplied: 0,
      });
      setMetadata(generateStockMetadata(entry.params, exportWidth, exportHeight));
      setActiveTab('studio');
    },
    [registry, exportWidth, exportHeight]
  );

  const handleDeleteEntry = useCallback((id: string) => {
    setRegistry((prev) => prev.filter((item) => item.fingerprint.id !== id));
  }, []);

  const handleClearRegistry = useCallback(() => {
    clearRegistryStorage();
    setRegistry([]);
  }, []);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#F5F5F2] text-[#1A1A1D]">
      <StudioHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onGenerateUnique={handleGenerateUnique}
        onToggleDetailsDrawer={() => setDetailsOpen((prev) => !prev)}
        detailsOpen={detailsOpen}
        registryCount={registry.length}
        isBusy={isBatching || isZipping}
      />

      {/* Mobile Tab Bar (< md) */}
      <nav
        aria-label="Mobile workspace sections"
        className="flex md:hidden border-b border-[#E5E5DF] bg-white px-3"
      >
        {(['studio', 'batch', 'registry'] as const).map((tab) => {
          const active = activeTab === tab;
          const label =
            tab === 'studio'
              ? 'Studio'
              : tab === 'batch'
                ? 'Batch'
                : `Registry (${registry.length})`;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#1F242D] text-[#1A1A1D]'
                  : 'border-transparent text-[#6A6A73]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>

      {activeTab === 'studio' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 lg:overflow-hidden relative">
          <ModuleRail activeMode={params.mode} onSelectMode={handleSelectMode} />

          <ControlsSidebar
            params={params}
            report={report}
            fingerprint={activeFingerprint}
            registryCount={registry.length}
            lockEngine={lockEngine}
            lockSeed={lockSeed}
            onToggleLockEngine={setLockEngine}
            onToggleLockSeed={setLockSeed}
            onSelectEngine={handleSelectEngine}
            onSelectHarmony={handleSelectHarmony}
            onUpdateColor={handleUpdateColor}
            onUpdateParam={handleUpdateParam}
            onUpdateBackdrop={handleUpdateBackdrop}
            onUpdateSnowfall={handleUpdateSnowfall}
            onRerollSeed={handleRerollSeed}
          />

          <CanvasStage
            params={params}
            report={report}
            resolutionTier={resolutionTier}
            aspectRatio={aspectRatio}
            exportWidth={exportWidth}
            exportHeight={exportHeight}
            megapixels={megapixels}
            isResolutionValid={resolutionValid}
            onSelectTier={handleSelectResolutionTier}
            onSelectAspectRatio={handleSelectAspectRatio}
            onGenerateUnique={handleGenerateUnique}
            onRunBatch={handleRunBatch}
            onDownloadJpg={handleDownloadJpg}
            onToggleDetailsDrawer={() => setDetailsOpen((prev) => !prev)}
            isExporting={isExporting}
            isBatching={isBatching}
          />

          <DetailsDrawer
            isOpen={detailsOpen}
            onClose={() => setDetailsOpen(false)}
            resolutionTier={resolutionTier}
            aspectRatio={aspectRatio}
            exportWidth={exportWidth}
            exportHeight={exportHeight}
            megapixels={megapixels}
            isResolutionValid={resolutionValid}
            jpgQuality={jpgQuality}
            onSelectTier={handleSelectResolutionTier}
            onSelectAspectRatio={handleSelectAspectRatio}
            onChangeCustomDimensions={handleChangeCustomDimensions}
            onChangeQuality={setJpgQuality}
            metadata={metadata}
            onChangeTitle={(title) => setMetadata((prev) => ({ ...prev, title }))}
            onChangeKeywordsText={(raw) =>
              setMetadata((prev) => ({
                ...prev,
                keywords: raw
                  .split(',')
                  .map((k) => k.trim())
                  .filter(Boolean),
              }))
            }
            report={report}
            fingerprint={activeFingerprint}
            registryCount={registry.length}
            onDownloadJpg={handleDownloadJpg}
            isExporting={isExporting}
          />
        </div>
      )}

      {activeTab === 'batch' && (
        <BatchGallery
          mode={params.mode}
          items={batchItems}
          exportWidth={exportWidth}
          exportHeight={exportHeight}
          isResolutionValid={resolutionValid}
          isBatching={isBatching}
          isZipping={isZipping}
          zipProgressLabel={zipProgressLabel}
          onRunBatch={handleRunBatch}
          onDownloadItemJpg={handleDownloadBatchItemJpg}
          onDownloadAllZip={handleDownloadAllZip}
          onLoadInStudio={handleLoadInStudio}
        />
      )}

      {activeTab === 'registry' && (
        <RegistryView
          entries={registry}
          onLoadEntry={handleLoadInStudio}
          onDeleteEntry={handleDeleteEntry}
          onClearRegistry={handleClearRegistry}
        />
      )}
    </div>
  );
}
