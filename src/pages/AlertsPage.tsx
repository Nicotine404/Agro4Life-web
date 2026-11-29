import React, { useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { AlertsMonthlyAnalytics } from '../components/AlertsMonthlyAnalytics';
import { Icon } from '../components/Icon';
import { useApp } from '../context/AppContext';
import {
  MuniStatus,
  SCZ_DOTS,
  SCZ_LABELS,
  SCZ_PATHS,
} from '../data/santaCruzMap';

const STATUS_DOT_CLASS: Record<MuniStatus, string> = {
  crit: 'bg-danger',
  caut: 'bg-warning',
  info: 'bg-info',
  ok: 'bg-secondary',
};

const DOT_FILL: Record<MuniStatus, string> = {
  crit: '#C75B50',
  caut: '#D9A441',
  info: '#5D8FA8',
  ok: '#39865A',
};

export const AlertsPage: React.FC = () => {
  const {
    lang,
    user,
    alerts,
    addAlert,
    confirmAlert,
    munis,
    focusedMuniIdx,
    setFocusedMuniIdx,
  } = useApp();

  const [selectedIdx, setSelectedIdx] = useState<number>(10); // Cuatro Cañadas initially
  const [zoomedIdx, setZoomedIdx] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | MuniStatus>('all');
  const [viewBox, setViewBox] = useState<[number, number, number, number]>([0, 0, 760, 660]);
  const currentVBRef = useRef<[number, number, number, number]>([0, 0, 760, 660]);
  const vbAnimRef = useRef<number | null>(null);
  const pathRefs = useRef<Record<number, SVGPathElement | null>>({});

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [repCategory, setRepCategory] = useState<'plagas' | 'enfermedad' | 'ganaderia' | 'clima'>('plagas');
  const [repMuni, setRepMuni] = useState('Montero');
  const [repCrop, setRepCrop] = useState('Soya');
  const [repAuthor, setRepAuthor] = useState(user.name || '');
  const [repSource, setRepSource] = useState('');
  const [repVerification, setRepVerification] = useState('');
  const [repFieldVerified, setRepFieldVerified] = useState(false);
  const [repDesc, setRepDesc] = useState('');
  const [repSubmitted, setRepSubmitted] = useState(false);

  useEffect(() => {
    return () => {
      if (vbAnimRef.current) cancelAnimationFrame(vbAnimRef.current);
    };
  }, []);

  const animateViewBox = (target: [number, number, number, number]) => {
    if (vbAnimRef.current) cancelAnimationFrame(vbAnimRef.current);
    const start = [...currentVBRef.current] as [number, number, number, number];
    const t0 = performance.now();
    const dur = 320;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const cur: [number, number, number, number] = [
        start[0] + (target[0] - start[0]) * ease,
        start[1] + (target[1] - start[1]) * ease,
        start[2] + (target[2] - start[2]) * ease,
        start[3] + (target[3] - start[3]) * ease,
      ];
      currentVBRef.current = cur;
      setViewBox(cur);
      if (p < 1) {
        vbAnimRef.current = requestAnimationFrame(step);
      }
    };
    vbAnimRef.current = requestAnimationFrame(step);
  };

  const resetZoom = () => {
    setZoomedIdx(null);
    animateViewBox([0, 0, 760, 660]);
  };

  const zoomMuni = (idx: number, forceZoom = false) => {
    if (!forceZoom && zoomedIdx === idx) {
      resetZoom();
      return;
    }
    const pathEl = pathRefs.current[idx];
    setSelectedIdx(idx);
    setZoomedIdx(idx);
    if (!pathEl) return;
    const b = pathEl.getBBox();
    const aspect = 760 / 660;
    const pad = Math.max(b.width, b.height) * 0.45 + 18;
    let w = Math.max(b.width + pad * 2, 145);
    let h = Math.max(b.height + pad * 2, 145 / aspect);
    if (w / h > aspect) h = w / aspect;
    else w = h * aspect;
    let x = b.x + b.width / 2 - w / 2;
    let y = b.y + b.height / 2 - h / 2;
    x = Math.max(0, Math.min(760 - w, x));
    y = Math.max(0, Math.min(660 - h, y));
    animateViewBox([x, y, w, h]);
  };

  useEffect(() => {
    if (focusedMuniIdx !== null) {
      const t = window.setTimeout(() => {
        zoomMuni(focusedMuniIdx, true);
        setFocusedMuniIdx(null);
      }, 60);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedMuniIdx]);

  const activeMuni = munis[selectedIdx] ?? munis[10];
  const zoomedDot = zoomedIdx !== null ? SCZ_DOTS.find((d) => d.idx === zoomedIdx) : null;
  const zoomedMainCircle = zoomedDot
    ? zoomedDot.circles[zoomedDot.circles.length - 1]
    : null;

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repDesc.trim()) return;
    addAlert({
      category: repCategory,
      municipality: repMuni,
      description: repDesc.trim(),
      author: repAuthor.trim() || user.name,
      source: repSource.trim() || undefined,
      verificationMethod: repVerification.trim() || undefined,
      affectedCrop: repCrop.trim() || undefined,
      isFieldVerified: repFieldVerified,
    });
    setRepSubmitted(true);
    setRepDesc('');
    setRepSource('');
    setRepVerification('');
    setRepFieldVerified(false);
  };

  const normalMunis = munis
    .map((m, idx) => ({ m, idx }))
    .filter(({ m }) => m.status === 'ok');
  const filteredAlerts =
    statusFilter === 'all'
      ? alerts
      : statusFilter === 'ok'
      ? []
      : alerts.filter((a) => a.severity === statusFilter);

  return (
    <AppShell
      pageTitle_es="Alertas Agrícolas Regionales"
      pageTitle_en="Regional Agricultural Alerts"
      showMobileBottomNav
      headerAction={
        <button
          type="button"
          onClick={() => {
            setRepSubmitted(false);
            setRepAuthor(user.name || '');
            setRepCrop(user.cropsList[0] || 'Soya');
            setReportModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md whitespace-nowrap shrink-0"
        >
          <Icon name="add_alert" className="text-[18px]" />
          <span>{lang === 'en' ? 'Report alert' : 'Reportar alerta'}</span>
        </button>
      }
    >
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Preliminary Disclaimer */}
        <div className="p-gutter-md rounded-md bg-warning-container/60 border border-warning/40 flex items-center gap-2.5">
          <Icon name="info" className="text-[18px] text-on-warning-container shrink-0" />
          <p className="font-label text-label-sm text-on-warning-container">
            {lang === 'en'
              ? 'Community reports are preliminary and do not, by themselves, constitute a confirmed diagnosis.'
              : 'Los reportes comunitarios son preliminares y no constituyen por sí solos un diagnóstico confirmado.'}
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-xl items-start">
          {/* Geographic Map of Santa Cruz (7 cols) */}
          <section className="xl:col-span-7 bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en'
                    ? 'Political report map — Santa Cruz, Bolivia'
                    : 'Mapa político de reportes — Santa Cruz, Bolivia'}
                </h2>
                <p className="font-label text-label-sm text-on-surface-variant">
                  {lang === 'en'
                    ? '56 municipalities • Capitals & key agricultural hubs'
                    : '56 municipios • Capitales y centros agrícolas de referencia'}
                </p>
              </div>
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={lang === 'en' ? 'Filter by alert level' : 'Filtrar por nivel de alerta'}
              >
                {[
                  { id: 'all' as const, es: 'Todos (56)', en: 'All (56)' },
                  { id: 'crit' as const, es: 'Crítica', en: 'Critical' },
                  { id: 'caut' as const, es: 'Precaución', en: 'Caution' },
                  { id: 'info' as const, es: 'Informativa', en: 'Informational' },
                  { id: 'ok' as const, es: 'Normal', en: 'Normal' },
                ].map((f) => {
                  const active = statusFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full font-label text-label-sm transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-subtle border border-outline-variant text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {lang === 'en' ? f.en : f.es}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accurate Political SVG Map of Santa Cruz (56 Municipalities) */}
            <div className="relative w-full rounded-md bg-surface-subtle border border-outline-variant overflow-hidden">
              {zoomedIdx !== null && (
                <button
                  type="button"
                  onClick={resetZoom}
                  className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm bg-surface border border-outline-variant shadow-sm font-label text-label-sm text-on-surface hover:bg-primary-container hover:text-on-primary-container transition-colors"
                >
                  <Icon name="zoom_out_map" className="text-[16px]" />
                  <span>{lang === 'en' ? 'View all' : 'Ver todo'}</span>
                </button>
              )}

              <svg
                viewBox={viewBox.map((v) => v.toFixed(1)).join(' ')}
                className="w-full h-auto block"
                role="img"
                aria-label={
                  lang === 'en'
                    ? 'Political map of the 56 municipalities of Santa Cruz, Bolivia'
                    : 'Mapa político de los 56 municipios de Santa Cruz, Bolivia'
                }
              >
                <g id="scz-boundaries">
                  {SCZ_PATHS.map((p) => {
                    const liveStatus = munis[p.idx]?.status ?? p.status;
                    const matchFilter =
                      statusFilter === 'all' || liveStatus === statusFilter;
                    const focused = zoomedIdx !== null ? p.idx === zoomedIdx : matchFilter;
                    const isZoomed = p.idx === zoomedIdx;
                    const isHovered = p.idx === selectedIdx && zoomedIdx === null;

                    return (
                      <path
                        key={p.idx}
                        ref={(el) => {
                          pathRefs.current[p.idx] = el;
                        }}
                        d={p.d}
                        fill={
                          isZoomed ? '#B9DAC4' : isHovered ? '#CFE3D5' : '#EAF3EC'
                        }
                        stroke={
                          isZoomed ? '#174C35' : isHovered ? '#39865A' : '#8FAE96'
                        }
                        strokeWidth={isZoomed ? 1.4 : isHovered ? 1.1 : 0.9}
                        strokeLinejoin="round"
                        style={{ opacity: focused ? 1 : 0.28 }}
                        className="cursor-pointer transition-colors duration-150 hover:opacity-80"
                        onMouseEnter={() => setSelectedIdx(p.idx)}
                        onClick={() => zoomMuni(p.idx)}
                      >
                        <title>{p.title}</title>
                      </path>
                    );
                  })}
                </g>

                <g id="scz-markers">
                  {SCZ_DOTS.map((dot) => {
                    const liveStatus = munis[dot.idx]?.status ?? dot.status;
                    const matchFilter =
                      statusFilter === 'all' || liveStatus === statusFilter;
                    const focused = zoomedIdx !== null ? dot.idx === zoomedIdx : matchFilter;
                    const mainC = dot.circles[dot.circles.length - 1];
                    const fillColor = DOT_FILL[liveStatus];

                    return (
                      <g
                        key={dot.idx}
                        style={{ opacity: focused ? 1 : 0.12 }}
                        className="cursor-pointer"
                        onMouseEnter={() => setSelectedIdx(dot.idx)}
                        onClick={() => zoomMuni(dot.idx)}
                      >
                        {liveStatus === 'crit' && mainC && (
                          <circle
                            cx={mainC.cx}
                            cy={mainC.cy}
                            r={10}
                            fill="#C75B50"
                            fillOpacity={0.22}
                            className="pointer-events-none"
                          />
                        )}
                        {mainC && (
                          <circle
                            cx={mainC.cx}
                            cy={mainC.cy}
                            r={
                              liveStatus === 'crit'
                                ? 6
                                : liveStatus === 'caut'
                                ? 5.2
                                : 4.4
                            }
                            fill={fillColor}
                            stroke="#FFFFFF"
                            strokeWidth={1.5}
                          />
                        )}
                        <title>{dot.title}</title>
                      </g>
                    );
                  })}
                </g>

                <g id="scz-labels">
                  {zoomedIdx !== null && zoomedMainCircle && munis[zoomedIdx] && (
                    <text
                      x={zoomedMainCircle.cx}
                      y={zoomedMainCircle.cy - 9}
                      textAnchor="middle"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontSize={10}
                      fontWeight={700}
                      fill="#174C35"
                      className="pointer-events-none select-none"
                    >
                      {munis[zoomedIdx].city}
                    </text>
                  )}
                  {SCZ_LABELS.map((lbl) => {
                    const m = munis.find((item) => item.city === lbl.text);
                    const opacity =
                      zoomedIdx !== null
                        ? 0.1
                        : statusFilter === 'all'
                        ? 1
                        : m && m.status === statusFilter
                        ? 1
                        : 0.12;
                    return (
                      <text
                        key={lbl.text}
                        x={lbl.x}
                        y={lbl.y}
                        textAnchor={lbl.textAnchor}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fontSize={9.5}
                        fontWeight={lbl.fontWeight}
                        fill="#1F2923"
                        style={{ opacity }}
                        className="pointer-events-none select-none"
                      >
                        {lbl.text}
                      </text>
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Legend & Selected Municipality Detail */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-1">
              <div className="flex flex-wrap items-center gap-3 font-label text-label-sm text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-danger inline-block" />
                  <span>{lang === 'en' ? 'Critical' : 'Crítica'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-warning inline-block" />
                  <span>{lang === 'en' ? 'Caution' : 'Precaución'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-info inline-block" />
                  <span>{lang === 'en' ? 'Informational' : 'Informativa'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block" />
                  <span>{lang === 'en' ? 'Normal' : 'Normal'}</span>
                </span>
              </div>

              {activeMuni && (
                <div className="px-3.5 py-2.5 rounded-md bg-surface border border-outline-variant flex items-center gap-2.5 text-label-sm shadow-sm">
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 ${
                      STATUS_DOT_CLASS[activeMuni.status]
                    }`}
                  />
                  <div className="min-w-0">
                    <span className="font-label text-label-md text-on-surface">
                      {activeMuni.city === activeMuni.name
                        ? activeMuni.city
                        : `${activeMuni.city} (${activeMuni.name})`}
                    </span>
                    <span className="text-on-surface-variant"> • </span>
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {activeMuni.agro}
                    </span>
                    <span className="text-on-surface-variant"> — </span>
                    <span className="font-label text-label-sm text-on-surface">
                      {lang === 'en' ? activeMuni.note_en : activeMuni.note_es}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Synchronized Alert List (5 cols) */}
          <section className="xl:col-span-5 flex flex-col gap-gutter-md">
            {statusFilter === 'ok' ? (
              <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en'
                    ? `Normal status municipalities (${normalMunis.length})`
                    : `Municipios en estado normal (${normalMunis.length})`}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {lang === 'en'
                    ? 'Click any municipality to inspect it on the map.'
                    : 'Haz clic en cualquier municipio para enfocarlo en el mapa.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
                  {normalMunis.map(({ m, idx }) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => zoomMuni(idx, true)}
                      className="text-left p-2.5 rounded-sm bg-surface-subtle border border-outline-variant hover:border-secondary transition-colors flex items-center gap-2"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-secondary shrink-0" />
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-on-surface truncate">
                          {m.city}
                        </p>
                        <p className="font-label text-label-sm text-on-surface-variant truncate">
                          {m.agro}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : filteredAlerts.length === 0 ? (
              <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl text-center">
                <p className="font-body text-body-md text-on-surface-variant">
                  {lang === 'en'
                    ? 'No active community alerts for this severity filter.'
                    : 'No hay alertas comunitarias activas para este filtro.'}
                </p>
              </div>
            ) : (
              filteredAlerts.map((alert) => {
                const isCrit = alert.severity === 'crit';
                const isCaut = alert.severity === 'caut';
                const badgeClass = isCrit
                  ? 'bg-danger-container text-on-danger-container'
                  : isCaut
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-info-container text-on-info-container';
                const cardRing = isCrit
                  ? 'border-danger/35 hover:border-danger/60'
                  : isCaut
                  ? 'border-warning/40 hover:border-warning/70'
                  : 'border-info/35 hover:border-info/60';
                const iconName = isCrit ? 'warning' : isCaut ? 'pest_control' : 'rainy';
                const sevText = isCrit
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
                const verTone =
                  verStatus === 'verified_field'
                    ? 'bg-primary-container text-on-primary-container'
                    : verStatus === 'community_corroborated'
                    ? 'bg-info-container text-on-info-container'
                    : 'bg-warning-container text-on-warning-container';
                const verLabel =
                  verStatus === 'verified_field'
                    ? lang === 'en'
                      ? 'Field verified'
                      : 'Verificado en campo'
                    : verStatus === 'community_corroborated'
                    ? lang === 'en'
                      ? 'Community corroborated'
                      : 'Corroborado por comunidad'
                    : lang === 'en'
                    ? 'Preliminary'
                    : 'Preliminar';

                const cropText =
                  lang === 'en' ? alert.affectedCrop_en : alert.affectedCrop_es;
                const authorRole =
                  lang === 'en' ? alert.authorRole_en : alert.authorRole_es;
                const sourceText = lang === 'en' ? alert.source_en : alert.source_es;
                const verificationText =
                  lang === 'en'
                    ? alert.verificationMethod_en
                    : alert.verificationMethod_es;

                return (
                  <article
                    key={alert.id}
                    onClick={() => {
                      if (alert.muniIdx !== undefined) zoomMuni(alert.muniIdx);
                    }}
                    className={`bg-surface border ${cardRing} rounded-lg p-gutter-xl flex flex-col gap-gutter-sm cursor-pointer hover:shadow-sm transition-all`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm ${badgeClass}`}
                        >
                          <Icon name={iconName} className="text-[14px]" />
                          <span>{sevText}</span>
                        </span>
                        {cropText && (
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle border border-outline-variant font-label text-label-sm text-on-surface">
                            {cropText}
                          </span>
                        )}
                      </div>
                      <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                        {alert.municipality} •{' '}
                        {lang === 'en' ? alert.date_en : alert.date_es}
                      </span>
                    </div>

                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {lang === 'en' ? alert.title_en : alert.title_es}
                    </h3>

                    <p className="font-body text-body-md text-on-surface-variant">
                      {lang === 'en' ? alert.desc_en : alert.desc_es}
                    </p>

                    {/* Detailed Author, Source & Verification Provenance */}
                    <div className="p-3 rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1.5 font-label text-label-sm text-on-surface-variant">
                      <div className="flex flex-wrap items-center gap-1.5 text-on-surface">
                        <Icon name="person" className="text-[15px] text-primary shrink-0" />
                        <span>
                          <strong>{lang === 'en' ? 'Author:' : 'Autor:'}</strong>{' '}
                          {alert.author || (lang === 'en' ? 'Community grower' : 'Productor local')}
                        </span>
                        {authorRole && (
                          <span className="text-on-surface-variant">({authorRole})</span>
                        )}
                      </div>
                      <div className="flex items-start gap-1.5">
                        <Icon name="source" className="text-[15px] text-info shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-on-surface">
                            {lang === 'en' ? 'Source / Evidence:' : 'Fuente / Evidencia:'}
                          </strong>{' '}
                          {sourceText ||
                            (lang === 'en'
                              ? 'Direct field observation'
                              : 'Observación directa en campo')}
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <Icon
                          name="verified"
                          className="text-[15px] text-secondary shrink-0 mt-0.5"
                        />
                        <span>
                          <strong className="text-on-surface">
                            {lang === 'en' ? 'Verification:' : 'Verificación:'}
                          </strong>{' '}
                          {verificationText ||
                            (lang === 'en'
                              ? 'Pending technical corroboration'
                              : 'Pendiente de corroboración técnica')}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant font-label text-label-sm">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmAlert(alert.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xs transition-colors tabular-nums ${
                          alert.confirmedByMe
                            ? 'bg-primary-container text-on-primary-container'
                            : 'bg-surface-subtle text-on-surface-variant hover:bg-primary-container/50'
                        }`}
                      >
                        <Icon name="thumb_up" className="text-[14px]" />
                        <span>
                          {alert.confirmations}{' '}
                          {lang === 'en'
                            ? 'confirmations'
                            : 'confirmaciones'}
                        </span>
                      </button>
                      <span className={`px-2.5 py-0.5 rounded-full ${verTone}`}>
                        {verLabel}
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>

        {/* Monthly Alert Progression & Visual Analytics */}
        <AlertsMonthlyAnalytics
          lang={lang}
          alerts={alerts}
          munis={munis}
          onFocusMunicipality={(muniIdx) => zoomMuni(muniIdx, true)}
        />
      </main>

      {/* Report Alert Modal */}
      {reportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en'
                  ? 'Report agricultural alert'
                  : 'Reportar alerta agrícola'}
              </h2>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} className="flex flex-col gap-gutter-sm max-h-[75vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Category' : 'Categoría'}
                  </span>
                  <select
                    value={repCategory}
                    onChange={(e) =>
                      setRepCategory(
                        e.target.value as 'plagas' | 'enfermedad' | 'ganaderia' | 'clima'
                      )
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="plagas">
                      {lang === 'en' ? 'Pest outbreak' : 'Brote de plagas'}
                    </option>
                    <option value="enfermedad">
                      {lang === 'en' ? 'Crop disease' : 'Enfermedad de cultivo'}
                    </option>
                    <option value="ganaderia">
                      {lang === 'en' ? 'Livestock health' : 'Salud ganadera'}
                    </option>
                    <option value="clima">
                      {lang === 'en' ? 'Weather risk' : 'Riesgo climático'}
                    </option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Municipality' : 'Municipio'}
                  </span>
                  <select
                    value={repMuni}
                    onChange={(e) => setRepMuni(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {munis.map((m) => (
                      <option key={m.city} value={m.city}>
                        {m.city}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Author / Reporter' : 'Autor del reporte'}
                  </span>
                  <input
                    type="text"
                    required
                    value={repAuthor}
                    onChange={(e) => setRepAuthor(e.target.value)}
                    placeholder={user.name}
                    className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Affected crop / livestock' : 'Cultivo o rubro afectado'}
                  </span>
                  <input
                    type="text"
                    value={repCrop}
                    onChange={(e) => setRepCrop(e.target.value)}
                    placeholder={lang === 'en' ? 'e.g. Soybean (R3)' : 'Ej. Soya (R3), Maíz V5'}
                    className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Source / Evidence' : 'Fuente o evidencia'}
                </span>
                <input
                  type="text"
                  required
                  value={repSource}
                  onChange={(e) => setRepSource(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'e.g. 5-point plot scouting, local rain gauge, leaf photo'
                      : 'Ej. Muestreo en 5 puntos del lote, pluviómetro local, fotografía foliar'
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Verification method' : 'Forma de verificación'}
                </span>
                <input
                  type="text"
                  required
                  value={repVerification}
                  onChange={(e) => setRepVerification(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'e.g. 20x hand lens inspection / Beat sheet count / Pending lab review'
                      : 'Ej. Lupa 20x en envés / Paño de golpeo / Pendiente validación técnica'
                  }
                  className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex items-center gap-2 py-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={repFieldVerified}
                  onChange={(e) => setRepFieldVerified(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded-xs"
                />
                <span className="font-label text-label-sm text-on-surface">
                  {lang === 'en'
                    ? 'Directly verified in field with physical/visual inspection'
                    : 'Verificado directamente en campo mediante inspección física o visual'}
                </span>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Observed description' : 'Descripción detallada observada'}
                </span>
                <textarea
                  rows={3}
                  required
                  value={repDesc}
                  onChange={(e) => setRepDesc(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Describe incidence %, symptoms, stage, and local weather context...'
                      : 'Describe % de incidencia, síntomas observados, estadio fenológico y condiciones...'
                  }
                  className="w-full px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                >
                  {lang === 'en' ? 'Submit report' : 'Enviar reporte'}
                </button>
              </div>
            </form>

            {repSubmitted && (
              <div className="p-gutter-md rounded-md bg-primary-container text-on-primary-container font-body text-body-md">
                {lang === 'en'
                  ? 'Preliminary report logged in prototype. It does not constitute a confirmed diagnosis or send to real authorities.'
                  : 'Reporte preliminar registrado en el prototipo. No constituye un diagnóstico confirmado ni ha sido enviado a autoridades reales.'}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
};
