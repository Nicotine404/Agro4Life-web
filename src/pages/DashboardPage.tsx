import React, { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { OfflineArchiveModal } from '../components/OfflineArchiveModal';
import { NotificationCenter } from '../components/NotificationCenter';
import { useApp } from '../context/AppContext';
import { OfflineAnalysisArchive } from '../types';
import { exportArchiveToPdf } from '../utils/pdfExport';

export const DashboardPage: React.FC = () => {
  const {
    lang,
    navigate,
    user,
    analyses,
    setActiveAnalysisId,
    pocketGuides,
    pocketArchives,
    setSelectedGuideId,
    setSelectedArchiveId,
    removePocketArchive,
    posts,
    setFocusedPostId,
    alerts,
    setFocusedMuniIdx,
    storageUsedMb,
    storageLimitMb,
  } = useApp();

  const [historyFilter, setHistoryFilter] = useState('');
  const [readingArchive, setReadingArchive] = useState<OfflineAnalysisArchive | null>(null);

  const firstName = user.name.split(' ')[0] || 'Carlos';
  const analysisCount = analyses.length;
  const guidesCount = pocketGuides.length;
  const archivesCount = pocketArchives.length;
  const postsCount = posts.length;
  const activeAlertsCount = alerts.length;
  const critCount = alerts.filter((a) => a.severity === 'crit').length;

  const trimmedHistory = historyFilter.trim().toLowerCase();
  const visibleArchives = trimmedHistory
    ? pocketArchives.filter(
        (arch) =>
          arch.analysis.title.toLowerCase().includes(trimmedHistory) ||
          (arch.analysis.fileName || '').toLowerCase().includes(trimmedHistory) ||
          arch.analysis.crop.toLowerCase().includes(trimmedHistory) ||
          arch.analysis.municipality.toLowerCase().includes(trimmedHistory) ||
          arch.analysis.executiveSummary.toLowerCase().includes(trimmedHistory)
      )
    : pocketArchives;

  const latestAnalysis = analyses[0];
  const topPosts = [...posts].sort((a, b) => b.upvotes - a.upvotes).slice(0, 2);
  const latestGuide = pocketGuides[0];

  return (
    <AppShell
      headerVariant="dashboard"
      showConnectivityInTopbar
      showUserMenuInTopbar
      showMobileBottomNav
    >
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Welcome Banner */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              {lang === 'en' ? `Good morning, ${firstName}.` : `Buenos días, ${firstName}.`}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant mt-1 max-w-prose">
              {lang === 'en'
                ? 'Explore technical information, analyze documents, and stay connected with your agricultural community.'
                : 'Consulta información técnica, analiza documentos y mantente conectado con tu comunidad agrícola.'}
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface-variant whitespace-nowrap transition-colors"
            >
              <Icon name="location_on" className="text-[16px] text-primary" />
              <span>
                {user.municipality}, Santa Cruz • {user.areaHa}
              </span>
            </button>
          </div>
        </section>

        {/* Quick Actions */}
        <section aria-labelledby="quick-actions-heading" className="flex flex-col gap-gutter-md">
          <h2 id="quick-actions-heading" className="font-headline text-headline-sm text-on-surface">
            {lang === 'en' ? 'Quick actions' : 'Acciones rápidas'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
            <button
              type="button"
              onClick={() => navigate('diagnosis')}
              className="bg-surface border border-outline-variant hover:border-primary hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md transition-all duration-state-change text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                  <Icon name="medical_services" className="text-[22px]" />
                </span>
                <Icon name="arrow_forward" className="text-on-surface-variant text-[20px]" />
              </div>
              <div>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? 'Quick field diagnosis' : 'Diagnóstico rápido'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Leaf photo + everyday voice note vs. ANAPO & CIPCA.'
                    : 'Foto de hoja + voz cotidiana vs. cartillas ANAPO y CIPCA.'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('analysis')}
              className="bg-surface border border-outline-variant hover:border-info hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md transition-all duration-state-change text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="w-10 h-10 rounded-md bg-info-container text-on-info-container flex items-center justify-center">
                  <Icon name="document_scanner" className="text-[22px]" />
                </span>
                <Icon name="arrow_forward" className="text-on-surface-variant text-[20px]" />
              </div>
              <div>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? 'New AI analysis' : 'Nuevo análisis IA'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Upload books, PDFs, photos, videos, or audio notes.'
                    : 'Analiza libros, PDF, fotos, videos o audios de campo.'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('community')}
              className="bg-surface border border-outline-variant hover:border-warning hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md transition-all duration-state-change text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="w-10 h-10 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center">
                  <Icon name="edit_square" className="text-[22px]" />
                </span>
                <Icon name="arrow_forward" className="text-on-surface-variant text-[20px]" />
              </div>
              <div>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? 'Create a post' : 'Crear publicación'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Share field experience with producers.'
                    : 'Comparte experiencias con otros productores.'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('agropocket')}
              className="bg-surface border border-outline-variant hover:border-secondary hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md transition-all duration-state-change text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                  <Icon name="download_for_offline" className="text-[22px]" />
                </span>
                <Icon name="arrow_forward" className="text-on-surface-variant text-[20px]" />
              </div>
              <div>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? 'Open AgroPocket' : 'Abrir AgroPocket'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Access technical sheets without signal.'
                    : 'Accede a fichas técnicas sin señal en campo.'}
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Agricultural Overview Metrics */}
        <section aria-labelledby="overview-heading" className="flex flex-col gap-gutter-md">
          <h2 id="overview-heading" className="font-headline text-headline-sm text-on-surface">
            {lang === 'en' ? 'Agricultural overview' : 'Resumen agrícola'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
            <button
              type="button"
              onClick={() => navigate('analysis')}
              className="bg-surface border border-outline-variant border-l-4 border-l-info hover:border-info hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-sm text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  {lang === 'en' ? 'AI Analyses' : 'Análisis IA'}
                </span>
                <span className="w-8 h-8 rounded-sm bg-info-container text-on-info-container flex items-center justify-center">
                  <Icon name="analytics" className="text-[18px]" />
                </span>
              </div>
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {analysisCount}
              </p>
              <span className="font-label text-label-sm text-on-info-container truncate">
                {latestAnalysis?.title}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('agropocket')}
              className="bg-surface border border-outline-variant border-l-4 border-l-secondary hover:border-secondary hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-sm text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  {lang === 'en' ? 'Saved technical guides' : 'Fichas técnicas guardadas'}
                </span>
                <span className="w-8 h-8 rounded-sm bg-primary-container text-on-primary-container flex items-center justify-center">
                  <Icon name="offline_pin" className="text-[18px]" />
                </span>
              </div>
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {guidesCount}
              </p>
              <span className="font-label text-label-sm text-primary tabular-nums">
                {lang === 'en'
                  ? `Ready in AgroPocket (${storageUsedMb} MB)`
                  : `Listas en AgroPocket (${storageUsedMb} MB)`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('community')}
              className="bg-surface border border-outline-variant border-l-4 border-l-warning hover:border-warning hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-sm text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  {lang === 'en' ? 'Community posts' : 'Publicaciones comunitarias'}
                </span>
                <span className="w-8 h-8 rounded-sm bg-warning-container text-on-warning-container flex items-center justify-center">
                  <Icon name="groups" className="text-[18px]" />
                </span>
              </div>
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {postsCount}
              </p>
              <span className="font-label text-label-sm text-on-warning-container">
                {lang === 'en'
                  ? `${posts.reduce((s, p) => s + p.replies.length, 0)} replies in forum`
                  : `${posts.reduce((s, p) => s + p.replies.length, 0)} respuestas en el foro`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('alerts')}
              className="bg-surface border border-outline-variant border-l-4 border-l-danger hover:border-danger hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-sm text-left"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-label text-label-md text-on-surface-variant">
                  {lang === 'en' ? 'Active alerts' : 'Alertas activas'}
                </span>
                <span className="w-8 h-8 rounded-sm bg-danger-container text-on-danger-container flex items-center justify-center">
                  <Icon name="warning" className="text-[18px]" />
                </span>
              </div>
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {activeAlertsCount}
              </p>
              <span className="font-label text-label-sm text-on-danger-container tabular-nums">
                {lang === 'en'
                  ? `${critCount} critical reported`
                  : `${critCount} crítica reportada`}
              </span>
            </button>
          </div>
        </section>

        {/* Historial de Resúmenes y Fichas Técnicas (AgroPocket Offline) */}
        <section
          aria-labelledby="dashboard-history-heading"
          className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-8 h-8 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                  <Icon name="history" className="text-[18px]" />
                </span>
                <h2
                  id="dashboard-history-heading"
                  className="font-headline text-headline-md text-on-surface"
                >
                  {lang === 'en' ? 'History' : 'Historial'}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                  <Icon name="offline_pin" className="text-[14px]" />
                  <span>
                    {lang === 'en'
                      ? `AgroPocket Offline • ${storageUsedMb} / ${storageLimitMb} MB`
                      : `AgroPocket Offline • ${storageUsedMb} / ${storageLimitMb} MB`}
                  </span>
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {lang === 'en'
                  ? `Previously generated summaries and technical cards from your uploaded documents, stored locally for ${user.email} (up to 200 MB).`
                  : `Resúmenes y fichas técnicas generadas previamente a partir de tus documentos subidos, guardadas localmente para ${user.email} (límite 200 MB).`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('agropocket')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm border border-primary text-primary hover:bg-primary-container/50 font-label text-label-md whitespace-nowrap"
              >
                <Icon name="download_for_offline" className="text-[18px]" />
                <span>
                  {lang === 'en'
                    ? `Open AgroPocket (${archivesCount})`
                    : `Abrir AgroPocket (${archivesCount})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate('analysis')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md whitespace-nowrap"
              >
                <Icon name="add" className="text-[18px]" />
                <span>{lang === 'en' ? 'New summary' : 'Nuevo resumen'}</span>
              </button>
            </div>
          </div>

          {/* Search inside History */}
          <div className="relative">
            <Icon
              name="search"
              className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Search history by document, crop, municipality, or summary...'
                  : 'Buscar en el historial por documento, cultivo, municipio o resumen...'
              }
              className="w-full min-h-[42px] pl-9 pr-3 py-1.5 rounded-md bg-surface-subtle border border-outline-variant text-body-md focus:bg-surface focus:border-primary focus:outline-none"
            />
          </div>

          {visibleArchives.length === 0 ? (
            <div className="py-6 text-center rounded-md bg-surface-subtle border border-outline-variant px-4">
              <p className="font-body text-body-md text-on-surface-variant">
                {pocketArchives.length === 0
                  ? lang === 'en'
                    ? 'No offline summaries stored yet. Upload a document in AI Analysis to archive its summary and technical cards locally.'
                    : 'No tienes resúmenes guardados offline todavía. Sube un documento en Análisis IA para archivarlo en AgroPocket.'
                  : lang === 'en'
                  ? 'No archived documents match your search.'
                  : 'Ningún documento del historial coincide con tu búsqueda.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
              {visibleArchives.map((arch) => {
                const anl = arch.analysis;
                const cardsLen = (anl.cards || []).length;
                return (
                  <article
                    key={arch.id}
                    className="p-gutter-lg rounded-md bg-surface-subtle/60 border border-outline-variant hover:border-primary/60 transition-colors flex flex-col justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-info-container text-on-info-container font-label text-label-sm">
                          <Icon name="description" className="text-[14px]" />
                          <span className="truncate max-w-[200px]">{anl.fileName}</span>
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {arch.sizeMb} MB • {arch.savedAt}
                        </span>
                      </div>

                      <h3 className="font-headline text-headline-sm text-on-surface mt-0.5">
                        {anl.title}
                      </h3>

                      <p className="font-label text-label-sm text-primary">
                        {anl.crop} • {anl.municipality} • {cardsLen}{' '}
                        {lang === 'en' ? 'technical cards' : 'fichas técnicas'}
                      </p>

                      <p className="font-body text-body-md text-on-surface-variant line-clamp-2">
                        {anl.executiveSummary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                        <Icon name="offline_pin" className="text-[14px]" />
                        <span>
                          {arch.syncStatus === 'ready'
                            ? lang === 'en'
                              ? 'Available offline'
                              : 'Disponible offline'
                            : lang === 'en'
                            ? 'Saved offline (pending sync)'
                            : 'Guardado offline (pendiente)'}
                        </span>
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReadingArchive(arch)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm"
                        >
                          <Icon name="menu_book" className="text-[16px]" />
                          <span>
                            {lang === 'en' ? 'Read offline' : 'Leer resumen y fichas'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => exportArchiveToPdf(arch, lang)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-sm text-on-surface"
                          title={
                            lang === 'en'
                              ? 'Export technical cards & summary as PDF'
                              : 'Exportar fichas técnicas y resumen en PDF'
                          }
                        >
                          <Icon name="picture_as_pdf" className="text-[16px] text-primary" />
                          <span>{lang === 'en' ? 'Export PDF' : 'Exportar PDF'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedArchiveId(arch.id);
                            navigate('agropocket');
                          }}
                          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-sm text-on-surface"
                          title={lang === 'en' ? 'View in AgroPocket' : 'Ver en AgroPocket'}
                        >
                          <Icon name="download_for_offline" className="text-[16px] text-primary" />
                          <span>AgroPocket</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Real-Time Notification & System Alerts Center */}
        <NotificationCenter />

        {/* Main Grid: Activity + Highlights + Alerts */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-xl items-start">
          {/* Recent Activity (2 cols on xl) */}
          <section className="xl:col-span-2 flex flex-col gap-gutter-lg">
            <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? 'Recent activity' : 'Actividad reciente'}
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('analysis')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  {lang === 'en' ? 'View all' : 'Ver todo'}
                </button>
              </div>
              <div className="divide-y divide-outline-variant">
                {analyses.slice(0, 2).map((anl) => (
                  <button
                    key={anl.id}
                    type="button"
                    onClick={() => {
                      setActiveAnalysisId(anl.id);
                      navigate('analysis');
                    }}
                    className="w-full text-left py-gutter-md first:pt-0 flex items-start justify-between gap-gutter-md hover:bg-surface-subtle/50 rounded-sm px-1 transition-colors"
                  >
                    <div className="flex items-start gap-gutter-md">
                      <span className="w-9 h-9 rounded-md bg-info-container text-on-info-container flex items-center justify-center shrink-0 mt-0.5">
                        <Icon name="description" className="text-[18px]" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-label text-label-lg text-on-surface">
                            {anl.title}
                          </p>
                          <span className="px-2 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                            {lang === 'en' ? 'AI' : 'IA'}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                          {anl.municipality} • {anl.findings.length}{' '}
                          {lang === 'en' ? 'findings' : 'hallazgos'} •{' '}
                          {(anl.cards || []).length}{' '}
                          {lang === 'en' ? 'adapted cards' : 'fichas adaptadas'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant shrink-0 tabular-nums">
                      {anl.id}
                    </span>
                  </button>
                ))}

                {latestGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGuideId(latestGuide.id);
                      navigate('agropocket');
                    }}
                    className="w-full text-left py-gutter-md flex items-start justify-between gap-gutter-md hover:bg-surface-subtle/50 rounded-sm px-1 transition-colors"
                  >
                    <div className="flex items-start gap-gutter-md">
                      <span className="w-9 h-9 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 mt-0.5">
                        <Icon name="menu_book" className="text-[18px]" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-label text-label-lg text-on-surface">
                            {lang === 'en' ? latestGuide.title_en : latestGuide.title_es}
                          </p>
                          <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                            AgroPocket
                          </span>
                        </div>
                        <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                          {lang === 'en' ? latestGuide.updated_en : latestGuide.updated_es} •{' '}
                          {latestGuide.sizeMb} MB
                        </p>
                      </div>
                    </div>
                    <span className="font-label text-label-sm text-on-surface-variant shrink-0">
                      {lang === 'en' ? 'Offline' : 'Offline'}
                    </span>
                  </button>
                )}

                {posts[0] && (
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedPostId(posts[0].id);
                      navigate('community');
                    }}
                    className="w-full text-left py-gutter-md last:pb-0 flex items-start justify-between gap-gutter-md hover:bg-surface-subtle/50 rounded-sm px-1 transition-colors"
                  >
                    <div className="flex items-start gap-gutter-md">
                      <span className="w-9 h-9 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center shrink-0 mt-0.5">
                        <Icon name="forum" className="text-[18px]" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-label text-label-lg text-on-surface">
                            {lang === 'en' ? posts[0].title_en : posts[0].title_es}
                          </p>
                          <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                            {lang === 'en' ? 'Forum' : 'Foro'}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                          {posts[0].author} ({posts[0].municipality}) • {posts[0].replies.length}{' '}
                          {lang === 'en' ? 'replies' : 'respuestas'}
                        </p>
                      </div>
                    </div>
                    <span className="font-label text-label-sm text-on-surface-variant shrink-0 tabular-nums">
                      {lang === 'en' ? posts[0].date_en : posts[0].date_es}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Community Highlights */}
            <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? 'Community highlights' : 'Destacados de la comunidad'}
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('community')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  {lang === 'en' ? 'Go to forum' : 'Ir al foro'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                {topPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      setFocusedPostId(post.id);
                      navigate('community');
                    }}
                    className="p-gutter-lg rounded-md bg-surface-subtle/50 border border-outline-variant hover:border-primary transition-colors flex flex-col justify-between gap-gutter-sm text-left"
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm uppercase">
                        {post.category}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant">
                        {post.municipality}
                      </span>
                    </div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {lang === 'en' ? post.title_en : post.title_es}
                    </h3>
                    <div className="flex items-center justify-between w-full font-label text-label-sm text-on-surface-variant pt-1">
                      <span>{post.author}</span>
                      <span className="tabular-nums">
                        {post.upvotes} {lang === 'en' ? 'votes' : 'votos'} •{' '}
                        {post.replies.length} {lang === 'en' ? 'replies' : 'respuestas'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Regional Alerts Column */}
          <aside className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'Regional alerts' : 'Alertas regionales'}
              </h2>
              <button
                type="button"
                onClick={() => navigate('alerts')}
                className="font-label text-label-md text-primary hover:underline"
              >
                {lang === 'en' ? 'View map' : 'Ver mapa'}
              </button>
            </div>
            <div className="flex flex-col gap-gutter-md">
              {alerts.slice(0, 3).map((alert) => {
                const isCrit = alert.severity === 'crit';
                const isCaut = alert.severity === 'caut';
                const cardStyle = isCrit
                  ? 'bg-danger-container/25 border-danger/35 hover:border-danger/60'
                  : isCaut
                  ? 'bg-warning-container/30 border-warning/35 hover:border-warning/60'
                  : 'bg-info-container/25 border-info/35 hover:border-info/60';
                const pillStyle = isCrit
                  ? 'bg-danger-container text-on-danger-container'
                  : isCaut
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-info-container text-on-info-container';
                const iconName = isCrit ? 'warning' : isCaut ? 'pest_control' : 'rainy';
                const sevLabel = isCrit
                  ? lang === 'en'
                    ? 'Critical'
                    : 'Crítica'
                  : isCaut
                  ? lang === 'en'
                    ? 'Caution'
                    : 'Precaución'
                  : lang === 'en'
                  ? 'Informational'
                  : 'Informativa';
                const verStatus = alert.verificationStatus || 'preliminary';
                const verBadgeTone =
                  verStatus === 'verified_field'
                    ? 'bg-primary-container text-on-primary-container'
                    : verStatus === 'community_corroborated'
                    ? 'bg-info-container text-on-info-container'
                    : 'bg-warning-container text-on-warning-container';
                const verBadgeLabel =
                  verStatus === 'verified_field'
                    ? lang === 'en'
                      ? 'Field verified'
                      : 'Verificado en campo'
                    : verStatus === 'community_corroborated'
                    ? lang === 'en'
                      ? 'Corroborated'
                      : 'Corroborado'
                    : lang === 'en'
                    ? 'Preliminary'
                    : 'Preliminar';

                const cropText =
                  lang === 'en' ? alert.affectedCrop_en : alert.affectedCrop_es;
                const sourceText = lang === 'en' ? alert.source_en : alert.source_es;
                const verificationText =
                  lang === 'en'
                    ? alert.verificationMethod_en
                    : alert.verificationMethod_es;

                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => {
                      if (alert.muniIdx !== undefined) setFocusedMuniIdx(alert.muniIdx);
                      navigate('alerts');
                    }}
                    className={`p-gutter-lg rounded-md border transition-colors flex flex-col gap-gutter-xs text-left ${cardStyle}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm ${pillStyle}`}
                        >
                          <Icon name={iconName} className="text-[14px]" />
                          <span>{sevLabel}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-label text-[11px] ${verBadgeTone}`}
                        >
                          {verBadgeLabel}
                        </span>
                      </div>
                      <span className="font-label text-label-sm text-on-surface-variant">
                        {alert.municipality}
                      </span>
                    </div>

                    <h3 className="font-headline text-label-lg text-on-surface mt-0.5">
                      {lang === 'en' ? alert.title_en : alert.title_es}
                    </h3>

                    {cropText && (
                      <p className="font-label text-label-sm text-primary">
                        {cropText} • {lang === 'en' ? alert.date_en : alert.date_es}
                      </p>
                    )}

                    <p className="font-body text-body-md text-on-surface-variant">
                      {lang === 'en' ? alert.desc_en : alert.desc_es}
                    </p>

                    {(alert.author || sourceText || verificationText) && (
                      <div className="mt-1 pt-2 border-t border-outline-variant/70 flex flex-col gap-1 font-label text-label-sm text-on-surface-variant w-full">
                        {alert.author && (
                          <div className="flex items-center gap-1.5 text-on-surface">
                            <Icon name="person" className="text-[14px] text-primary shrink-0" />
                            <span>
                              <strong>{lang === 'en' ? 'Author:' : 'Autor:'}</strong>{' '}
                              {alert.author}
                            </span>
                          </div>
                        )}
                        {sourceText && (
                          <div className="flex items-start gap-1.5">
                            <Icon name="source" className="text-[14px] text-info shrink-0 mt-0.5" />
                            <span>
                              <strong className="text-on-surface">
                                {lang === 'en' ? 'Source:' : 'Fuente:'}
                              </strong>{' '}
                              {sourceText}
                            </span>
                          </div>
                        )}
                        {verificationText && (
                          <div className="flex items-start gap-1.5">
                            <Icon
                              name="verified"
                              className="text-[14px] text-secondary shrink-0 mt-0.5"
                            />
                            <span>
                              <strong className="text-on-surface">
                                {lang === 'en' ? 'Verification:' : 'Verificación:'}
                              </strong>{' '}
                              {verificationText}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="font-label text-label-sm text-on-surface-variant">
              {lang === 'en'
                ? 'Alerts display author, evidence source, and verification status. Preliminary reports require agronomic confirmation.'
                : 'Las alertas muestran autor, fuente de evidencia y estado de verificación. Los reportes preliminares requieren confirmación agronómica.'}
            </p>
          </aside>
        </div>
      </main>

      <OfflineArchiveModal
        archive={readingArchive}
        lang={lang}
        onClose={() => setReadingArchive(null)}
        onOpenInAgroPocket={(archiveId) => {
          setSelectedArchiveId(archiveId);
          navigate('agropocket');
        }}
        onDeleteArchive={(archiveId) => removePocketArchive(archiveId)}
      />
    </AppShell>
  );
};
