import React, { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { Lang, RegionalAlert } from '../types';
import { MuniStatus, SantaCruzMuni } from '../data/santaCruzMap';

interface AlertsMonthlyAnalyticsProps {
  lang: Lang;
  alerts: RegionalAlert[];
  munis: SantaCruzMuni[];
  onFocusMunicipality: (muniIdx: number) => void;
}

type MonthKey = '2026-11' | '2026-10' | '2026-09';
type ChartMode = 'bars' | 'trend';
type SeverityFilter = 'all' | 'crit' | 'caut' | 'info';

interface DayMetric {
  day: number;
  label_es: string;
  label_en: string;
  crit: number;
  caut: number;
  info: number;
  confirmations: number;
  highlight_es?: string;
  highlight_en?: string;
}

interface MonthDataset {
  key: MonthKey;
  label_es: string;
  label_en: string;
  prevTotal: number;
  days: DayMetric[];
  categoryBase: {
    enfermedad: number;
    plagas: number;
    clima: number;
    ganaderia: number;
  };
  muniHistory: Array<{
    city: string;
    agro: string;
    reports: number;
    status: MuniStatus;
  }>;
}

const MONTH_DATASETS: Record<MonthKey, MonthDataset> = {
  '2026-11': {
    key: '2026-11',
    label_es: 'Noviembre 2026 (Actual)',
    label_en: 'November 2026 (Current)',
    prevTotal: 52,
    categoryBase: {
      enfermedad: 16,
      plagas: 18,
      clima: 9,
      ganaderia: 5,
    },
    muniHistory: [
      { city: 'Cuatro Cañadas', agro: 'Soya, sorgo y girasol', reports: 11, status: 'crit' },
      { city: 'Montero', agro: 'Soya, maíz y caña de azúcar', reports: 9, status: 'caut' },
      { city: 'Yapacaní', agro: 'Arroz, ganadería y cítricos', reports: 7, status: 'info' },
      { city: 'San Julián', agro: 'Soya, maíz y arroz', reports: 7, status: 'crit' },
      { city: 'Comarapa', agro: 'Papa, tomate y frutilla', reports: 6, status: 'caut' },
      { city: 'Okinawa Uno', agro: 'Soya, arroz y lechería', reports: 5, status: 'info' },
    ],
    days: [
      { day: 1, label_es: '1 nov', label_en: 'Nov 1', crit: 0, caut: 1, info: 0, confirmations: 3 },
      { day: 2, label_es: '2 nov', label_en: 'Nov 2', crit: 0, caut: 0, info: 1, confirmations: 2 },
      { day: 3, label_es: '3 nov', label_en: 'Nov 3', crit: 0, caut: 1, info: 1, confirmations: 4 },
      { day: 4, label_es: '4 nov', label_en: 'Nov 4', crit: 1, caut: 0, info: 0, confirmations: 5 },
      { day: 5, label_es: '5 nov', label_en: 'Nov 5', crit: 0, caut: 1, info: 0, confirmations: 3 },
      { day: 6, label_es: '6 nov', label_en: 'Nov 6', crit: 0, caut: 0, info: 1, confirmations: 2 },
      { day: 7, label_es: '7 nov', label_en: 'Nov 7', crit: 0, caut: 1, info: 0, confirmations: 4 },
      { day: 8, label_es: '8 nov', label_en: 'Nov 8', crit: 1, caut: 1, info: 0, confirmations: 6 },
      { day: 9, label_es: '9 nov', label_en: 'Nov 9', crit: 0, caut: 1, info: 1, confirmations: 4 },
      { day: 10, label_es: '10 nov', label_en: 'Nov 10', crit: 0, caut: 0, info: 0, confirmations: 0 },
      { day: 11, label_es: '11 nov', label_en: 'Nov 11', crit: 0, caut: 1, info: 1, confirmations: 5 },
      {
        day: 12,
        label_es: '12 nov',
        label_en: 'Nov 12',
        crit: 1,
        caut: 2,
        info: 0,
        confirmations: 9,
        highlight_es: 'Incremento de cogollero en maíz tras lluvias',
        highlight_en: 'Armyworm increase in corn following rains',
      },
      { day: 13, label_es: '13 nov', label_en: 'Nov 13', crit: 1, caut: 1, info: 1, confirmations: 8 },
      { day: 14, label_es: '14 nov', label_en: 'Nov 14', crit: 0, caut: 1, info: 0, confirmations: 4 },
      { day: 15, label_es: '15 nov', label_en: 'Nov 15', crit: 0, caut: 0, info: 1, confirmations: 2 },
      { day: 16, label_es: '16 nov', label_en: 'Nov 16', crit: 0, caut: 1, info: 0, confirmations: 3 },
      { day: 17, label_es: '17 nov', label_en: 'Nov 17', crit: 0, caut: 1, info: 1, confirmations: 5 },
      { day: 18, label_es: '18 nov', label_en: 'Nov 18', crit: 1, caut: 1, info: 0, confirmations: 7 },
      {
        day: 19,
        label_es: '19 nov',
        label_en: 'Nov 19',
        crit: 2,
        caut: 1,
        info: 1,
        confirmations: 12,
        highlight_es: 'Frente húmedo en Norte Integrado y Este',
        highlight_en: 'Humid front across Norte Integrado & East',
      },
      { day: 20, label_es: '20 nov', label_en: 'Nov 20', crit: 1, caut: 1, info: 0, confirmations: 6 },
      { day: 21, label_es: '21 nov', label_en: 'Nov 21', crit: 0, caut: 1, info: 1, confirmations: 4 },
      { day: 22, label_es: '22 nov', label_en: 'Nov 22', crit: 0, caut: 0, info: 1, confirmations: 3 },
      { day: 23, label_es: '23 nov', label_en: 'Nov 23', crit: 1, caut: 1, info: 0, confirmations: 5 },
      { day: 24, label_es: '24 nov', label_en: 'Nov 24', crit: 0, caut: 1, info: 1, confirmations: 4 },
      { day: 25, label_es: '25 nov', label_en: 'Nov 25', crit: 1, caut: 1, info: 0, confirmations: 6 },
      { day: 26, label_es: '26 nov', label_en: 'Nov 26', crit: 0, caut: 1, info: 1, confirmations: 5 },
      { day: 27, label_es: '27 nov', label_en: 'Nov 27', crit: 0, caut: 0, info: 1, confirmations: 3 },
      { day: 28, label_es: '28 nov', label_en: 'Nov 28', crit: 0, caut: 1, info: 0, confirmations: 4 },
      {
        day: 29,
        label_es: '29 nov',
        label_en: 'Nov 29',
        crit: 1,
        caut: 0,
        info: 0,
        confirmations: 6,
        highlight_es: 'Brote temprano de roya asiática en Cuatro Cañadas',
        highlight_en: 'Early Asian soybean rust outbreak in Cuatro Cañadas',
      },
      { day: 30, label_es: '30 nov', label_en: 'Nov 30', crit: 0, caut: 0, info: 0, confirmations: 0 },
    ],
  },
  '2026-10': {
    key: '2026-10',
    label_es: 'Octubre 2026',
    label_en: 'October 2026',
    prevTotal: 44,
    categoryBase: {
      enfermedad: 12,
      plagas: 19,
      clima: 14,
      ganaderia: 7,
    },
    muniHistory: [
      { city: 'Camiri', agro: 'Maíz, maní y ganadería', reports: 10, status: 'caut' },
      { city: 'Pailón', agro: 'Soya, sorgo y maíz', reports: 9, status: 'caut' },
      { city: 'Cuatro Cañadas', agro: 'Soya, sorgo y girasol', reports: 8, status: 'crit' },
      { city: 'Cabezas', agro: 'Soya, sorgo y algodón', reports: 7, status: 'caut' },
      { city: 'Montero', agro: 'Soya, maíz y caña de azúcar', reports: 6, status: 'info' },
      { city: 'San Ignacio de Velasco', agro: 'Ganadería y maíz', reports: 5, status: 'info' },
    ],
    days: Array.from({ length: 30 }, (_, idx) => {
      const day = idx + 1;
      const crit = [6, 14, 15, 22, 27].includes(day) ? 1 : day === 19 ? 2 : 0;
      const caut = [2, 4, 7, 10, 13, 17, 18, 21, 24, 28, 30].includes(day)
        ? day === 18
          ? 2
          : 1
        : 0;
      const info = [1, 3, 8, 11, 16, 20, 23, 25, 29].includes(day) ? 1 : 0;
      return {
        day,
        label_es: `${day} oct`,
        label_en: `Oct ${day}`,
        crit,
        caut,
        info,
        confirmations: (crit * 4 + caut * 3 + info * 2) || 0,
        highlight_es:
          day === 19
            ? 'Déficit hídrico inicial y presión de trips en Chaco y Este'
            : undefined,
        highlight_en:
          day === 19 ? 'Early moisture deficit and thrips pressure in Chaco & East' : undefined,
      };
    }),
  },
  '2026-09': {
    key: '2026-09',
    label_es: 'Septiembre 2026',
    label_en: 'September 2026',
    prevTotal: 39,
    categoryBase: {
      enfermedad: 8,
      plagas: 15,
      clima: 15,
      ganaderia: 6,
    },
    muniHistory: [
      { city: 'San José de Chiquitos', agro: 'Ganadería y soya', reports: 9, status: 'caut' },
      { city: 'Roboré', agro: 'Ganadería y cítricos', reports: 8, status: 'info' },
      { city: 'Camiri', agro: 'Maíz, maní y ganadería', reports: 7, status: 'caut' },
      { city: 'San Julián', agro: 'Soya, maíz y arroz', reports: 6, status: 'caut' },
      { city: 'Comarapa', agro: 'Papa, tomate y frutilla', reports: 5, status: 'info' },
      { city: 'Warnes', agro: 'Soya, arroz y lechería', reports: 4, status: 'ok' },
    ],
    days: Array.from({ length: 30 }, (_, idx) => {
      const day = idx + 1;
      const crit = [9, 17, 24].includes(day) ? 1 : 0;
      const caut = [3, 5, 8, 12, 16, 20, 21, 26, 29].includes(day) ? 1 : 0;
      const info = [1, 4, 7, 11, 14, 15, 19, 23, 27, 30].includes(day) ? 1 : 0;
      return {
        day,
        label_es: `${day} sep`,
        label_en: `Sep ${day}`,
        crit,
        caut,
        info,
        confirmations: crit * 4 + caut * 2 + info * 2,
        highlight_es:
          day === 17
            ? 'Vientos fuertes y riesgo de sequía en zonas ganaderas'
            : undefined,
        highlight_en:
          day === 17 ? 'High winds and dry conditions in livestock zones' : undefined,
      };
    }),
  },
};

const COLOR_MAP = {
  crit: '#C75B50',
  caut: '#D9A441',
  info: '#5D8FA8',
  ok: '#39865A',
  primary: '#174C35',
};

export const AlertsMonthlyAnalytics: React.FC<AlertsMonthlyAnalyticsProps> = ({
  lang,
  alerts,
  munis,
  onFocusMunicipality,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<MonthKey>('2026-11');
  const [chartMode, setChartMode] = useState<ChartMode>('bars');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all');
  const [activeDay, setActiveDay] = useState<number>(29);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const isEn = lang === 'en';
  const baseDataset = MONTH_DATASETS[selectedMonth];

  // Merge live newly reported alerts from current session into November day 29
  const liveAdditions = useMemo(() => {
    const seededIds = new Set(['alert-1', 'alert-2', 'alert-3']);
    const addedAlerts = alerts.filter((a) => !seededIds.has(a.id));
    const extraCrit = addedAlerts.filter((a) => a.severity === 'crit').length;
    const extraCaut = addedAlerts.filter((a) => a.severity === 'caut').length;
    const extraInfo = addedAlerts.filter((a) => a.severity === 'info').length;
    const liveConfirmationsDelta = alerts.reduce((acc, a) => acc + (a.confirmedByMe ? 1 : 0), 0);
    return { addedAlerts, extraCrit, extraCaut, extraInfo, liveConfirmationsDelta };
  }, [alerts]);

  const daysData = useMemo(() => {
    if (selectedMonth !== '2026-11') return baseDataset.days;
    return baseDataset.days.map((d) => {
      if (d.day !== 29) return d;
      return {
        ...d,
        crit: d.crit + liveAdditions.extraCrit,
        caut: d.caut + liveAdditions.extraCaut,
        info: d.info + liveAdditions.extraInfo,
        confirmations: d.confirmations + liveAdditions.liveConfirmationsDelta,
      };
    });
  }, [baseDataset.days, liveAdditions, selectedMonth]);

  const totals = useMemo(() => {
    let crit = 0;
    let caut = 0;
    let info = 0;
    let confirmations = 0;
    for (const d of daysData) {
      crit += d.crit;
      caut += d.caut;
      info += d.info;
      confirmations += d.confirmations;
    }
    const all = crit + caut + info;
    const deltaPct = Math.round(((all - baseDataset.prevTotal) / baseDataset.prevTotal) * 100);
    return { crit, caut, info, all, confirmations, deltaPct };
  }, [daysData, baseDataset.prevTotal]);

  const activeMunicipalitiesCount = useMemo(
    () => munis.filter((m) => m.status !== 'ok').length,
    [munis]
  );

  const categoriesData = useMemo(() => {
    let enf = baseDataset.categoryBase.enfermedad;
    let pla = baseDataset.categoryBase.plagas;
    let cli = baseDataset.categoryBase.clima;
    let gan = baseDataset.categoryBase.ganaderia;

    if (selectedMonth === '2026-11') {
      for (const a of liveAdditions.addedAlerts) {
        if (a.category_es.toLowerCase().includes('enfermedad')) enf += 1;
        else if (a.category_es.toLowerCase().includes('plaga')) pla += 1;
        else if (a.category_es.toLowerCase().includes('ganad')) gan += 1;
        else cli += 1;
      }
    }

    const total = Math.max(1, enf + pla + cli + gan);
    return [
      {
        id: 'plagas',
        label_es: 'Brote de plagas',
        label_en: 'Pest outbreaks',
        crops_es: 'Maíz, soya y algodón',
        crops_en: 'Corn, soybean & cotton',
        count: pla,
        pct: Math.round((pla / total) * 100),
        color: COLOR_MAP.caut,
      },
      {
        id: 'enfermedad',
        label_es: 'Enfermedades de cultivo',
        label_en: 'Crop diseases',
        crops_es: 'Soya, papa y tomate',
        crops_en: 'Soybean, potato & tomato',
        count: enf,
        pct: Math.round((enf / total) * 100),
        color: COLOR_MAP.crit,
      },
      {
        id: 'clima',
        label_es: 'Riesgo climático e hídrico',
        label_en: 'Climate & water risk',
        crops_es: 'Arroz, potreros y secano',
        crops_en: 'Rice, pastures & rainfed',
        count: cli,
        pct: Math.round((cli / total) * 100),
        color: COLOR_MAP.info,
      },
      {
        id: 'ganaderia',
        label_es: 'Salud ganadera',
        label_en: 'Livestock health',
        crops_es: 'Bovinos carne y leche',
        crops_en: 'Beef & dairy cattle',
        count: gan,
        pct: Math.round((gan / total) * 100),
        color: COLOR_MAP.ok,
      },
    ].sort((a, b) => b.count - a.count);
  }, [baseDataset.categoryBase, liveAdditions.addedAlerts, selectedMonth]);

  const topCategory = categoriesData[0];

  const muniRanking = useMemo(() => {
    return baseDataset.muniHistory.map((item) => {
      const liveMuniIdx = munis.findIndex(
        (m) => m.city.toLowerCase() === item.city.toLowerCase()
      );
      const extraFromAlerts =
        selectedMonth === '2026-11'
          ? liveAdditions.addedAlerts.filter(
              (a) => a.municipality.toLowerCase() === item.city.toLowerCase()
            ).length
          : 0;
      return {
        ...item,
        reports: item.reports + extraFromAlerts,
        status: liveMuniIdx >= 0 && selectedMonth === '2026-11' ? munis[liveMuniIdx].status : item.status,
        muniIdx: liveMuniIdx,
      };
    });
  }, [baseDataset.muniHistory, liveAdditions.addedAlerts, munis, selectedMonth]);

  const maxMuniReports = Math.max(1, ...muniRanking.map((m) => m.reports));

  const getFilteredDayValue = (d: DayMetric) => {
    if (severityFilter === 'crit') return d.crit;
    if (severityFilter === 'caut') return d.caut;
    if (severityFilter === 'info') return d.info;
    return d.crit + d.caut + d.info;
  };

  const maxDailyValue = useMemo(
    () => Math.max(3, ...daysData.map((d) => getFilteredDayValue(d))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [daysData, severityFilter]
  );

  // Weekly breakdown for accessible data table & week labels
  const weeklySummary = useMemo(() => {
    const ranges = [
      { label_es: 'Semana 1 (días 1–7)', label_en: 'Week 1 (days 1–7)', start: 1, end: 7 },
      { label_es: 'Semana 2 (días 8–14)', label_en: 'Week 2 (days 8–14)', start: 8, end: 14 },
      { label_es: 'Semana 3 (días 15–21)', label_en: 'Week 3 (days 15–21)', start: 15, end: 21 },
      { label_es: 'Semana 4 (días 22–30)', label_en: 'Week 4 (days 22–30)', start: 22, end: 30 },
    ];
    return ranges.map((r) => {
      const slice = daysData.filter((d) => d.day >= r.start && d.day <= r.end);
      const crit = slice.reduce((s, d) => s + d.crit, 0);
      const caut = slice.reduce((s, d) => s + d.caut, 0);
      const info = slice.reduce((s, d) => s + d.info, 0);
      const confirmations = slice.reduce((s, d) => s + d.confirmations, 0);
      return {
        ...r,
        crit,
        caut,
        info,
        total: crit + caut + info,
        confirmations,
      };
    });
  }, [daysData]);

  const inspectedDay = daysData.find((d) => d.day === activeDay) ?? daysData[daysData.length - 2];

  // SVG chart dimensions (Daily 30-day chart)
  const chartW = 860;
  const chartH = 230;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const slotW = plotW / daysData.length;

  // Trend polyline points
  const trendPoints = useMemo(() => {
    return daysData.map((d, idx) => {
      const val = getFilteredDayValue(d);
      const x = padL + idx * slotW + slotW / 2;
      const y = padT + plotH - (val / maxDailyValue) * plotH;
      return { x, y, val, day: d.day };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daysData, maxDailyValue, severityFilter]);

  const trendPolyline = trendPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const trendAreaPath =
    trendPoints.length > 0
      ? `M ${trendPoints[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${trendPoints
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' L ')} L ${trendPoints[trendPoints.length - 1].x.toFixed(1)},${(
          padT + plotH
        ).toFixed(1)} Z`
      : '';

  // Donut Ring SVG math
  const donutSize = 156;
  const donutR = 54;
  const donutCirc = 2 * Math.PI * donutR;
  const catTotal = Math.max(
    1,
    categoriesData.reduce((s, c) => s + c.count, 0)
  );
  let cumulativeFraction = 0;

  const statusLabel = (s: MuniStatus) => {
    if (s === 'crit') return isEn ? 'Critical' : 'Crítica';
    if (s === 'caut') return isEn ? 'Caution' : 'Precaución';
    if (s === 'info') return isEn ? 'Informational' : 'Informativa';
    return isEn ? 'Normal' : 'Normal';
  };

  const statusBadgeClass = (s: MuniStatus) => {
    if (s === 'crit') return 'bg-danger-container text-on-danger-container';
    if (s === 'caut') return 'bg-warning-container text-on-warning-container';
    if (s === 'info') return 'bg-info-container text-on-info-container';
    return 'bg-primary-container text-on-primary-container';
  };

  return (
    <section
      aria-labelledby="monthly-alerts-analytics-heading"
      className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xl"
    >
      {/* Section Header + Accessible Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-lg">
        <div>
          <h2
            id="monthly-alerts-analytics-heading"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            {isEn
              ? 'Monthly alert progression and regional analytics'
              : 'Evolución mensual y análisis de alertas regionales'}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            {isEn
              ? 'Track daily incident surges, crop risk categories, and affected municipalities across Santa Cruz.'
              : 'Visualiza el comportamiento diario del mes, categorías de riesgo y municipios con mayor incidencia en Santa Cruz.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 text-label-sm text-on-surface-variant">
            <span className="sr-only">
              {isEn ? 'Select month' : 'Seleccionar mes'}
            </span>
            <select
              value={selectedMonth}
              onChange={(e) => {
                const next = e.target.value as MonthKey;
                setSelectedMonth(next);
                setActiveDay(next === '2026-11' ? 29 : 19);
              }}
              aria-label={isEn ? 'Select analysis month' : 'Seleccionar mes de análisis'}
              className="min-h-[40px] px-3 py-1.5 rounded-sm bg-surface-subtle border border-outline-variant font-label text-label-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {(['2026-11', '2026-10', '2026-09'] as MonthKey[]).map((mKey) => (
                <option key={mKey} value={mKey}>
                  {isEn ? MONTH_DATASETS[mKey].label_en : MONTH_DATASETS[mKey].label_es}
                </option>
              ))}
            </select>
          </label>

          <div
            role="group"
            aria-label={isEn ? 'Chart visualization mode' : 'Modo de gráfica'}
            className="inline-flex items-center p-1 rounded-sm bg-surface-subtle border border-outline-variant"
          >
            <button
              type="button"
              onClick={() => setChartMode('bars')}
              aria-pressed={chartMode === 'bars'}
              className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-xs font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'bars'
                  ? 'bg-surface text-primary shadow-xs border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icon name="bar_chart" className="text-[16px]" />
              <span>{isEn ? 'Daily bars' : 'Barras diarias'}</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('trend')}
              aria-pressed={chartMode === 'trend'}
              className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-xs font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'trend'
                  ? 'bg-surface text-primary shadow-xs border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icon name="show_chart" className="text-[16px]" />
              <span>{isEn ? 'Trend curve' : 'Tendencia'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTable((prev) => !prev)}
            aria-expanded={showTable}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-sm border font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
              showTable
                ? 'bg-primary-container text-on-primary-container border-primary/30'
                : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-subtle'
            }`}
          >
            <Icon name="table_chart" className="text-[16px]" />
            <span>
              {showTable
                ? isEn
                  ? 'Hide weekly table'
                  : 'Ocultar tabla semanal'
                : isEn
                ? 'Weekly data table'
                : 'Tabla semanal'}
            </span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn ? 'Monthly reports' : 'Reportes en el mes'}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-headline-lg text-on-surface font-mono tabular-nums">
              {totals.all}
            </span>
            <span
              className={`font-mono text-mono-sm tabular-nums ${
                totals.deltaPct <= 0 ? 'text-primary' : 'text-on-warning-container'
              }`}
            >
              {totals.deltaPct > 0 ? `+${totals.deltaPct}%` : `${totals.deltaPct}%`}{' '}
              {isEn ? 'vs prior mo.' : 'vs mes ant.'}
            </span>
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            {totals.crit} {isEn ? 'critical' : 'críticas'} · {totals.caut}{' '}
            {isEn ? 'caution' : 'precaución'} · {totals.info}{' '}
            {isEn ? 'info' : 'informativas'}
          </span>
        </div>

        <div className="p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn ? 'Municipalities with active watch' : 'Municipios bajo vigilancia'}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-headline-lg text-on-surface font-mono tabular-nums">
              {activeMunicipalitiesCount} / {munis.length}
            </span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              {Math.round((activeMunicipalitiesCount / Math.max(1, munis.length)) * 100)}%
            </span>
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn
              ? 'Synchronized with Santa Cruz map'
              : 'Sincronizado con el mapa de Santa Cruz'}
          </span>
        </div>

        <div className="p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn ? 'Community confirmations' : 'Confirmaciones comunitarias'}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-headline-lg text-on-surface font-mono tabular-nums">
              {totals.confirmations}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {(totals.confirmations / Math.max(1, totals.all)).toFixed(1)}{' '}
              {isEn ? 'avg/alert' : 'prom/alerta'}
            </span>
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn ? 'Field producer validations' : 'Validaciones entre productores'}
          </span>
        </div>

        <div className="p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn ? 'Dominant risk category' : 'Categoría predominante'}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-headline-sm text-on-surface truncate">
              {isEn ? topCategory.label_en : topCategory.label_es}
            </span>
            <span className="font-mono text-mono-sm text-primary tabular-nums shrink-0">
              {topCategory.pct}%
            </span>
          </div>
          <span className="font-label text-label-sm text-on-surface-variant">
            {isEn ? topCategory.crops_en : topCategory.crops_es}
          </span>
        </div>
      </div>

      {/* Main Chart Container: Daily Progression Across the Month */}
      <div className="p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h3 className="font-headline text-headline-sm text-on-surface">
              {isEn
                ? 'Daily alert progression during the month (Days 1–30)'
                : 'Desarrollo diario de alertas durante el mes (Días 1–30)'}
            </h3>
            <p className="font-label text-label-sm text-on-surface-variant">
              {isEn
                ? 'Hover or select any day bar to inspect exact severity counts and field highlights.'
                : 'Pasa el cursor o selecciona cualquier día para ver el desglose exacto por severidad.'}
            </p>
          </div>

          {/* Severity Filter Controls */}
          <div
            role="group"
            aria-label={isEn ? 'Filter chart by severity' : 'Filtrar gráfica por severidad'}
            className="flex flex-wrap items-center gap-1.5"
          >
            {[
              { id: 'all' as const, es: 'Todas', en: 'All', dot: null },
              { id: 'crit' as const, es: 'Crítica', en: 'Critical', dot: COLOR_MAP.crit },
              { id: 'caut' as const, es: 'Precaución', en: 'Caution', dot: COLOR_MAP.caut },
              { id: 'info' as const, es: 'Informativa', en: 'Info', dot: COLOR_MAP.info },
            ].map((btn) => {
              const active = severityFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSeverityFilter(btn.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-outline-variant text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {btn.dot && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: active ? '#FFFFFF' : btn.dot }}
                    />
                  )}
                  <span>{isEn ? btn.en : btn.es}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Live Readout Banner (Accessible + Mouse/Keyboard Friendly) */}
        {inspectedDay && (
          <div
            aria-live="polite"
            className="px-3.5 py-2.5 rounded-sm bg-surface border border-outline-variant flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-2 text-label-md">
              <span className="font-mono text-mono-sm font-semibold text-primary px-2 py-0.5 rounded-xs bg-primary-container">
                {isEn ? inspectedDay.label_en : inspectedDay.label_es}
              </span>
              <span className="font-label text-on-surface tabular-nums">
                {inspectedDay.crit + inspectedDay.caut + inspectedDay.info}{' '}
                {isEn ? 'total alerts' : 'alertas totales'}
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">
                ·
              </span>
              <span className="font-label text-label-sm text-on-danger-container tabular-nums">
                {inspectedDay.crit} {isEn ? 'Critical' : 'Críticas'}
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">
                ·
              </span>
              <span className="font-label text-label-sm text-on-warning-container tabular-nums">
                {inspectedDay.caut} {isEn ? 'Caution' : 'Precaución'}
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">
                ·
              </span>
              <span className="font-label text-label-sm text-on-info-container tabular-nums">
                {inspectedDay.info} {isEn ? 'Info' : 'Informativas'}
              </span>
            </div>
            <div className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {inspectedDay.highlight_es || inspectedDay.highlight_en
                ? isEn
                  ? inspectedDay.highlight_en
                  : inspectedDay.highlight_es
                : `${inspectedDay.confirmations} ${
                    isEn ? 'community confirmations' : 'confirmaciones comunitarias'
                  }`}
            </div>
          </div>
        )}

        {/* Responsive Vector Chart */}
        <div className="w-full overflow-x-auto">
          <div className="min-w-[600px]">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto block"
              role="img"
              aria-label={
                isEn
                  ? `30-day alert evolution chart for ${baseDataset.label_en}`
                  : `Gráfica de evolución de alertas de 30 días para ${baseDataset.label_es}`
              }
            >
              {/* Horizontal Gridlines & Y-Axis Ticks */}
              {Array.from({ length: maxDailyValue + 1 }, (_, val) => {
                if (maxDailyValue > 5 && val % 2 !== 0 && val !== maxDailyValue) return null;
                const y = padT + plotH - (val / maxDailyValue) * plotH;
                return (
                  <g key={`grid-${val}`}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#E1E8E2"
                      strokeDasharray={val === 0 ? undefined : '3 3'}
                      strokeWidth={1}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize={10.5}
                      fill="#68736C"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Week divider guide labels */}
              {[1, 8, 15, 22].map((startDay, wIdx) => {
                const x = padL + (startDay - 1) * slotW + 2;
                return (
                  <g key={`wk-${startDay}`}>
                    {startDay > 1 && (
                      <line
                        x1={padL + (startDay - 1) * slotW}
                        y1={padT}
                        x2={padL + (startDay - 1) * slotW}
                        y2={padT + plotH}
                        stroke="#D4DFD6"
                        strokeWidth={1}
                      />
                    )}
                    <text
                      x={x + 4}
                      y={padT + 10}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontSize={9.5}
                      fontWeight={600}
                      fill="#68736C"
                    >
                      {isEn ? `Week ${wIdx + 1}` : `Sem ${wIdx + 1}`}
                    </text>
                  </g>
                );
              })}

              {chartMode === 'trend' && trendAreaPath && (
                <g>
                  <defs>
                    <linearGradient id="agroAlertAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={
                          severityFilter === 'all'
                            ? COLOR_MAP.primary
                            : COLOR_MAP[severityFilter]
                        }
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          severityFilter === 'all'
                            ? COLOR_MAP.primary
                            : COLOR_MAP[severityFilter]
                        }
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <path d={trendAreaPath} fill="url(#agroAlertAreaGrad)" />
                  <polyline
                    fill="none"
                    stroke={
                      severityFilter === 'all'
                        ? COLOR_MAP.primary
                        : COLOR_MAP[severityFilter]
                    }
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={trendPolyline}
                  />
                </g>
              )}

              {/* Interactive Day Columns (Bars or Trend Points) */}
              {daysData.map((d, idx) => {
                const xCenter = padL + idx * slotW + slotW / 2;
                const barW = Math.max(10, slotW * 0.62);
                const xBar = xCenter - barW / 2;
                const isSelected = d.day === activeDay;

                const showCrit = severityFilter === 'all' || severityFilter === 'crit';
                const showCaut = severityFilter === 'all' || severityFilter === 'caut';
                const showInfo = severityFilter === 'all' || severityFilter === 'info';

                const infoVal = showInfo ? d.info : 0;
                const cautVal = showCaut ? d.caut : 0;
                const critVal = showCrit ? d.crit : 0;

                const infoH = (infoVal / maxDailyValue) * plotH;
                const cautH = (cautVal / maxDailyValue) * plotH;
                const critH = (critVal / maxDailyValue) * plotH;

                const yInfo = padT + plotH - infoH;
                const yCaut = yInfo - cautH;
                const yCrit = yCaut - critH;

                const totalDay = infoVal + cautVal + critVal;
                const yPoint = padT + plotH - (totalDay / maxDailyValue) * plotH;

                const showXLabel = d.day === 1 || d.day % 5 === 0 || d.day === 29;

                return (
                  <g
                    key={d.day}
                    tabIndex={0}
                    role="button"
                    aria-label={`${isEn ? d.label_en : d.label_es}: ${
                      d.crit + d.caut + d.info
                    } ${isEn ? 'alerts' : 'alertas'}`}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setActiveDay(d.day)}
                    onFocus={() => setActiveDay(d.day)}
                    onClick={() => setActiveDay(d.day)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveDay(d.day);
                      }
                    }}
                  >
                    {/* Active Column Backdrop Highlight */}
                    <rect
                      x={padL + idx * slotW}
                      y={padT}
                      width={slotW}
                      height={plotH}
                      rx={3}
                      fill={isSelected ? '#174C35' : 'transparent'}
                      fillOpacity={isSelected ? 0.08 : 0}
                    />

                    {chartMode === 'bars' ? (
                      <>
                        {infoH > 0 && (
                          <rect
                            x={xBar}
                            y={yInfo}
                            width={barW}
                            height={infoH}
                            rx={2}
                            fill={COLOR_MAP.info}
                            opacity={isSelected ? 1 : 0.88}
                          />
                        )}
                        {cautH > 0 && (
                          <rect
                            x={xBar}
                            y={yCaut}
                            width={barW}
                            height={cautH}
                            rx={2}
                            fill={COLOR_MAP.caut}
                            opacity={isSelected ? 1 : 0.92}
                          />
                        )}
                        {critH > 0 && (
                          <rect
                            x={xBar}
                            y={yCrit}
                            width={barW}
                            height={critH}
                            rx={2}
                            fill={COLOR_MAP.crit}
                            opacity={isSelected ? 1 : 0.95}
                          />
                        )}
                        {totalDay === 0 && (
                          <line
                            x1={xBar + 2}
                            y1={padT + plotH - 1}
                            x2={xBar + barW - 2}
                            y2={padT + plotH - 1}
                            stroke="#C8D5CB"
                            strokeWidth={1.5}
                          />
                        )}
                      </>
                    ) : (
                      <circle
                        cx={xCenter}
                        cy={yPoint}
                        r={isSelected ? 5.5 : totalDay > 0 ? 3.5 : 2}
                        fill={
                          d.crit > 0 && severityFilter === 'all'
                            ? COLOR_MAP.crit
                            : severityFilter === 'all'
                            ? COLOR_MAP.primary
                            : COLOR_MAP[severityFilter]
                        }
                        stroke="#FFFFFF"
                        strokeWidth={1.5}
                      />
                    )}

                    {showXLabel && (
                      <text
                        x={xCenter}
                        y={padT + plotH + 18}
                        textAnchor="middle"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize={10}
                        fontWeight={isSelected ? 700 : 500}
                        fill={isSelected ? '#174C35' : '#68736C'}
                      >
                        {d.day}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Accessible Weekly Breakdown Table (Expandable) */}
        {showTable && (
          <div className="overflow-x-auto pt-2 border-t border-outline-variant">
            <table className="w-full text-left border-collapse font-body text-body-md">
              <thead>
                <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant">
                  <th className="py-2 pr-3">{isEn ? 'Period' : 'Periodo'}</th>
                  <th className="py-2 px-3 text-right">{isEn ? 'Critical' : 'Críticas'}</th>
                  <th className="py-2 px-3 text-right">{isEn ? 'Caution' : 'Precaución'}</th>
                  <th className="py-2 px-3 text-right">{isEn ? 'Info' : 'Informativas'}</th>
                  <th className="py-2 px-3 text-right">{isEn ? 'Total' : 'Total'}</th>
                  <th className="py-2 pl-3 text-right">
                    {isEn ? 'Confirmations' : 'Confirmaciones'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {weeklySummary.map((wk) => (
                  <tr
                    key={wk.start}
                    className="border-b border-outline-variant/70 hover:bg-surface transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-label text-label-md text-on-surface">
                      {isEn ? wk.label_en : wk.label_es}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-on-danger-container">
                      {wk.crit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-on-warning-container">
                      {wk.caut}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-on-info-container">
                      {wk.info}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-on-surface">
                      {wk.total}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-primary">
                      {wk.confirmations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom 2-Column Insights: Category Donut + Municipality Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        {/* Left (6 cols): Category Breakdown Donut Chart */}
        <div className="lg:col-span-6 p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-sm text-on-surface">
              {isEn ? 'Alerts by agricultural category' : 'Distribución por categoría agrícola'}
            </h3>
            <p className="font-label text-label-sm text-on-surface-variant">
              {isEn
                ? 'Proportion of monthly reports grouped by field risk type'
                : 'Proporción de reportes del mes agrupados según tipo de amenaza'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
            <div className="relative shrink-0">
              <svg
                width={donutSize}
                height={donutSize}
                viewBox={`0 0 ${donutSize} ${donutSize}`}
                role="img"
                aria-label={
                  isEn
                    ? 'Donut chart of alert categories'
                    : 'Gráfica de anillo de categorías de alerta'
                }
              >
                <circle
                  cx={donutSize / 2}
                  cy={donutSize / 2}
                  r={donutR}
                  fill="none"
                  stroke="#E1E8E2"
                  strokeWidth={18}
                />
                {categoriesData.map((cat) => {
                  const fraction = cat.count / catTotal;
                  const dashLen = fraction * donutCirc;
                  const dashOffset = -cumulativeFraction * donutCirc;
                  cumulativeFraction += fraction;
                  const isHighlighted = hoveredCategory === null || hoveredCategory === cat.id;

                  return (
                    <circle
                      key={cat.id}
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={donutR}
                      fill="none"
                      stroke={cat.color}
                      strokeWidth={hoveredCategory === cat.id ? 21 : 18}
                      strokeDasharray={`${Math.max(0, dashLen - 2)} ${donutCirc}`}
                      strokeDashoffset={dashOffset}
                      transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                      style={{
                        opacity: isHighlighted ? 1 : 0.3,
                        transition: 'opacity 150ms ease, stroke-width 150ms ease',
                      }}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredCategory(cat.id)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-headline-md text-on-surface font-mono tabular-nums">
                  {catTotal}
                </span>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {isEn ? 'reports' : 'reportes'}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col gap-2">
              {categoriesData.map((cat) => {
                const isActive = hoveredCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseEnter={() => setHoveredCategory(cat.id)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onFocus={() => setHoveredCategory(cat.id)}
                    onBlur={() => setHoveredCategory(null)}
                    className={`w-full text-left p-2.5 rounded-sm border transition-colors flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-surface border-primary'
                        : 'bg-surface border-outline-variant hover:border-sage'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-on-surface truncate">
                          {isEn ? cat.label_en : cat.label_es}
                        </p>
                        <p className="font-label text-label-sm text-on-surface-variant truncate">
                          {isEn ? cat.crops_en : cat.crops_es}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <span className="font-label text-label-md text-on-surface block">
                        {cat.count}
                      </span>
                      <span className="text-mono-sm text-on-surface-variant">{cat.pct}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right (6 cols): Top Affected Municipalities Horizontal Bar Chart */}
        <div className="lg:col-span-6 p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col justify-between gap-gutter-md">
          <div>
            <h3 className="font-headline text-headline-sm text-on-surface">
              {isEn
                ? 'Municipalities with highest monthly incidence'
                : 'Municipios con mayor incidencia en el mes'}
            </h3>
            <p className="font-label text-label-sm text-on-surface-variant">
              {isEn
                ? 'Click any municipality to locate and zoom into it on the Santa Cruz map above.'
                : 'Haz clic en un municipio para ubicarlo y hacer zoom en el mapa superior.'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {muniRanking.map((m) => {
              const barPct = Math.round((m.reports / maxMuniReports) * 100);
              const canFocus = m.muniIdx >= 0;
              return (
                <button
                  key={m.city}
                  type="button"
                  disabled={!canFocus}
                  onClick={() => {
                    if (canFocus) {
                      onFocusMunicipality(m.muniIdx);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="w-full text-left p-2.5 rounded-sm bg-surface border border-outline-variant hover:border-primary transition-colors flex flex-col gap-1.5 disabled:opacity-75"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-label text-label-md text-on-surface truncate">
                        {m.city}
                      </span>
                      <span className="text-on-surface-variant text-label-sm truncate hidden sm:inline">
                        · {m.agro}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-xs font-label text-label-sm ${statusBadgeClass(
                          m.status
                        )}`}
                      >
                        {statusLabel(m.status)}
                      </span>
                      <span className="font-mono text-mono-sm font-semibold text-on-surface tabular-nums min-w-[2.2rem] text-right">
                        {m.reports}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-outline-variant/60">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: COLOR_MAP[m.status] ?? COLOR_MAP.primary,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
