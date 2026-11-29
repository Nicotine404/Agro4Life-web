import React, { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import {
  OfflineArchiveModal,
} from '../components/OfflineArchiveModal';
import { useApp } from '../context/AppContext';
import { AgroPocketGuide, OfflineAnalysisArchive } from '../types';
import { exportArchiveToPdf, exportGuideToPdf } from '../utils/pdfExport';

function downloadGuideText(guide: AgroPocketGuide, lang: 'es' | 'en') {
  const title = lang === 'en' ? guide.title_en : guide.title_es;
  const content = lang === 'en' ? guide.content_en : guide.content_es;
  const sections = (guide.sections || [])
    .map(
      (s) =>
        `\n## ${lang === 'en' ? s.heading_en : s.heading_es}\n${
          lang === 'en' ? s.body_en : s.body_es
        }`
    )
    .join('\n');
  const fullText = `${title}\n${lang === 'en' ? guide.updated_en : guide.updated_es}\n\n${content}${sections}\n`;
  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AgroPocketPage: React.FC = () => {
  const {
    lang,
    user,
    connectivity,
    setConnectivity,
    syncOffline,
    lastSyncLabel,
    availableUpdates,
    pocketGuides,
    pocketQueries,
    pocketDiags,
    pocketArchives,
    selectedGuideId,
    setSelectedGuideId,
    selectedArchiveId,
    setSelectedArchiveId,
    addCustomPocketGuide,
    addPocketQuery,
    removePocketGuide,
    removePocketArchive,
    restoreSampleCache,
    storageLimitMb,
    storageUsedMb,
    storageBreakdown,
    navigate,
  } = useApp();

  const [readingGuide, setReadingGuide] = useState<AgroPocketGuide | null>(null);
  const [readingArchive, setReadingArchive] = useState<OfflineAnalysisArchive | null>(null);
  const [readingNote, setReadingNote] = useState<{
    title: string;
    body: string;
  } | null>(null);
  const [filterText, setFilterText] = useState('');

  // Create custom offline guide modal
  const [newGuideOpen, setNewGuideOpen] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gCat, setGCat] = useState('Soya');
  const [gContent, setGContent] = useState('');
  const [gSteps, setGSteps] = useState('');

  // Create quick query modal
  const [newQueryOpen, setNewQueryOpen] = useState(false);
  const [qTitle, setQTitle] = useState('');
  const [qDetail, setQDetail] = useState('');
  const [qAiLoading, setQAiLoading] = useState(false);
  const [qAiError, setQAiError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedGuideId) {
      const found = pocketGuides.find((g) => g.id === selectedGuideId);
      if (found) setReadingGuide(found);
      setSelectedGuideId(null);
    }
  }, [selectedGuideId, pocketGuides, setSelectedGuideId]);

  useEffect(() => {
    if (selectedArchiveId) {
      const found = pocketArchives.find(
        (a) => a.id === selectedArchiveId || a.analysisId === selectedArchiveId
      );
      if (found) setReadingArchive(found);
      setSelectedArchiveId(null);
    }
  }, [selectedArchiveId, pocketArchives, setSelectedArchiveId]);

  const effectiveConn = connectivity;
  const pendingUploads =
    pocketGuides.filter((g) => g.syncStatus === 'pending').length +
    pocketArchives.filter((a) => a.syncStatus === 'pending').length;

  const guidesPercent = Math.min(100, Math.round((storageBreakdown.guidesMb / storageLimitMb) * 100));
  const archivesPercent = Math.min(100, Math.round((storageBreakdown.archivesMb / storageLimitMb) * 100));
  const imagesPercent = Math.min(100, Math.round((storageBreakdown.imagesMb / storageLimitMb) * 100));
  const queriesPercent = Math.min(100, Math.round((storageBreakdown.queriesMb / storageLimitMb) * 100));
  const remainingMb = Number(Math.max(0, storageLimitMb - storageUsedMb).toFixed(1));

  const trimmed = filterText.trim().toLowerCase();
  const visibleGuides = trimmed
    ? pocketGuides.filter(
        (g) =>
          (lang === 'en' ? g.title_en : g.title_es).toLowerCase().includes(trimmed) ||
          (lang === 'en' ? g.categoryLabel_en : g.categoryLabel_es)
            .toLowerCase()
            .includes(trimmed) ||
          (lang === 'en' ? g.content_en : g.content_es).toLowerCase().includes(trimmed)
      )
    : pocketGuides;

  const visibleArchives = trimmed
    ? pocketArchives.filter(
        (a) =>
          a.analysis.title.toLowerCase().includes(trimmed) ||
          (a.analysis.fileName || '').toLowerCase().includes(trimmed) ||
          a.analysis.crop.toLowerCase().includes(trimmed) ||
          a.analysis.municipality.toLowerCase().includes(trimmed) ||
          a.analysis.executiveSummary.toLowerCase().includes(trimmed)
      )
    : pocketArchives;

  const handleCreateGuide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim() || !gContent.trim()) return;
    addCustomPocketGuide({
      categoryLabel_es: gCat,
      categoryLabel_en: gCat,
      tone: 'primary',
      title_es: gTitle.trim(),
      title_en: gTitle.trim(),
      updated_es: 'Creado hoy',
      updated_en: 'Created today',
      sizeMb: 0.4,
      syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
      content_es: gContent.trim(),
      content_en: gContent.trim(),
      sections: gSteps.trim()
        ? [
            {
              heading_es: 'Notas y pasos de campo',
              heading_en: 'Field notes & steps',
              body_es: gSteps.trim(),
              body_en: gSteps.trim(),
            },
          ]
        : undefined,
    });
    setGTitle('');
    setGContent('');
    setGSteps('');
    setNewGuideOpen(false);
  };

  const handleGenerateQueryAnswer = async () => {
    if (!qTitle.trim()) return;
    if (connectivity === 'offline') {
      setQAiError(
        lang === 'en'
          ? 'Connect to internet to generate an AI answer before saving offline.'
          : 'Conéctate a internet para generar la respuesta con IA antes de guardarla offline.'
      );
      return;
    }
    setQAiError(null);
    setQAiLoading(true);
    try {
      const resp = await fetch('/api/pocket/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: qTitle.trim(),
          municipality: user.municipality,
          crops: user.cropsText,
          lang,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Error contacting Gemini AI.');
      setQDetail(data.answer || '');
    } catch (err: unknown) {
      setQAiError(err instanceof Error ? err.message : 'Error contacting AI.');
    } finally {
      setQAiLoading(false);
    }
  };

  const handleCreateQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTitle.trim() || !qDetail.trim()) return;
    addPocketQuery({
      title_es: qTitle.trim(),
      title_en: qTitle.trim(),
      detail_es: qDetail.trim(),
      detail_en: qDetail.trim(),
      tone: 'info',
    });
    setQTitle('');
    setQDetail('');
    setQAiError(null);
    setNewQueryOpen(false);
  };

  return (
    <AppShell
      pageTitle_es="AgroPocket — Modo Campo Offline"
      pageTitle_en="AgroPocket — Offline Field Mode"
      showMobileBottomNav
      headerAction={
        <button
          type="button"
          onClick={() => setNewGuideOpen(true)}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md whitespace-nowrap shrink-0"
        >
          <Icon name="note_add" className="text-[18px]" />
          <span>{lang === 'en' ? 'New offline card' : 'Nueva ficha offline'}</span>
        </button>
      }
    >
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Prominent Connectivity Banner & Simulator */}
        <section className="bg-surface border border-outline-variant border-l-4 border-l-warning rounded-lg p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
          <div className="flex items-start gap-gutter-md">
            <span
              className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${
                effectiveConn === 'connected'
                  ? 'bg-primary-container text-on-primary-container'
                  : effectiveConn === 'syncing'
                  ? 'bg-info-container text-on-info-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <Icon
                name={
                  effectiveConn === 'connected'
                    ? 'wifi'
                    : effectiveConn === 'syncing'
                    ? 'sync'
                    : 'wifi_off'
                }
                className={`text-[24px] ${effectiveConn === 'syncing' ? 'animate-spin' : ''}`}
              />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md ${
                    effectiveConn === 'connected'
                      ? 'bg-primary-container text-on-primary-container'
                      : effectiveConn === 'syncing'
                      ? 'bg-info-container text-on-info-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  <span>
                    {effectiveConn === 'connected'
                      ? lang === 'en'
                        ? 'Connected'
                        : 'Conectado'
                      : effectiveConn === 'syncing'
                      ? lang === 'en'
                        ? 'Syncing'
                        : 'Sincronizando'
                      : lang === 'en'
                      ? 'Offline'
                      : 'Sin conexión'}
                  </span>
                </span>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {lang === 'en'
                    ? '(Field network state simulator)'
                    : '(Simulador de estado de red en campo)'}
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant mt-2 max-w-prose">
                {lang === 'en'
                  ? 'You can access downloaded guides, diagnostics, and saved queries without internet. New AI analysis, community posts, and cloud sync require connectivity.'
                  : 'Puedes consultar tus fichas descargadas, diagnósticos y consultas guardadas sin internet. El análisis IA nuevo, publicaciones y sincronización en la nube requieren conexión.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConnectivity('connected')}
              className={`min-h-[44px] px-3 py-2 rounded-sm font-label text-label-md transition-colors ${
                effectiveConn === 'connected'
                  ? 'bg-primary-container text-on-primary-container border border-primary/30'
                  : 'border border-outline-variant hover:bg-surface-subtle'
              }`}
            >
              {lang === 'en' ? 'Connected' : 'Conectado'}
            </button>
            <button
              type="button"
              onClick={() => setConnectivity('offline')}
              className={`min-h-[44px] px-3 py-2 rounded-sm font-label text-label-md transition-colors ${
                effectiveConn === 'offline'
                  ? 'bg-warning-container text-on-warning-container border border-warning/40'
                  : 'border border-outline-variant hover:bg-surface-subtle'
              }`}
            >
              {lang === 'en' ? 'Offline' : 'Sin conexión'}
            </button>
            <button
              type="button"
              onClick={syncOffline}
              className="min-h-[44px] px-3 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors"
            >
              {lang === 'en' ? 'Sync' : 'Sincronizar'}
            </button>
          </div>
        </section>

        {/* Main Grid: Saved Guides + Storage & Sync */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-xl items-start">
          {/* Left 2 cols: Offline History Archives, Saved Guides, Recent Queries, Saved Diagnostics */}
          <div className="xl:col-span-2 flex flex-col gap-gutter-xl">
            {/* Historial de Resúmenes y Fichas (Offline) */}
            <section className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-sm bg-info-container text-on-info-container flex items-center justify-center">
                      <Icon name="history" className="text-[16px]" />
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface">
                      {lang === 'en'
                        ? 'Summaries & Technical Cards History'
                        : 'Historial de Resúmenes y Fichas'}
                    </h2>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant mt-1">
                    {lang === 'en'
                      ? 'Previously generated document summaries and adapted cards stored offline in your 200 MB local vault.'
                      : 'Resúmenes de documentos y fichas técnicas generadas previamente, accesibles sin internet dentro de tus 200 MB locales.'}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm tabular-nums whitespace-nowrap self-start sm:self-center">
                  {pocketArchives.length}{' '}
                  {lang === 'en' ? 'archived docs' : 'documentos'}
                </span>
              </div>

              {visibleArchives.length === 0 ? (
                <div className="py-5 text-center rounded-md bg-surface-subtle border border-outline-variant px-4 flex flex-col items-center gap-2">
                  <p className="font-body text-body-md text-on-surface-variant">
                    {pocketArchives.length === 0
                      ? lang === 'en'
                        ? 'No document summaries archived yet. Run an AI analysis or restore sample pack.'
                        : 'No hay resúmenes archivados todavía. Genera un análisis IA o restaura el paquete base.'
                      : lang === 'en'
                      ? 'No archived summaries match your search.'
                      : 'Ningún resumen del historial coincide con tu búsqueda.'}
                  </p>
                  {pocketArchives.length === 0 && (
                    <button
                      type="button"
                      onClick={() => navigate('analysis')}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-sm bg-primary text-on-primary font-label text-label-md"
                    >
                      {lang === 'en' ? 'Go to AI Analysis' : 'Ir a Análisis IA'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {visibleArchives.map((arch) => {
                    const anl = arch.analysis;
                    const cardCount = (anl.cards || []).length;
                    return (
                      <div
                        key={arch.id}
                        className="py-gutter-md first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-subtle/50 rounded-sm px-1 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setReadingArchive(arch)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-xs bg-info-container text-on-info-container font-label text-label-sm">
                              {anl.crop}
                            </span>
                            <h3 className="font-label text-label-lg text-on-surface">
                              {anl.title}
                            </h3>
                          </div>
                          <p className="font-body text-body-md text-on-surface-variant line-clamp-1 mt-0.5">
                            {anl.executiveSummary}
                          </p>
                          <p className="font-label text-label-sm text-on-surface-variant mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="truncate max-w-[210px]">{anl.fileName}</span>
                            <span>•</span>
                            <span>
                              {cardCount}{' '}
                              {lang === 'en' ? 'cards' : 'fichas'}
                            </span>
                            <span>•</span>
                            <span className="font-mono text-mono-sm">{arch.sizeMb} MB</span>
                            <span>•</span>
                            <span>{arch.savedAt}</span>
                          </p>
                        </button>

                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm ${
                              arch.syncStatus === 'ready'
                                ? 'bg-primary-container text-on-primary-container'
                                : 'bg-warning-container text-on-warning-container'
                            }`}
                          >
                            <Icon
                              name={arch.syncStatus === 'ready' ? 'offline_pin' : 'sync_problem'}
                              className="text-[15px]"
                            />
                            <span>
                              {arch.syncStatus === 'ready'
                                ? lang === 'en'
                                  ? 'Offline ready'
                                  : 'Listo offline'
                                : lang === 'en'
                                ? 'Pending sync'
                                : 'Pendiente'}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => exportArchiveToPdf(arch, lang)}
                            title={
                              lang === 'en'
                                ? 'Export summary & cards as PDF'
                                : 'Exportar resumen y fichas en PDF'
                            }
                            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle text-on-surface font-label text-label-sm"
                            aria-label={
                              lang === 'en'
                                ? 'Export summary & cards as PDF'
                                : 'Exportar resumen y fichas en PDF'
                            }
                          >
                            <Icon name="picture_as_pdf" className="text-[17px] text-primary" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removePocketArchive(arch.id)}
                            title={lang === 'en' ? 'Remove from offline' : 'Quitar de offline'}
                            className="w-9 h-9 flex items-center justify-center rounded-sm border border-outline-variant bg-surface hover:bg-danger-container hover:text-on-danger-container text-on-surface-variant"
                            aria-label={lang === 'en' ? 'Remove from offline' : 'Quitar de offline'}
                          >
                            <Icon name="delete_outline" className="text-[18px]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? 'My Saved Guides' : 'Mis Fichas Guardadas'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums whitespace-nowrap self-start sm:self-center">
                  {pocketGuides.length}{' '}
                  <span>
                    {lang === 'en' ? 'stored locally' : 'guardadas localmente'}
                  </span>
                </span>
              </div>

              {/* Offline Search Bar */}
              <div className="relative">
                <Icon
                  name="search"
                  className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Search offline cards by crop, pest, or title...'
                      : 'Filtrar fichas offline por cultivo, plaga o título...'
                  }
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-md bg-surface-subtle border border-outline-variant text-body-md focus:bg-surface focus:border-primary focus:outline-none"
                />
              </div>

              {visibleGuides.length === 0 ? (
                <div className="py-6 text-center flex flex-col items-center gap-3">
                  <p className="font-body text-body-md text-on-surface-variant">
                    {pocketGuides.length === 0
                      ? lang === 'en'
                        ? 'Offline guide cache is empty. Save guides from AI Analysis, Community, or restore base pack.'
                        : 'La caché de fichas está vacía. Guarda guías desde Análisis IA, Comunidad o restaura el paquete base.'
                      : lang === 'en'
                      ? 'No saved cards match your filter.'
                      : 'Ninguna ficha guardada coincide con tu búsqueda.'}
                  </p>
                  {pocketGuides.length === 0 && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={restoreSampleCache}
                        className="min-h-[40px] px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md"
                      >
                        {lang === 'en' ? 'Restore base guides' : 'Restaurar fichas base'}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('analysis')}
                        className="min-h-[40px] px-4 py-2 rounded-sm border border-primary text-primary font-label text-label-md"
                      >
                        {lang === 'en' ? 'Create from AI Analysis' : 'Crear desde Análisis IA'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {visibleGuides.map((guide) => {
                    const catPill =
                      guide.tone === 'warning'
                        ? 'bg-warning-container text-on-warning-container'
                        : guide.tone === 'info'
                        ? 'bg-info-container text-on-info-container'
                        : 'bg-primary-container text-on-primary-container';

                    return (
                      <div
                        key={guide.id}
                        className="py-gutter-md first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-surface-subtle/50 rounded-sm px-1 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setReadingGuide(guide)}
                          className="flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-xs font-label text-label-sm ${catPill}`}
                            >
                              {lang === 'en'
                                ? guide.categoryLabel_en
                                : guide.categoryLabel_es}
                            </span>
                            <h3 className="font-label text-label-lg text-on-surface">
                              {lang === 'en' ? guide.title_en : guide.title_es}
                            </h3>
                          </div>
                          <p className="font-label text-label-sm text-on-surface-variant mt-1">
                            <span>
                              {lang === 'en' ? guide.updated_en : guide.updated_es}
                            </span>{' '}
                            • <span className="font-mono text-mono-sm">{guide.sizeMb} MB</span>
                          </p>
                        </button>

                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                          {guide.syncStatus === 'ready' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                              <Icon name="offline_pin" className="text-[15px]" />
                              <span>
                                {lang === 'en'
                                  ? 'Available offline'
                                  : 'Disponible offline'}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                              <Icon name="sync_problem" className="text-[15px]" />
                              <span>
                                {lang === 'en'
                                  ? 'Pending synchronization'
                                  : 'Pendiente de sincronizar'}
                              </span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => exportGuideToPdf(guide, lang)}
                            title={
                              lang === 'en'
                                ? 'Export technical card as PDF'
                                : 'Exportar ficha en PDF'
                            }
                            className="inline-flex items-center gap-1 h-9 px-2.5 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle text-on-surface font-label text-label-sm"
                            aria-label={
                              lang === 'en'
                                ? 'Export technical card as PDF'
                                : 'Exportar ficha en PDF'
                            }
                          >
                            <Icon name="picture_as_pdf" className="text-[17px] text-primary" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removePocketGuide(guide.id)}
                            title={lang === 'en' ? 'Remove from offline' : 'Quitar de offline'}
                            className="w-9 h-9 flex items-center justify-center rounded-sm border border-outline-variant bg-surface hover:bg-danger-container hover:text-on-danger-container text-on-surface-variant"
                            aria-label={lang === 'en' ? 'Remove from offline' : 'Quitar de offline'}
                          >
                            <Icon name="delete_outline" className="text-[18px]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <section className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-sm bg-info-container text-on-info-container flex items-center justify-center">
                      <Icon name="forum" className="text-[16px]" />
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      {lang === 'en' ? 'Recent Queries' : 'Consultas Recientes'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewQueryOpen(true)}
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    + {lang === 'en' ? 'Add' : 'Agregar'}
                  </button>
                </div>
                <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface-variant">
                  {pocketQueries.map((q) => (
                    <li key={q.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setReadingNote({
                            title: lang === 'en' ? q.title_en : q.title_es,
                            body: lang === 'en' ? q.detail_en : q.detail_es,
                          })
                        }
                        className="w-full text-left p-2.5 rounded-sm bg-surface-subtle border border-outline-variant border-l-2 border-l-info hover:border-info transition-colors"
                      >
                        {lang === 'en' ? q.title_en : q.title_es}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-sm bg-warning-container text-on-warning-container flex items-center justify-center">
                    <Icon name="fact_check" className="text-[16px]" />
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en' ? 'Saved Assessments' : 'Diagnósticos Guardados'}
                  </h2>
                </div>
                <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface-variant">
                  {pocketDiags.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setReadingNote({
                            title: lang === 'en' ? d.title_en : d.title_es,
                            body: lang === 'en' ? d.detail_en : d.detail_es,
                          })
                        }
                        className={`w-full text-left p-2.5 rounded-sm bg-surface-subtle border border-outline-variant border-l-2 transition-colors ${
                          d.tone === 'warning'
                            ? 'border-l-warning hover:border-warning'
                            : 'border-l-primary hover:border-primary'
                        }`}
                      >
                        {lang === 'en' ? d.title_en : d.title_es}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          {/* Right 1 col: Storage & Sync Panel */}
          <aside className="flex flex-col gap-gutter-lg">
            <section className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? 'Local Storage' : 'Almacenamiento Local'}
                </h2>
                <p className="font-label text-label-sm text-on-surface-variant mt-0.5 truncate">
                  {lang === 'en' ? 'User vault:' : 'Bóveda de usuario:'} {user.email}
                </p>
              </div>
              <div>
                <div className="flex justify-between font-label text-label-md mb-1.5 tabular-nums">
                  <span className="text-on-surface font-semibold">
                    {lang === 'en' ? `Used: ${storageUsedMb} MB` : `Usado: ${storageUsedMb} MB`}
                  </span>
                  <span className="text-on-surface-variant">
                    {lang === 'en' ? `Limit: ${storageLimitMb} MB` : `Límite: ${storageLimitMb} MB`}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-outline-variant overflow-hidden flex">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${guidesPercent}%` }}
                  />
                  <div
                    className="h-full bg-secondary transition-all duration-300"
                    style={{ width: `${archivesPercent}%` }}
                  />
                  <div
                    className="h-full bg-info transition-all duration-300"
                    style={{ width: `${imagesPercent}%` }}
                  />
                  <div
                    className="h-full bg-warning transition-all duration-300"
                    style={{ width: `${queriesPercent}%` }}
                  />
                </div>
                <p className="font-label text-label-sm text-primary mt-1.5 tabular-nums">
                  {lang === 'en'
                    ? `${remainingMb} MB available locally`
                    : `${remainingMb} MB disponibles localmente`}
                </p>
              </div>
              <ul className="flex flex-col gap-1.5 font-label text-label-sm text-on-surface-variant">
                <li className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary inline-block" />
                    <span>{lang === 'en' ? 'Technical guides' : 'Fichas técnicas'}</span>
                  </span>
                  <span className="tabular-nums font-mono text-mono-sm text-on-surface">
                    {storageBreakdown.guidesMb} MB
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-secondary inline-block" />
                    <span>
                      {lang === 'en'
                        ? 'AI summaries & card history'
                        : 'Historial resúmenes y fichas'}
                    </span>
                  </span>
                  <span className="tabular-nums font-mono text-mono-sm text-on-surface">
                    {storageBreakdown.archivesMb} MB
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-info inline-block" />
                    <span>
                      {lang === 'en' ? 'Images and diagrams' : 'Imágenes y diagramas'}
                    </span>
                  </span>
                  <span className="tabular-nums font-mono text-mono-sm text-on-surface">
                    {storageBreakdown.imagesMb} MB
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-warning inline-block" />
                    <span>
                      {lang === 'en'
                        ? 'Queries and assessments'
                        : 'Consultas y diagnósticos'}
                    </span>
                  </span>
                  <span className="tabular-nums font-mono text-mono-sm text-on-surface">
                    {storageBreakdown.queriesMb} MB
                  </span>
                </li>
              </ul>
            </section>

            <section className="bg-surface border border-outline-variant border-l-4 border-l-info rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                {lang === 'en' ? 'Synchronization' : 'Sincronización'}
              </h2>
              <dl className="flex flex-col gap-2 font-body text-body-md">
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">
                    {lang === 'en' ? 'Last sync' : 'Última sincronización'}
                  </dt>
                  <dd className="font-label text-label-md tabular-nums">
                    {lastSyncLabel}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">
                    {lang === 'en' ? 'Pending uploads' : 'Subidas pendientes'}
                  </dt>
                  <dd className="font-label text-label-md text-on-warning-container tabular-nums">
                    {pendingUploads}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-on-surface-variant">
                    {lang === 'en' ? 'Available updates' : 'Actualizaciones disponibles'}
                  </dt>
                  <dd className="font-label text-label-md text-primary tabular-nums">
                    {availableUpdates}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={syncOffline}
                className="w-full min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors"
              >
                {lang === 'en' ? 'Sync now' : 'Sincronizar ahora'}
              </button>
            </section>
          </aside>
        </div>
      </main>

      {/* Offline Guide Reader Modal */}
      {readingGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-gutter-sm">
              <div>
                <span className="font-label text-label-sm text-primary">
                  AgroPocket Offline • {readingGuide.sizeMb} MB
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  {lang === 'en' ? readingGuide.title_en : readingGuide.title_es}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReadingGuide(null)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle shrink-0"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant whitespace-pre-line">
              {lang === 'en' ? readingGuide.content_en : readingGuide.content_es}
            </p>
            {readingGuide.sections?.map((sec, idx) => (
              <div
                key={idx}
                className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant"
              >
                <h3 className="font-label text-label-lg text-on-surface">
                  {lang === 'en' ? sec.heading_en : sec.heading_es}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-1 whitespace-pre-line">
                  {lang === 'en' ? sec.body_en : sec.body_es}
                </p>
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  removePocketGuide(readingGuide.id);
                  setReadingGuide(null);
                }}
                className="min-h-[44px] px-3 py-2 rounded-sm border border-danger/40 text-on-danger-container hover:bg-danger-container font-label text-label-md"
              >
                {lang === 'en' ? 'Delete' : 'Eliminar'}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => exportGuideToPdf(readingGuide, lang)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-sm bg-primary-container text-on-primary-container hover:opacity-90 font-label text-label-md"
                >
                  <Icon name="picture_as_pdf" className="text-[18px]" />
                  <span>{lang === 'en' ? 'Export PDF' : 'Exportar PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadGuideText(readingGuide, lang)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-sm border border-outline-variant text-on-surface hover:bg-surface-subtle font-label text-label-md"
                  title={lang === 'en' ? 'Download plain text (.txt)' : 'Descargar texto plano (.txt)'}
                >
                  <Icon name="download" className="text-[18px]" />
                  <span>.txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingGuide(null)}
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md"
                >
                  {lang === 'en' ? 'Close' : 'Cerrar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offline Note / Diagnostic Reader Modal */}
      {readingNote && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-headline text-headline-md text-on-surface">
                {readingNote.title}
              </h2>
              <button
                type="button"
                onClick={() => setReadingNote(null)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle shrink-0"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant whitespace-pre-line">
              {readingNote.body}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setReadingNote(null)}
                className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md"
              >
                {lang === 'en' ? 'Close' : 'Cerrar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Custom Offline Card Modal */}
      {newGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'New offline field card' : 'Nueva ficha de campo offline'}
              </h2>
              <button
                type="button"
                onClick={() => setNewGuideOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <form onSubmit={handleCreateGuide} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Category' : 'Categoría'}
                </span>
                <select
                  value={gCat}
                  onChange={(e) => setGCat(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant bg-surface text-body-md"
                >
                  <option>Soya</option>
                  <option>Maíz</option>
                  <option>Ganadería</option>
                  <option>Suelos</option>
                  <option>Notas</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Title' : 'Título'}
                </span>
                <input
                  type="text"
                  required
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Summary' : 'Resumen técnico'}
                </span>
                <textarea
                  rows={3}
                  required
                  value={gContent}
                  onChange={(e) => setGContent(e.target.value)}
                  className="px-3 py-2 rounded-md border border-outline-variant text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Steps or doses (optional)' : 'Pasos o dosis (opcional)'}
                </span>
                <textarea
                  rows={2}
                  value={gSteps}
                  onChange={(e) => setGSteps(e.target.value)}
                  className="px-3 py-2 rounded-md border border-outline-variant text-body-md"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewGuideOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-lg"
                >
                  {lang === 'en' ? 'Save offline' : 'Guardar offline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Quick Field Query Modal */}
      {newQueryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-md w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'Save field query' : 'Guardar consulta de campo'}
              </h2>
              <button
                type="button"
                onClick={() => setNewQueryOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <form onSubmit={handleCreateQuery} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Topic' : 'Tema o consulta'}
                </span>
                <input
                  type="text"
                  required
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md"
                />
              </label>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Notes / Answer' : 'Notas o respuesta'}
                  </span>
                  <button
                    type="button"
                    disabled={qAiLoading || !qTitle.trim()}
                    onClick={handleGenerateQueryAnswer}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-info-container text-on-info-container hover:opacity-90 disabled:opacity-50 font-label text-label-sm"
                  >
                    <Icon
                      name={qAiLoading ? 'progress_activity' : 'auto_awesome'}
                      className={`text-[14px] ${qAiLoading ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {qAiLoading
                        ? lang === 'en'
                          ? 'Generating...'
                          : 'Generando...'
                        : lang === 'en'
                        ? 'Answer with AI'
                        : 'Responder con IA'}
                    </span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  required
                  value={qDetail}
                  onChange={(e) => setQDetail(e.target.value)}
                  className="px-3 py-2 rounded-md border border-outline-variant text-body-md"
                />
                {qAiError && (
                  <p className="font-body text-body-md text-on-danger-container bg-danger-container px-2.5 py-1.5 rounded-sm">
                    {qAiError}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewQueryOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-lg"
                >
                  {lang === 'en' ? 'Save' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <OfflineArchiveModal
        archive={readingArchive}
        lang={lang}
        onClose={() => setReadingArchive(null)}
        onDeleteArchive={(archiveId) => removePocketArchive(archiveId)}
      />
    </AppShell>
  );
};
