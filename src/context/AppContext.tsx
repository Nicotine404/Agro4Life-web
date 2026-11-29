import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdaptedCard,
  AgroPocketDiag,
  AgroPocketGuide,
  AgroPocketQuery,
  AnalysisResult,
  AppNotification,
  AppRoute,
  CommunityPost,
  ConnectivityState,
  Lang,
  OfflineAnalysisArchive,
  QuickDiagnosisResult,
  RegionalAlert,
  UserProfile,
} from '../types';
import { INITIAL_SCZ_MUNIS, SantaCruzMuni } from '../data/santaCruzMap';

export const ASSET_URLS = {
  heroSantaCruz:
    'https://lh3.googleusercontent.com/aida/ALJJyrCCzFRw4wuZd8dx305pn8MFjOFy-xyvmuY0rWQdqANXmEgoMHYvdVxx0quv8ywGuVXrtCexO2aDw-uHUPkDXW0bT-cVBXOryzOsmUulTpe3meUpECCZBs_3e4qZu3Q3nQxYDAbGTzzHk-x4QZqrdhEnZlZjEL8U_LIwDb33AQErH8e9a_EvypruWjLRpmi3BNvfbIJpf2ZrGjmUqGAOfrdQoY9qU1TfczNhkOLa_iDgf6gAgcKbuNhpbSA',
  avatarCarlos:
    'https://lh3.googleusercontent.com/aida/ALJJyrDm25O_cgkpGyVgHO_QjnO1Yhq4rLmzYqTWW8Z9BtzwKOcw56R3mFHA21IZnTqr13w-w66qJAbZ6zq9-xnHlGzwETOh4ipImdl3xaSfqVyw87NIeRWwf8gxF_36ECnXyb6JuYjSGlEaLSZ2aL2LEL-X5m0z4hd5NaYPhp0WjmkbAlEmO4fMj3VKQXkIMSWola0kgc29dv0ZJUpLODNLqtcpvlhCx4fTQvYVGzIhL0TRWeSWG7giyeEb',
  communitySoyField:
    'https://lh3.googleusercontent.com/aida/ALJJyrCdK_JPEzElCHO-AwZKV1-mZZyHLpNRFOZTbpKoPELwOh3jKOG0wyMoRrqsqq3KPani9msYwGRA_-kxKeEuJY0iZj8BEKtl_4U9AsN7M5_vsaiZX5sctlbpDmMhL_GTMSAdFLF8hgDBw8M3HUQm0h8Bb8jovJZAlqhYqE4JmLyK_vGOjQNVu0SOQteuBs9G17xQjZZDXXUV-iXlYRows1gJIJ60EILdRpgluSZvfE5OwUMdTK1sUsw1mnSUYdfG',
  avatarElena:
    'https://lh3.googleusercontent.com/aida/ALJJyrCH5PknwV9KeDZKiv97WefGFfRPnCSo-4QTDK8jUPc3LVowTn36FwZQFJFwXbujBNFiDFKN8HPtNFsKpn_2vvXiEUEkyNnKEL3Z1t6_tZQ4l5vJ1Az7ikaZ5qBXvputRNU97ddwBt19rLbSsiGFHAgh--jrmYyPpAsi3u2H6wachXZ6Tfp0p5_sFTDGHvRT-HIjiJHLogbRmmhtSz052-PJmx6tuVlqHs4WIt8avArKTW0bDtN-fQ',
};

const INITIAL_USER: UserProfile = {
  name: 'Carlos Mendoza',
  email: 'carlos.mendoza@agro4life.bo',
  municipality: 'Montero',
  activity: 'fam_grains',
  cropsText: 'Soya, maíz, caña de azúcar',
  cropsList: ['Soya', 'Maíz', 'Caña de azúcar'],
  areaHa: '85 ha',
  zone: 'Norte Integrado — Colonia Piraí',
  irrigationSystem: 'no_till',
  avatarUrl: ASSET_URLS.avatarCarlos,
  notifications: {
    regionalAlerts: true,
    communityReplies: true,
    technicalGuides: true,
  },
};

export const INITIAL_ANALYSIS_ES: AnalysisResult = {
  id: 'ANL-2026-084',
  createdAt: '2026-11-29T08:15:00.000Z',
  crop: 'Soya',
  analysisType: 'Sanidad vegetal y plagas',
  municipality: 'Montero',
  fileName: 'Informe_Roya_Soya_Montero_2026.pdf',
  fileSizeLabel: 'PDF • 4.2 MB',
  inputKind: 'file',
  groundingMode: 'notebook_strict',
  title: 'Control de roya en soya (Campaña Verano)',
  tags: [
    { label: 'Patógeno: Phakopsora pachyrhizi', tone: 'danger' },
    { label: 'Soya R3–R4 • Montero', tone: 'primary' },
    { label: 'Humedad foliar >85% (48 h)', tone: 'info' },
  ],
  executiveSummary:
    'El documento reporta condiciones predisponentes para roya asiática (Phakopsora pachyrhizi) en lotes de soya en estadio R3-R4 en Montero [C1]. Se identificaron lesiones iniciales en el tercio inferior con humedad foliar superior al 85% durante dos días consecutivos [C2].',
  summaryCitations: [
    {
      id: 'C1',
      claim: 'Estadio R3–R4 en Montero con condiciones predisponentes para roya asiática',
      verbatimQuote:
        'En los lotes evaluados del municipio de Montero en estadio fenológico R3-R4 se observan condiciones predisponentes para Phakopsora pachyrhizi.',
      sourceLocation: 'Pág. 2, Resumen Técnico',
      sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
    },
    {
      id: 'C2',
      claim: 'Lesiones iniciales en tercio inferior y humedad foliar >85% durante 48 horas',
      verbatimQuote:
        'Se registraron pústulas iniciales en el tercio foliar inferior tras 48 horas continuas de humedad foliar superior al 85%.',
      sourceLocation: 'Pág. 3, Sección 2.1',
      sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
    },
  ],
  findings: [
    {
      metric: '8%',
      text: 'Incidencia foliar inicial del 8% en hojas basales (pág. 3).',
      tone: 'warning',
      verbatimQuote:
        'El muestreo basal arrojó un 8% de foliolos del tercio inferior con lesiones urediniales tempranas.',
      sourceLocation: 'Pág. 3, Cuadro 1',
    },
    {
      metric: '22 °C',
      text: 'Temperatura promedio nocturna de 22 °C favorable a esporulación (pág. 4).',
      tone: 'info',
      verbatimQuote:
        'Las mínimas nocturnas promediaron 22 °C durante las últimas dos jornadas, rango óptimo para germinación de uredosporas.',
      sourceLocation: 'Pág. 4, Registro Climático',
    },
    {
      metric: '21 d',
      text: 'Última aplicación preventiva realizada hace 21 días (pág. 6).',
      tone: 'primary',
      verbatimQuote:
        'La bitácora del productor registra la última pulverización preventiva 21 días antes de la presente inspección.',
      sourceLocation: 'Pág. 6, Historial de Lote',
    },
  ],
  riskLevel: 'Riesgo moderado-alto',
  riskTone: 'warning',
  preliminaryDiagnosis:
    'Riesgo moderado-alto de diseminación si persiste el rocío matinal. Requiere verificación visual con lupa de 20x en campo antes de intervenir.',
  recommendations: [
    {
      tag: 'Cada 48 h',
      title: 'Monitoreo dirigido en 5 puntos',
      description: 'Evaluar envés de hojas del tercio inferior cada 48 horas en bordes y centro del lote.',
      tone: 'primary',
      verbatimQuote:
        'Reevaluar el envés de foliolos del tercio inferior en 5 puntos fijos cada 48 horas, priorizando bordes y zonas bajas.',
      sourceLocation: 'Pág. 7, Recomendaciones de Campo',
    },
    {
      tag: 'Guía CIAT',
      title: 'Rotación de ingredientes activos',
      description: 'Consultar con agrónomo local mezcla de triazol + estrobilurina o carboxamida según guía CIAT.',
      tone: 'info',
      verbatimQuote:
        'Para evitar resistencia fúngica, rotar mezclas formuladas de triazol + estrobilurina o carboxamida bajo prescripción agronómica.',
      sourceLocation: 'Manual CIAT Santa Cruz, Sec. 4.2',
    },
  ],
  sources: [
    { title: 'Informe_Roya_Soya_Montero_2026.pdf — Pág. 3–6', badge: 'Documento subido', tone: 'info' },
    { title: 'Manual de Manejo Integrado de Soya — CIAT Santa Cruz (Sección 4.2)', badge: 'Validado por experto', tone: 'primary' },
  ],
  actionSheet: {
    title: 'Ficha de Acción Rápida: Roya en Soya',
    problem: 'Incidencia inicial de roya asiática (8%) en soya R3-R4 bajo alta humedad [C1].',
    action: 'Confirmar pústulas con lupa 20x y coordinar aplicación técnica con boquilla de cono hueco [C2].',
    materials: 'Lupa 20x, equipo de protección personal (EPP), pulverizador calibrado, agua limpia (pH 5.5–6.5).',
    precautions: 'No aplicar con vientos mayores a 10 km/h ni en horas de máxima insolación. Respetar período de carencia.',
    citations: [
      {
        id: 'C1',
        claim: 'Incidencia inicial del 8% en soya R3–R4',
        verbatimQuote:
          'El muestreo basal arrojó un 8% de foliolos del tercio inferior con lesiones urediniales tempranas en soya R3-R4.',
        sourceLocation: 'Pág. 3, Cuadro 1',
        sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
      },
      {
        id: 'C2',
        claim: 'Confirmación con lupa 20x y boquilla de cono hueco',
        verbatimQuote:
          'Confirmar la presencia de pústulas activas con lupa de 20x antes de pulverizar con boquillas de cono hueco.',
        sourceLocation: 'Pág. 7, Sec. 4.1',
        sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
      },
    ],
  },
  cards: [
    {
      id: 'card-es-1',
      cardType: 'Acción rápida',
      title: 'Protocolo inmediato contra roya en R3–R4',
      summary: 'Incidencia inicial del 8% en tercio inferior bajo humedad >85% y 22 °C nocturnos [C1].',
      steps: [
        'Inspeccionar el envés de hojas basales en 5 puntos del lote con lupa 20x [C2].',
        'Verificar si superó los 21 días desde la última aplicación preventiva [C3].',
        'Coordinar mezcla rotacional (triazol + estrobilurina/carboxamida) con asesor técnico [C4].',
      ],
      materials: 'Lupa 20x, EPP completo, boquillas de cono hueco, agua regulada pH 5.5–6.5.',
      precautions: 'Evitar pulverizar con viento >10 km/h o radiación extrema de mediodía.',
      tone: 'warning',
      verifiedByHuman: true,
      citations: [
        {
          id: 'C1',
          claim: 'Incidencia inicial del 8%, humedad foliar >85% y 22 °C nocturnos',
          verbatimQuote:
            'El muestreo basal arrojó un 8% de foliolos con lesiones tras 48 h con humedad >85% y mínimas de 22 °C.',
          sourceLocation: 'Pág. 3–4, Sec. 2.1',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C2',
          claim: 'Inspección en 5 puntos del envés basal con lupa 20x',
          verbatimQuote:
            'Inspeccionar el envés de foliolos del tercio inferior en 5 puntos del lote empleando lupa de 20x.',
          sourceLocation: 'Pág. 7, Protocolo de Monitoreo',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C3',
          claim: 'Ventana de 21 días desde la última aplicación preventiva',
          verbatimQuote:
            'La bitácora del productor registra la última pulverización preventiva 21 días antes de la presente inspección.',
          sourceLocation: 'Pág. 6, Historial de Lote',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C4',
          claim: 'Rotación triazol + estrobilurina o carboxamida con asesor',
          verbatimQuote:
            'Rotar mezclas formuladas de triazol + estrobilurina o carboxamida bajo prescripción agronómica.',
          sourceLocation: 'Manual CIAT Santa Cruz, Sec. 4.2',
          sourceLabel: 'Manual CIAT Santa Cruz',
        },
      ],
    },
    {
      id: 'card-es-2',
      cardType: 'Calibración y aplicación',
      title: 'Cobertura en tercio inferior del dosel',
      summary: 'La esporulación ocurre en el envés de las hojas bajas, donde la penetración de gota es crítica [C1].',
      steps: [
        'Calibrar presión y caudal para lograr 40–50 gotas/cm² en tercio medio-bajo [C1].',
        'Utilizar volumen de 120–150 L/ha con coadyuvante antideriva en mañanas frescas [C2].',
        'Colocar tarjetas hidrosensibles en el estrato inferior para validar cobertura [C2].',
      ],
      materials: 'Tarjetas hidrosensibles, probeta de calibración, coadyuvante agrícola.',
      precautions: 'Limpiar filtros y picos tras la jornada; respetar período de carencia pre-cosecha.',
      tone: 'info',
      verifiedByHuman: false,
      citations: [
        {
          id: 'C1',
          claim: 'Meta de cobertura 40–50 gotas/cm² en tercio medio-bajo',
          verbatimQuote:
            'Para alcanzar el envés del estrato inferior se requiere una cobertura mínima de 40 a 50 gotas/cm².',
          sourceLocation: 'Pág. 7, Sec. 4.2',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C2',
          claim: 'Volumen de 120–150 L/ha y verificación con tarjetas hidrosensibles',
          verbatimQuote:
            'Operar entre 120 y 150 L/ha con coadyuvante antideriva y verificar deposición mediante tarjetas hidrosensibles en el estrato bajo.',
          sourceLocation: 'Manual CIAT Santa Cruz, Sec. 4.2',
          sourceLabel: 'Manual CIAT Santa Cruz',
        },
      ],
    },
    {
      id: 'card-es-3',
      cardType: 'Monitoreo continuo',
      title: 'Calendario de revisión cada 48 horas',
      summary: 'Seguimiento de focos en bordes húmedos y cabeceras cercanas a cortinas rompevientos [C1].',
      steps: [
        'Marcar 5 estaciones fijas por lote y registrar % de hojas con pústulas activas [C1].',
        'Verificar evolución climática nocturna (rocío y temperatura ~22 °C) [C2].',
        'Guardar ficha en AgroPocket antes de salir al campo sin cobertura.',
      ],
      materials: 'Planilla de campo o app AgroPocket en modo offline.',
      precautions: 'Desinfectar calzado y ropa al pasar de lotes afectados a lotes sanos.',
      tone: 'primary',
      verifiedByHuman: false,
      citations: [
        {
          id: 'C1',
          claim: '5 estaciones fijas revisadas cada 48 h en bordes húmedos',
          verbatimQuote:
            'Reevaluar el envés de foliolos del tercio inferior en 5 puntos fijos cada 48 horas, priorizando bordes húmedos cercanos a cortinas.',
          sourceLocation: 'Pág. 7, Recomendaciones de Campo',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C2',
          claim: 'Condiciones nocturnas ~22 °C que aceleran esporulación',
          verbatimQuote:
            'Con mínimas nocturnas cercanas a 22 °C y rocío persistente, el ciclo de esporulación secundaria se acelera.',
          sourceLocation: 'Pág. 4, Registro Climático',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
      ],
    },
  ],
};

export const INITIAL_ANALYSIS_EN: AnalysisResult = {
  ...INITIAL_ANALYSIS_ES,
  crop: 'Soybean',
  analysisType: 'Plant health and pests',
  title: 'Soybean rust control (Summer Season)',
  tags: [
    { label: 'Pathogen: Phakopsora pachyrhizi', tone: 'danger' },
    { label: 'Soybean R3–R4 • Montero', tone: 'primary' },
    { label: 'Leaf wetness >85% (48 h)', tone: 'info' },
  ],
  executiveSummary:
    'The report indicates predisposing conditions for Asian soybean rust (Phakopsora pachyrhizi) in R3-R4 soybean plots in Montero [C1]. Early lesions were identified in the lower canopy with leaf wetness above 85% for two consecutive days [C2].',
  summaryCitations: [
    {
      id: 'C1',
      claim: 'R3–R4 soybean in Montero under predisposing rust conditions',
      verbatimQuote:
        'Evaluated plots in Montero municipality at R3-R4 phenological stage show predisposing conditions for Phakopsora pachyrhizi.',
      sourceLocation: 'P. 2, Technical Summary',
      sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
    },
    {
      id: 'C2',
      claim: 'Early lower-canopy lesions and >85% leaf wetness for 48 hours',
      verbatimQuote:
        'Early pustules were recorded in the lower third canopy following 48 consecutive hours of leaf wetness above 85%.',
      sourceLocation: 'P. 3, Section 2.1',
      sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
    },
  ],
  findings: [
    {
      metric: '8%',
      text: 'Initial foliar incidence of 8% on basal leaves (p. 3).',
      tone: 'warning',
      verbatimQuote:
        'Basal leaf sampling showed 8% of lower-third leaflets presenting early uredinial lesions.',
      sourceLocation: 'P. 3, Table 1',
    },
    {
      metric: '22 °C',
      text: 'Average night temperature of 22 °C favorable for sporulation (p. 4).',
      tone: 'info',
      verbatimQuote:
        'Nighttime lows averaged 22 °C over the last two days, within the optimal range for uredospore germination.',
      sourceLocation: 'P. 4, Weather Log',
    },
    {
      metric: '21 d',
      text: 'Last preventive spray applied 21 days ago (p. 6).',
      tone: 'primary',
      verbatimQuote:
        'Grower spray log records the last preventive fungicide pass 21 days prior to inspection.',
      sourceLocation: 'P. 6, Plot History',
    },
  ],
  riskLevel: 'Moderate-high risk',
  preliminaryDiagnosis:
    'Moderate-to-high spread risk if morning dew persists. Requires visual confirmation with a 20x hand lens in the field before intervention.',
  recommendations: [
    {
      tag: 'Every 48 h',
      title: 'Targeted 5-point scouting',
      description: 'Inspect underside of lower-canopy leaves every 48 hours at plot edges and center.',
      tone: 'primary',
      verbatimQuote:
        'Re-inspect the underside of lower-third leaflets at 5 fixed points every 48 hours, prioritizing borders and low areas.',
      sourceLocation: 'P. 7, Field Recommendations',
    },
    {
      tag: 'CIAT Guide',
      title: 'Active ingredient rotation',
      description: 'Consult local agronomist on triazole + strobilurin or carboxamide mix per CIAT guide.',
      tone: 'info',
      verbatimQuote:
        'To curb fungal resistance, rotate formulated triazole + strobilurin or carboxamide mixtures under agronomic prescription.',
      sourceLocation: 'CIAT Santa Cruz Manual, Sec. 4.2',
    },
  ],
  sources: [
    { title: 'Informe_Roya_Soya_Montero_2026.pdf — P. 3–6', badge: 'Uploaded document', tone: 'info' },
    { title: 'Integrated Soybean Management Manual — CIAT Santa Cruz (Section 4.2)', badge: 'Expert reviewed', tone: 'primary' },
  ],
  actionSheet: {
    title: 'Quick Action Sheet: Soybean Rust',
    problem: 'Early Asian soybean rust incidence (8%) in R3-R4 soybean under high humidity [C1].',
    action: 'Confirm pustules with 20x lens and coordinate technical spraying with hollow-cone nozzles [C2].',
    materials: '20x hand lens, personal protective equipment (PPE), calibrated sprayer, clean water (pH 5.5–6.5).',
    precautions: 'Do not spray with winds above 10 km/h or peak sun hours. Observe pre-harvest interval.',
    citations: [
      {
        id: 'C1',
        claim: '8% early incidence in R3–R4 soybean',
        verbatimQuote:
          'Basal leaf sampling showed 8% of lower-third leaflets presenting early uredinial lesions in R3-R4 soybean.',
        sourceLocation: 'P. 3, Table 1',
        sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
      },
      {
        id: 'C2',
        claim: '20x lens confirmation and hollow-cone nozzle application',
        verbatimQuote:
          'Confirm active pustules with a 20x hand lens before spraying through hollow-cone nozzles.',
        sourceLocation: 'P. 7, Sec. 4.1',
        sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
      },
    ],
  },
  cards: [
    {
      id: 'card-en-1',
      cardType: 'Quick Action',
      title: 'Immediate R3–R4 Rust Protocol',
      summary: '8% initial lower-canopy incidence under >85% RH and 22 °C nights [C1].',
      steps: [
        'Inspect underside of lower leaves at 5 points across the plot with a 20x lens [C2].',
        'Verify whether 21 days have passed since the last preventive fungicide pass [C3].',
        'Coordinate rotational mix (triazole + strobilurin/carboxamide) with an agronomist [C4].',
      ],
      materials: '20x hand lens, full PPE, hollow-cone nozzles, clean buffered water (pH 5.5–6.5).',
      precautions: 'Avoid spraying in winds >10 km/h or harsh midday sun.',
      tone: 'warning',
      verifiedByHuman: true,
      citations: [
        {
          id: 'C1',
          claim: '8% incidence, >85% wetness, 22 °C nights',
          verbatimQuote:
            'Basal leaf sampling showed 8% leaflets with lesions after 48 h >85% leaf wetness and 22 °C lows.',
          sourceLocation: 'P. 3–4, Sec. 2.1',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C2',
          claim: '5-point lower-canopy inspection with 20x hand lens',
          verbatimQuote:
            'Inspect the underside of lower-third leaflets at 5 plot points using a 20x hand lens.',
          sourceLocation: 'P. 7, Scouting Protocol',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C3',
          claim: '21 days elapsed since prior preventive spray',
          verbatimQuote:
            'Grower spray log records the last preventive fungicide pass 21 days prior to inspection.',
          sourceLocation: 'P. 6, Plot History',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C4',
          claim: 'Triazole + strobilurin or carboxamide rotation',
          verbatimQuote:
            'Rotate formulated triazole + strobilurin or carboxamide mixtures under agronomic prescription.',
          sourceLocation: 'CIAT Santa Cruz Manual, Sec. 4.2',
          sourceLabel: 'CIAT Santa Cruz Manual',
        },
      ],
    },
    {
      id: 'card-en-2',
      cardType: 'Calibration',
      title: 'Lower Canopy Droplet Penetration',
      summary: 'Sporulation starts on lower shaded leaves where spray coverage is critical [C1].',
      steps: [
        'Calibrate pressure and flow for 40–50 droplets/cm² in the lower-mid canopy [C1].',
        'Use 120–150 L/ha carrier volume with anti-drift adjuvant in cool morning hours [C2].',
        'Verify coverage using water-sensitive cards at lower leaf height [C2].',
      ],
      materials: 'Water-sensitive cards, calibration cylinder, anti-drift adjuvant.',
      precautions: 'Flush filters and tips daily; observe pre-harvest interval.',
      tone: 'info',
      verifiedByHuman: false,
      citations: [
        {
          id: 'C1',
          claim: '40–50 droplets/cm² target coverage in lower canopy',
          verbatimQuote:
            'Reaching the lower-canopy underside requires a minimum coverage density of 40 to 50 droplets/cm².',
          sourceLocation: 'P. 7, Sec. 4.2',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C2',
          claim: '120–150 L/ha carrier volume and water-sensitive cards',
          verbatimQuote:
            'Apply 120–150 L/ha with anti-drift adjuvant and confirm deposition with water-sensitive cards in the lower stratum.',
          sourceLocation: 'CIAT Santa Cruz Manual, Sec. 4.2',
          sourceLabel: 'CIAT Santa Cruz Manual',
        },
      ],
    },
    {
      id: 'card-en-3',
      cardType: 'Scouting Schedule',
      title: '48-Hour Field Inspection Loop',
      summary: 'Track humid headlands and edges near windbreaks [C1].',
      steps: [
        'Mark 5 fixed scouting stations and record % of leaves with active pustules [C1].',
        'Log confirmed outbreaks in Regional Alerts if incidence exceeds 15% [C2].',
        'Save sheet to AgroPocket before entering zero-signal zones.',
      ],
      materials: 'Field scouting log or AgroPocket offline app.',
      precautions: 'Sanitize boots and gear when moving from affected to healthy plots.',
      tone: 'primary',
      verifiedByHuman: false,
      citations: [
        {
          id: 'C1',
          claim: '5 fixed stations every 48 h near windbreak borders',
          verbatimQuote:
            'Re-inspect lower-third leaflets at 5 fixed points every 48 hours, prioritizing humid borders near windbreaks.',
          sourceLocation: 'P. 7, Field Recommendations',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
        {
          id: 'C2',
          claim: 'Escalate alert when active pustule incidence reaches 15%',
          verbatimQuote:
            'Plots exceeding 15% active pustule incidence warrant immediate regional escalation.',
          sourceLocation: 'P. 8, Alert Criteria',
          sourceLabel: 'Informe_Roya_Soya_Montero_2026.pdf',
        },
      ],
    },
  ],
};

const INITIAL_COMPACTION_ANALYSIS: AnalysisResult = {
  id: 'ANL-2026-079',
  createdAt: '2026-11-26T16:40:00.000Z',
  crop: 'Soya',
  analysisType: 'Manejo de suelos y fertilización',
  municipality: 'Montero',
  fileName: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
  fileSizeLabel: 'PDF • 3.6 MB',
  inputKind: 'file',
  groundingMode: 'notebook_strict',
  title: 'Compactación subsuperficial en suelos franco-arenosos',
  tags: [
    { label: 'Resistencia >2.4 MPa (12–18 cm)', tone: 'warning' },
    { label: 'Soya / Brachiaria • Montero', tone: 'primary' },
    { label: 'Siembra directa', tone: 'info' },
  ],
  executiveSummary:
    'El informe de penetrometría muestra una capa compactada entre 12 y 18 cm de profundidad en cabeceras de lote [C1]. Se recomienda manejo biológico con cobertura de brachiaria y control de tráfico en zonas húmedas [C2].',
  summaryCitations: [
    {
      id: 'C1',
      claim: 'Capa compactada entre 12 y 18 cm en cabeceras',
      verbatimQuote:
        'Las curvas de penetrometría evidencian un estrato endurecido entre 12 y 18 cm de profundidad concentrado en cabeceras.',
      sourceLocation: 'Pág. 2, Perfil de Penetrometría',
      sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
    },
    {
      id: 'C2',
      claim: 'Cobertura de brachiaria y restricción de tráfico húmedo',
      verbatimQuote:
        'Priorizar descompactación biológica con Brachiaria ruziziensis y evitar ingreso de maquinaria con humedad >80% CC.',
      sourceLocation: 'Pág. 7, Plan de Recuperación',
      sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
    },
  ],
  findings: [
    {
      metric: '2.6 MPa',
      text: 'Resistencia mecánica pico detectada a 15 cm en cabeceras de tráfico pesado.',
      tone: 'warning',
      verbatimQuote: 'El valor máximo registrado alcanzó 2,6 MPa a 15 cm en huellas de tolva.',
      sourceLocation: 'Pág. 3, Tabla 2',
    },
    {
      metric: '18 cm',
      text: 'Profundidad máxima de enraizamiento efectivo observado en calicata.',
      tone: 'info',
      verbatimQuote: 'En calicata testigo, la masa radicular principal se detuvo a los 18 cm con desvío lateral.',
      sourceLocation: 'Pág. 4, Calicata 1',
    },
    {
      metric: '4.2 t/ha',
      text: 'Meta mínima de rastrojo seco requerida para recuperar estructura superficial.',
      tone: 'primary',
      verbatimQuote: 'Mantener al menos 4,2 t/ha de materia seca superficial para amortiguar presión de rodado.',
      sourceLocation: 'Pág. 6, Indicadores de Cobertura',
    },
  ],
  riskLevel: 'Riesgo moderado',
  riskTone: 'warning',
  preliminaryDiagnosis:
    'Compactación moderada inducida por tránsito húmedo de maquinaria. La rotación con raíces pivotantes y cobertura densa mejora la porosidad sin invertir el perfil.',
  recommendations: [
    {
      tag: 'Cobertura',
      title: 'Consorcio con Brachiaria ruziziensis',
      description: 'Sembrar cobertura post-cosecha para generar bioporos continuos hasta 40 cm.',
      tone: 'primary',
      verbatimQuote:
        'Implantar Brachiaria ruziziensis post-cosecha para desarrollar bioporos verticales hasta los 40 cm.',
      sourceLocation: 'Pág. 7, Sec. 5.1',
    },
    {
      tag: 'Tráfico',
      title: 'Control de tránsito en cabeceras',
      description: 'Evitar ingreso de tolvas y pulverizadoras con humedad superior al 80% de capacidad de campo.',
      tone: 'info',
      verbatimQuote:
        'Restringir tránsito pesado en cabeceras cuando la humedad edáfica supere el 80% de capacidad de campo.',
      sourceLocation: 'Pág. 8, Sec. 5.3',
    },
  ],
  sources: [
    { title: 'Evaluacion_Compactacion_Suelos_Montero.pdf — Pág. 1–8', badge: 'Documento subido', tone: 'info' },
    { title: 'Boletín Técnico de Conservación de Suelos — Norte Integrado', badge: 'Validado por experto', tone: 'primary' },
  ],
  actionSheet: {
    title: 'Ficha Técnica: Descompactación Biológica con Cobertura',
    problem: 'Capa compactada a 12–18 cm (>2.4 MPa) con encharcamiento superficial [C1].',
    action: 'Implantar cobertura densa de brachiaria y restringir tránsito en cabeceras húmedas [C2].',
    materials: 'Penetrómetro o varilla de campo, semilla certificada de Brachiaria (8–10 kg/ha).',
    precautions: 'No subsolar en suelo saturado para evitar efecto espejo en profundidad.',
    citations: [
      {
        id: 'C1',
        claim: 'Capa compactada 12–18 cm (>2.4 MPa)',
        verbatimQuote:
          'Resistencias superiores a 2,4 MPa entre 12 y 18 cm redujeron la infiltración en cabeceras.',
        sourceLocation: 'Pág. 2–3, Sec. 2',
        sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
      },
      {
        id: 'C2',
        claim: 'Cobertura de Brachiaria (8–10 kg/ha) y control de tránsito',
        verbatimQuote:
          'Sembrar 8–10 kg/ha de Brachiaria ruziziensis y restringir tolvas en cabeceras húmedas.',
        sourceLocation: 'Pág. 7–8, Sec. 5',
        sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
      },
    ],
  },
  cards: [
    {
      id: 'card-079-1',
      cardType: 'Diagnóstico de suelo',
      title: 'Verificación rápida con varilla en cabeceras',
      summary: 'Identificar la profundidad exacta del pie de arado antes de decidir labranza [C1].',
      steps: [
        'Hacer 6 mediciones con varilla o penetrómetro en cabeceras y centro del lote [C1].',
        'Realizar una minicalicata de 30 cm para observar si las raíces crecen en "L" [C2].',
        'Delimitar exclusivamente las franjas que superan 2.4 MPa para manejo diferenciado [C1].',
      ],
      materials: 'Pala recta, cinta métrica, varilla graduada o penetrómetro.',
      precautions: 'Evaluar siempre con humedad cercana a capacidad de campo para no falsear lectura.',
      tone: 'warning',
      verifiedByHuman: true,
      citations: [
        {
          id: 'C1',
          claim: '6 mediciones con penetrómetro y umbral >2.4 MPa',
          verbatimQuote:
            'Efectuar 6 lecturas comparativas en cabecera y centro; las zonas sobre 2,4 MPa requieren corrección dirigida.',
          sourceLocation: 'Pág. 3, Metodología',
          sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
        },
        {
          id: 'C2',
          claim: 'Minicalicata de 30 cm para detectar raíces en "L"',
          verbatimQuote:
            'Abrir una minicalicata de 30 cm para confirmar crecimiento lateral en "L" sobre la capa compactada.',
          sourceLocation: 'Pág. 4, Calicata 1',
          sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
        },
      ],
    },
    {
      id: 'card-079-2',
      cardType: 'Recuperación biológica',
      title: 'Establecimiento de cobertura con Brachiaria',
      summary: 'Uso de raíces agresivas para recuperar infiltración y estructura sin remover rastrojo [C1].',
      steps: [
        'Sembrar 8–10 kg/ha de semilla pura viable tras la cosecha de verano [C1].',
        'Mantener desarrollo vegetativo mínimo de 60 días antes de desecación [C2].',
        'Acumular >4 t/ha de biomasa seca como colchón protector para la siguiente siembra [C2].',
      ],
      materials: 'Semilla certificada, sembradora regulada o al voleo incorporado superficial.',
      precautions: 'Respetar período entre desecación y siembra de soya (21–30 días) para evitar alelopatía.',
      tone: 'primary',
      verifiedByHuman: false,
      citations: [
        {
          id: 'C1',
          claim: 'Dosis 8–10 kg/ha de semilla pura viable post-cosecha',
          verbatimQuote:
            'Sembrar 8–10 kg/ha de semilla certificada de Brachiaria ruziziensis inmediatamente tras la cosecha.',
          sourceLocation: 'Pág. 7, Sec. 5.1',
          sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
        },
        {
          id: 'C2',
          claim: 'Ciclo de 60 días y >4 t/ha de biomasa seca',
          verbatimQuote:
            'Permitir al menos 60 días de crecimiento para superar las 4,2 t/ha de rastrojo seco antes de la desecación.',
          sourceLocation: 'Pág. 6–7, Indicadores',
          sourceLabel: 'Evaluacion_Compactacion_Suelos_Montero.pdf',
        },
      ],
    },
  ],
};

const INITIAL_POCKET_ARCHIVES: OfflineAnalysisArchive[] = [
  {
    id: 'arch-ANL-2026-084',
    analysisId: INITIAL_ANALYSIS_ES.id,
    savedAt: '29 nov 2026, 08:15',
    sizeMb: 2.4,
    syncStatus: 'ready',
    analysis: INITIAL_ANALYSIS_ES,
  },
  {
    id: 'arch-ANL-2026-079',
    analysisId: INITIAL_COMPACTION_ANALYSIS.id,
    savedAt: '26 nov 2026, 16:40',
    sizeMb: 1.8,
    syncStatus: 'ready',
    analysis: INITIAL_COMPACTION_ANALYSIS,
  },
];

const INITIAL_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    category: 'soya',
    author: 'Carlos Mendoza',
    avatarUrl: ASSET_URLS.avatarCarlos,
    initials: 'CM',
    municipality: 'Montero',
    date_es: 'Hoy, 07:40',
    date_en: 'Today, 07:40',
    title_es: 'Resultados de cobertura con brachiaria antes de siembra de soya',
    title_en: 'Brachiaria cover crop results before soybean planting',
    body_es:
      'Compartimos fotos de nuestra parcela en Montero tras 45 días de desecación. Mejoró notablemente la retención de humedad durante el veranillo.',
    body_en:
      'Sharing photos from our Montero plot 45 days after desiccation. Moisture retention improved noticeably during the dry spell.',
    imageUrl: ASSET_URLS.communitySoyField,
    imageAlt_es: 'Parcela de soya en Montero',
    imageAlt_en: 'Soybean plot in Montero',
    upvotes: 18,
    upvotedByMe: false,
    savedToPocket: false,
    replies: [
      {
        id: 'rep-1',
        author: 'Ing. Elena Rojas',
        avatarUrl: ASSET_URLS.avatarElena,
        isExpert: true,
        text_es:
          'Excelente manejo de rastrojo. En suelos franco-arenosos de Montero, mantener >4 t/ha de materia seca reduce la temperatura superficial del suelo hasta en 4 °C.',
        text_en:
          'Great residue management. In sandy-loam soils around Montero, keeping >4 t/ha of dry matter lowers surface soil temperature by up to 4 °C.',
        date_es: 'Hoy, 08:05',
        date_en: 'Today, 08:05',
      },
    ],
  },
  {
    id: 'post-2',
    category: 'maiz',
    author: 'Mateo Ribera',
    initials: 'MR',
    municipality: 'Warnes',
    date_es: '28 nov 2026',
    date_en: 'Nov 28, 2026',
    title_es: 'Control biológico de gusano cogollero con Bacillus thuringiensis',
    title_en: 'Biological control of fall armyworm with Bacillus thuringiensis',
    body_es:
      '¿Alguien aplicó Bt en horario nocturno en lotes de maíz híbrido? Busco referencias de eficacia en estadíos L1-L2.',
    body_en:
      'Has anyone applied Bt at night on hybrid corn plots? Looking for efficacy notes on L1-L2 instars.',
    upvotes: 12,
    upvotedByMe: false,
    savedToPocket: false,
    replies: [
      {
        id: 'rep-2',
        author: 'Rosa Justiniano',
        initials: 'RJ',
        isExpert: false,
        text_es:
          'En San Julián aplicamos entre las 19:00 y 22:00 con 200 L/ha de agua regulada a pH 6.0; logramos muy buen control en L1.',
        text_en:
          'In San Julián we sprayed between 7:00 PM and 10:00 PM with 200 L/ha water buffered to pH 6.0; very solid control on L1.',
        date_es: '28 nov 2026',
        date_en: 'Nov 28, 2026',
      },
    ],
  },
  {
    id: 'post-3',
    category: 'arroz',
    author: 'Kenji Takahashi',
    initials: 'KT',
    municipality: 'Okinawa Uno',
    date_es: '27 nov 2026',
    date_en: 'Nov 27, 2026',
    title_es: 'Experiencia con nivelación láser en parcelas de arroz bajo riego',
    title_en: 'Experience with laser leveling in irrigated rice plots',
    body_es:
      'Redujimos el consumo de agua en un 22% y logramos una germinación uniforme en melgas de 4 hectáreas tras nivelación láser.',
    body_en:
      'We reduced water usage by 22% and achieved uniform emergence across 4-hectare basins after laser leveling.',
    upvotes: 24,
    upvotedByMe: false,
    savedToPocket: true,
    replies: [],
  },
  {
    id: 'post-4',
    category: 'ganaderia',
    author: 'Lucía Vaca Díez',
    initials: 'LV',
    municipality: 'Yapacaní',
    date_es: '26 nov 2026',
    date_en: 'Nov 26, 2026',
    title_es: 'Suplementación mineral en época de lluvias para ganado bovino',
    title_en: 'Mineral supplementation during rainy season for cattle',
    body_es:
      'Compartimos nuestra mezcla de fósforo y sal mineral protegida en saleros techados para evitar pérdidas por lluvia en potreros bajos.',
    body_en:
      'Sharing our phosphorus and mineral salt mix protected in roofed troughs to prevent rain losses in low paddocks.',
    upvotes: 16,
    upvotedByMe: false,
    savedToPocket: false,
    replies: [],
  },
];

const INITIAL_ALERTS: RegionalAlert[] = [
  {
    id: 'alert-1',
    severity: 'crit',
    municipality: 'Cuatro Cañadas',
    muniIdx: 10,
    date_es: '29 nov 2026',
    date_en: 'Nov 29, 2026',
    title_es: 'Brote temprano de roya asiática en soya (R3–R4)',
    title_en: 'Early Asian soybean rust outbreak (R3–R4)',
    desc_es:
      'Presencia de pústulas de Phakopsora pachyrhizi en el tercio inferior (8–12% de incidencia foliar) tras 72 horas de lluvia continua y humedad relativa >85%. Riesgo de avance rápido hacia el tercio medio si no se interviene.',
    desc_en:
      'Phakopsora pachyrhizi pustules detected in lower canopy (8–12% leaf incidence) following 72 hours of continuous rainfall and >85% relative humidity. High risk of rapid upward spread without intervention.',
    confirmations: 6,
    category_es: 'Enfermedad de cultivo',
    category_en: 'Crop disease',
    author: 'Ing. Elena Rojas',
    authorRole_es: 'Agrónoma fitosanitaria • Zona Este',
    authorRole_en: 'Phytosanitary Agronomist • East Zone',
    source_es: 'Muestreo en 5 puntos de parcela (Lote 4B) + registro pluviométrico local',
    source_en: '5-point plot scouting (Block 4B) + local rain gauge telemetry',
    verificationMethod_es: 'Verificado con lupa 20x de campo y fotografía de envés foliar',
    verificationMethod_en: 'Verified with 20x field hand lens and abaxial leaf photo',
    verificationStatus: 'verified_field',
    affectedCrop_es: 'Soya (R3–R4)',
    affectedCrop_en: 'Soybean (R3–R4)',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-2',
    severity: 'caut',
    municipality: 'Montero',
    muniIdx: 22,
    date_es: '28 nov 2026',
    date_en: 'Nov 28, 2026',
    title_es: 'Incidencia de gusano cogollero (Spodoptera frugiperda) en maíz',
    title_en: 'Fall armyworm (Spodoptera frugiperda) incidence in corn',
    desc_es:
      'Daño foliar grado 3 en escala Davis observado en el 18% de plantas evaluadas en lotes jóvenes V4–V6, con larvas activas L1–L2 en cogollo durante horario matutino.',
    desc_en:
      'Davis scale grade-3 foliar damage observed in 18% of scouted plants across V4–V6 plots, with active L1–L2 larvae inside whorls during morning hours.',
    confirmations: 5,
    category_es: 'Brote de plagas',
    category_en: 'Pest outbreak',
    author: 'Mateo Ribera',
    authorRole_es: 'Productor maicero • Norte Integrado',
    authorRole_en: 'Corn Grower • Integrated North',
    source_es: 'Recorrido en zigzag de 100 plantas por lote + trampa de feromona',
    source_en: '100-plant zigzag scouting walk + pheromone trap count',
    verificationMethod_es: 'Corroborado por 5 productores vecinos y conteo de larvas L1–L2',
    verificationMethod_en: 'Corroborated by 5 neighboring growers & L1–L2 larval count',
    verificationStatus: 'community_corroborated',
    affectedCrop_es: 'Maíz (V4–V6)',
    affectedCrop_en: 'Corn (V4–V6)',
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'alert-3',
    severity: 'info',
    municipality: 'Yapacaní',
    muniIdx: 55,
    date_es: '27 nov 2026',
    date_en: 'Nov 27, 2026',
    title_es: 'Exceso hídrico en potreros bajos de brachiaria',
    title_en: 'Excess surface water in low-lying brachiaria paddocks',
    desc_es:
      'Anegamiento parcial de 3 a 5 cm en zonas bajas tras acumularse 68 mm de lluvia en 48 h. Se recomienda rotar carga animal a potreros altos para evitar pisoteo y pudrición radicular.',
    desc_en:
      'Partial 3–5 cm standing water in low paddocks after 68 mm rainfall in 48 h. Rotating cattle to upper paddocks is advised to prevent pugging and root rot.',
    confirmations: 3,
    category_es: 'Riesgo climático',
    category_en: 'Weather risk',
    author: 'Lucía Vaca Díez',
    authorRole_es: 'Productora ganadera • Yapacaní',
    authorRole_en: 'Livestock Producer • Yapacaní',
    source_es: 'Aforo visual de potrero + pluviómetro manual de finca',
    source_en: 'Visual paddock inspection + farm manual rain gauge',
    verificationMethod_es: 'Reporte preliminar — pendiente evaluación técnica de drenaje',
    verificationMethod_en: 'Preliminary report — pending technical drainage review',
    verificationStatus: 'preliminary',
    affectedCrop_es: 'Ganadería / Brachiaria',
    affectedCrop_en: 'Livestock / Brachiaria',
    createdAt: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
  },
];

const INITIAL_POCKET_GUIDES: AgroPocketGuide[] = [
  {
    id: 'guide-1',
    categoryLabel_es: 'Soya',
    categoryLabel_en: 'Soybean',
    tone: 'primary',
    title_es: 'Manejo integrado de plagas en soya',
    title_en: 'Integrated pest management in soybean',
    updated_es: 'Actualizado: 28 nov 2026',
    updated_en: 'Updated: Nov 28, 2026',
    sizeMb: 2.4,
    syncStatus: 'ready',
    content_es:
      'Guía práctica para monitoreo semanal de chinches, orugas defoliadoras y roya asiática en variedades de ciclo medio en Santa Cruz.',
    content_en:
      'Field guide for weekly scouting of stink bugs, defoliating caterpillars, and Asian rust in medium-cycle soybean varieties in Santa Cruz.',
    sections: [
      {
        heading_es: 'Umbrales de acción (Estadio R1–R5)',
        heading_en: 'Action thresholds (R1–R5 Stage)',
        body_es: 'Defoliación: intervenir al superar 15% en fase reproductiva. Chinches: 2 individuos por metro lineal de surco con paño de golpeo.',
        body_en: 'Defoliation: intervene above 15% during reproductive stages. Stink bugs: 2 insects per linear meter using beat sheet.',
      },
      {
        heading_es: 'Calibración de boquillas',
        heading_en: 'Nozzle calibration',
        body_es: 'Usar gota media-fina (200–250 µm) con volumen de 120–150 L/ha y coadyuvante antideriva cuando la HR supere el 60%.',
        body_en: 'Use medium-fine droplets (200–250 µm) at 120–150 L/ha spray volume with anti-drift adjuvant when RH exceeds 60%.',
      },
    ],
  },
  {
    id: 'guide-2',
    categoryLabel_es: 'Ganadería',
    categoryLabel_en: 'Livestock',
    tone: 'warning',
    title_es: 'Sanidad preventiva en ganado bovino',
    title_en: 'Preventive health in beef cattle',
    updated_es: 'Actualizado: 24 nov 2026',
    updated_en: 'Updated: Nov 24, 2026',
    sizeMb: 3.1,
    syncStatus: 'ready',
    content_es:
      'Calendario sanitario 2026 para hatos de Yapacaní y Montero: vacunación contra fiebre aftosa, rabia bovina y desparasitación estratégica.',
    content_en:
      '2026 health calendar for Yapacaní and Montero herds: foot-and-mouth vaccination, bovine rabies, and strategic deworming.',
    sections: [
      {
        heading_es: 'Manejo de potreros húmedos',
        heading_en: 'Wet paddock management',
        body_es: 'Rotar ganado hacia áreas altas durante lluvias intensas para prevenir pododermatitis y reducir carga parasitaria.',
        body_en: 'Rotate cattle toward elevated paddocks during heavy rains to prevent foot rot and reduce parasite load.',
      },
    ],
  },
  {
    id: 'guide-3',
    categoryLabel_es: 'IA',
    categoryLabel_en: 'AI',
    tone: 'info',
    title_es: 'Ficha de acción rápida: Roya en soya',
    title_en: 'Quick action sheet: Soybean rust',
    updated_es: 'Guardado hoy',
    updated_en: 'Saved today',
    sizeMb: 0.8,
    syncStatus: 'pending',
    content_es:
      'Incidencia inicial de roya asiática (8%) en soya R3-R4 bajo alta humedad. Confirmar pústulas con lupa 20x y coordinar aplicación técnica con boquilla de cono hueco.',
    content_en:
      'Early Asian soybean rust incidence (8%) in R3-R4 soybean under high humidity. Confirm pustules with 20x lens and coordinate technical spraying with hollow-cone nozzles.',
    sections: [
      {
        heading_es: 'Materiales requeridos',
        heading_en: 'Required materials',
        body_es: 'Lupa 20x, equipo de protección personal (EPP), pulverizador calibrado, agua limpia (pH 5.5–6.5).',
        body_en: '20x hand lens, personal protective equipment (PPE), calibrated sprayer, clean water (pH 5.5–6.5).',
      },
      {
        heading_es: 'Precauciones',
        heading_en: 'Precautions',
        body_es: 'No aplicar con vientos mayores a 10 km/h ni en horas de máxima insolación. Respetar período de carencia.',
        body_en: 'Do not spray with winds above 10 km/h or peak sun hours. Observe pre-harvest interval.',
      },
    ],
  },
];

const REGIONAL_UPDATE_GUIDES: AgroPocketGuide[] = [
  {
    id: 'guide-upd-1',
    categoryLabel_es: 'Suelos',
    categoryLabel_en: 'Soils',
    tone: 'primary',
    title_es: 'Corrección de acidez y encalado en Norte Integrado',
    title_en: 'Soil acidity correction and liming in Norte Integrado',
    updated_es: 'Sincronizado hoy',
    updated_en: 'Synced today',
    sizeMb: 1.5,
    syncStatus: 'ready',
    content_es:
      'Recomendación CIAT Santa Cruz para elevar saturación de bases >60% con cal dolomítica 60 días antes de la siembra de verano.',
    content_en:
      'CIAT Santa Cruz guideline to raise base saturation >60% using dolomitic lime 60 days prior to summer planting.',
    sections: [
      {
        heading_es: 'Dosis orientativa',
        heading_en: 'Indicative rate',
        body_es: 'Aplicar 1.5 a 2.5 t/ha según análisis de aluminio intercambiable y textura franco-arenosa.',
        body_en: 'Apply 1.5 to 2.5 t/ha based on exchangeable aluminum test and sandy-loam texture.',
      },
    ],
  },
  {
    id: 'guide-upd-2',
    categoryLabel_es: 'Maíz',
    categoryLabel_en: 'Corn',
    tone: 'warning',
    title_es: 'Umbrales de control de Dalbulus maidis (chicharrita)',
    title_en: 'Control thresholds for corn leafhopper (Dalbulus maidis)',
    updated_es: 'Sincronizado hoy',
    updated_en: 'Synced today',
    sizeMb: 1.2,
    syncStatus: 'ready',
    content_es:
      'Monitoreo temprano desde emergencia hasta V6 para reducir incidencia de achaparramiento en híbridos de Santa Cruz.',
    content_en:
      'Early scouting from emergence through V6 to curb corn stunt complex in Santa Cruz hybrids.',
    sections: [
      {
        heading_es: 'Acción preventiva',
        heading_en: 'Preventive action',
        body_es: 'Eliminar maíz guacho 20 días antes de siembra y usar tratamiento de semilla registrado.',
        body_en: 'Eliminate volunteer corn 20 days before planting and apply registered seed treatment.',
      },
    ],
  },
];

const INITIAL_POCKET_QUERIES: AgroPocketQuery[] = [
  {
    id: 'q-1',
    title_es: 'Deficiencia de nitrógeno en soya (Montero)',
    title_en: 'Nitrogen deficiency in soybean (Montero)',
    detail_es:
      'Revisar nodulación activa (interior rosado en raíces). Si hay menos de 15 nódulos efectivos por planta en V4, evaluar compactación o pH ácido.',
    detail_en:
      'Inspect active nodulation (pink interior in root nodules). If fewer than 15 effective nodules per plant at V4, check soil compaction or low pH.',
    tone: 'info',
  },
  {
    id: 'q-2',
    title_es: 'Dosis de fertilizante en maíz V4',
    title_en: 'Fertilizer rate in V4 corn',
    detail_es:
      'Aplicar reabono nitrogenado (urea 100–120 kg/ha o equivalente) en V4–V6 con humedad adecuada del suelo para minimizar volatilización.',
    detail_en:
      'Side-dress nitrogen (100–120 kg/ha urea or equivalent) at V4–V6 with adequate soil moisture to minimize volatilization.',
    tone: 'info',
  },
];

const INITIAL_POCKET_DIAGS: AgroPocketDiag[] = [
  {
    id: 'd-1',
    code: 'ANL-2026-084',
    title_es: 'ANL-2026-084: Roya asiática (preliminar)',
    title_en: 'ANL-2026-084: Asian rust (preliminary)',
    detail_es:
      'Riesgo moderado-alto en lote de soya R3-R4 (Montero). Incidencia basal 8% con 22 °C nocturnos y >85% HR. Confirmar con lupa 20x.',
    detail_en:
      'Moderate-high risk in R3-R4 soybean plot (Montero). 8% basal incidence with 22 °C nights and >85% RH. Confirm with 20x hand lens.',
    tone: 'warning',
  },
  {
    id: 'd-2',
    code: 'ANL-2026-079',
    title_es: 'ANL-2026-079: Compactación de suelo',
    title_en: 'ANL-2026-079: Soil compaction',
    detail_es:
      'Capa compactada detectada entre 12 y 18 cm en cabecera de parcela. Se recomienda cobertura con brachiaria o escarificado localizado.',
    detail_en:
      'Compacted layer detected between 12–18 cm at field headlands. Brachiaria cover crop or targeted subsoiling recommended.',
    tone: 'primary',
  },
];

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    category: 'alert',
    severity: 'crit',
    title_es: 'Alerta fitosanitaria crítica en Cuatro Cañadas',
    title_en: 'Critical phytosanitary alert in Cuatro Cañadas',
    text_es:
      'Brote temprano de roya asiática en soya (R3–R4) con 8–12% de incidencia basal tras lluvias continuas.',
    text_en:
      'Early Asian soybean rust outbreak (R3–R4) with 8–12% lower-canopy incidence after sustained rain.',
    time_es: 'Hace 25 min',
    time_en: '25 min ago',
    targetRoute: 'alerts',
    unread: true,
    author: 'Ing. Elena Rojas',
    source_es: 'Muestreo en 5 puntos de parcela (Lote 4B)',
    source_en: '5-point plot scouting (Block 4B)',
    verification_es: 'Verificado con lupa 20x y fotografía foliar',
    verification_en: 'Verified via 20x hand lens & leaf photo',
    municipality: 'Cuatro Cañadas',
    alertId: 'alert-1',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-2',
    category: 'community',
    severity: 'info',
    title_es: 'Validación técnica en el foro público',
    title_en: 'Technical validation in public forum',
    text_es:
      'Ing. Elena Rojas comentó en la publicación sobre cobertura con brachiaria antes de siembra en Montero.',
    text_en:
      'Eng. Elena Rojas replied to the post on brachiaria cover crop management prior to soybean planting in Montero.',
    time_es: 'Hace 2 h',
    time_en: '2 h ago',
    targetRoute: 'community',
    unread: true,
    author: 'Ing. Elena Rojas',
    source_es: 'Foro público Agro4Life • Soya',
    source_en: 'Agro4Life Public Forum • Soybean',
    verification_es: 'Especialista verificada en plataforma',
    verification_en: 'Platform-verified specialist',
    municipality: 'Montero',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-3',
    category: 'system',
    severity: 'caut',
    title_es: 'Actualizaciones regionales disponibles para AgroPocket',
    title_en: 'Regional updates available for AgroPocket',
    text_es:
      'Hay 2 fichas técnicas nuevas (acidez de suelo y chicharrita del maíz) listas para sincronizar en tu almacenamiento offline de 200 MB.',
    text_en:
      '2 new field guides (soil acidity and corn leafhopper) are ready to sync to your 200 MB offline storage.',
    time_es: 'Hace 3 h',
    time_en: '3 h ago',
    targetRoute: 'agropocket',
    unread: true,
    author: 'Sistema AgroPocket',
    source_es: 'Repositorio técnico regional Santa Cruz',
    source_en: 'Santa Cruz regional technical repository',
    verification_es: 'Paquete firmado • Verificación de integridad OK',
    verification_en: 'Signed bundle • Integrity check OK',
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'notif-4',
    category: 'analysis',
    severity: 'ok',
    title_es: 'Análisis ANL-2026-084 archivado con citas directas',
    title_en: 'Analysis ANL-2026-084 archived with direct citations',
    text_es:
      'El diagnóstico de soya en Montero fue resumido con citas textuales de la fuente y guardado para consulta offline.',
    text_en:
      'Montero soybean diagnosis summarized with verbatim source citations and archived for offline access.',
    time_es: 'Hoy, 07:10',
    time_en: 'Today, 07:10',
    targetRoute: 'analysis',
    unread: false,
    author: 'Motor IA Notebook',
    source_es: 'Informe_Monitoreo_Soya_Montero.pdf',
    source_en: 'Informe_Monitoreo_Soya_Montero.pdf',
    verification_es: 'Citas textuales enlazadas al documento original',
    verification_en: 'Verbatim quotes linked to source document',
    municipality: 'Montero',
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  },
];

const INITIAL_DIAGNOSES: QuickDiagnosisResult[] = [
  {
    id: 'DX-2026-101',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    crop: 'Soya',
    municipality: 'San Julián',
    voiceTranscript:
      'Tengo manchas amarillas y los bordes secos en mi soya en San Julián, sobre todo en las hojas de más abajo después de las lluvias.',
    dialectNotes:
      '"Manchas amarillas y bordes secos" en hojas inferiores corresponde a clorosis marginal y necrosis apical; también requiere descartar pústulas iniciales en el envés.',
    photoSummary:
      'Ejemplo de referencia (San Julián): hojas basales con amarillamiento desde las puntas y bordes secos de aspecto quemado, sin polvillo blanco harinoso en el haz.',
    diagnosisTitle:
      'Posible deficiencia de potasio (K) tras lavado de suelo (descartando roya en envés)',
    confidenceLevel: 'alta',
    urgencyLevel: 'precaucion',
    simpleExplanation:
      'Cuando llueve fuerte en suelos franco-arenosos de San Julián, el potasio se lava hacia abajo y la planta saca nutrientes de las hojas viejas para alimentar los brotes nuevos. Por eso las hojas de abajo se ponen amarillas en las orillas y parecen quemadas en los bordes.',
    manualMatches: [
      {
        institution: 'CIPCA',
        manualTitle:
          'Cartilla Agroecológica de Suelos, Nutrición y Síntomas Foliares en Agricultura Familiar',
        sectionRef: 'Sección 3.1 • Deficiencia de Potasio (K)',
        excerpt:
          'Se manifiesta primero en las hojas más viejas como amarillamiento que empieza en las puntas y avanza por los bordes, secándose y tomando aspecto de "hoja quemada" en las orillas.',
        relevance:
          'Coincide exactamente con la descripción hablada ("manchas amarillas y los bordes secos") en suelos lavados de San Julián.',
      },
      {
        institution: 'ANAPO',
        manualTitle:
          'Manual de Identificación y Manejo de Enfermedades de la Soya (Santa Cruz)',
        sectionRef: 'Cap. 1 • Diagnóstico diferencial con Roya Asiática',
        excerpt:
          'La roya asiática inicia con pequeños puntos amarillentos en el haz y pústulas café-marrón en el envés de las hojas del tercio inferior tras lluvias continuas.',
        relevance:
          'Se contrasta para descartar roya asiática: si al voltear la hoja no hay pústulas ni polvillo marrón en el envés, el problema es nutricional y no fúngico.',
      },
    ],
    immediateActions: [
      'Voltea 10 hojas amarillas de la parte baja y revísalas por debajo con lupa o buena luz para confirmar que NO haya puntitos café o polvillo (roya).',
      'Revisa si el agua queda estancada en surcos o bajos; si hay encharcamiento, abre pequeños desagües superficiales.',
      'Toma una muestra compuesta de suelo (0–20 cm) al finalizar la campaña para ajustar potasio antes de la próxima siembra.',
    ],
    materialsNeeded: 'Lupa de mano (10x–20x), pala o barreno para revisar humedad del suelo y libreta de campo.',
    precautions:
      'No apliques fungicidas ni urea al azar sin confirmar si hay pústulas en el envés; aplicar productos innecesarios aumenta tus costos.',
    whenToCallTechnician:
      'Llama de inmediato a un técnico de ANAPO, CIPCA o tu cooperativa si al voltear la hoja ves puntitos marrón oscuro que sueltan polvillo, o si el amarillamiento sube rápido al tercio medio.',
    savedToPocket: false,
  },
];

interface AppContextValue {
  route: AppRoute;
  navigate: (r: AppRoute) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  connectivity: ConnectivityState;
  setConnectivity: (c: ConnectivityState) => void;
  toggleConnectivity: () => void;
  syncOffline: () => void;
  lastSyncLabel: string;
  availableUpdates: number;
  isAuthenticated: boolean;
  user: UserProfile;
  registerAccount: (input: {
    name: string;
    email: string;
    password: string;
    municipality: string;
    cropsText: string;
    avatarFile?: File | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginAccount: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAccount: () => Promise<void>;
  uploadForumImage: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  updateUser: (patch: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;
  analyses: AnalysisResult[];
  activeAnalysisId: string;
  setActiveAnalysisId: (id: string) => void;
  addAnalysis: (analysis: AnalysisResult) => void;
  updateAnalysis: (id: string, patch: Partial<AnalysisResult>) => void;
  diagnoses: QuickDiagnosisResult[];
  addDiagnosis: (diag: QuickDiagnosisResult) => void;
  saveDiagnosisToPocket: (diag: QuickDiagnosisResult) => { ok: boolean; reason?: 'quota_exceeded' };
  posts: CommunityPost[];
  refreshPosts: () => Promise<void>;
  toggleUpvote: (postId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleCommentLike: (postId: string, commentId: string) => Promise<{ ok: boolean; error?: string }>;
  sharePost: (postId: string) => Promise<{ ok: boolean; shareUrl?: string; shares?: number; error?: string }>;
  toggleSavePost: (postId: string) => void;
  addPost: (input: {
    category: CommunityPost['category'];
    title: string;
    body: string;
    imageUrl?: string;
    attachedAnalysisId?: string;
    attachedAnalysisTitle?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  deletePost: (postId: string) => Promise<{ ok: boolean; error?: string }>;
  addReply: (postId: string, text: string, parentCommentId?: string | null) => Promise<{ ok: boolean; error?: string }>;
  focusedPostId: string | null;
  setFocusedPostId: (id: string | null) => void;
  alerts: RegionalAlert[];
  addAlert: (input: {
    category: 'plagas' | 'enfermedad' | 'ganaderia' | 'clima';
    municipality: string;
    description: string;
    author?: string;
    source?: string;
    verificationMethod?: string;
    affectedCrop?: string;
    isFieldVerified?: boolean;
  }) => void;
  confirmAlert: (alertId: string) => void;
  munis: SantaCruzMuni[];
  focusedMuniIdx: number | null;
  setFocusedMuniIdx: (idx: number | null) => void;
  pocketGuides: AgroPocketGuide[];
  pocketQueries: AgroPocketQuery[];
  pocketDiags: AgroPocketDiag[];
  pocketArchives: OfflineAnalysisArchive[];
  selectedGuideId: string | null;
  setSelectedGuideId: (id: string | null) => void;
  selectedArchiveId: string | null;
  setSelectedArchiveId: (id: string | null) => void;
  saveActionSheetToPocket: (analysis: AnalysisResult) => void;
  saveCardToPocket: (card: AdaptedCard, analysis: AnalysisResult) => void;
  saveAllCardsToPocket: (analysis: AnalysisResult) => number;
  saveAnalysisToPocketArchive: (analysis: AnalysisResult) => { ok: boolean; reason?: 'quota_exceeded' };
  removePocketArchive: (id: string) => void;
  addCustomPocketGuide: (guide: Omit<AgroPocketGuide, 'id'>) => void;
  addPocketQuery: (q: Omit<AgroPocketQuery, 'id'>) => void;
  removePocketGuide: (id: string) => void;
  clearOfflineCache: () => void;
  restoreSampleCache: () => void;
  storageLimitMb: number;
  storageUsedMb: number;
  storageBreakdown: { guidesMb: number; archivesMb: number; imagesMb: number; queriesMb: number };
  notifications: AppNotification[];
  markNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  dismissNotification: (id: string) => void;
  restoreNotifications: () => void;
  clearNotifications: () => void;
  addNotification: (input: Omit<AppNotification, 'id' | 'unread'>) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  authMode: 'login' | 'register' | 'forgot';
  setAuthMode: (m: 'login' | 'register' | 'forgot') => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'agro4life_state_v1';
export const POCKET_STORAGE_LIMIT_MB = 200;

function getUserPocketKey(email: string): string {
  const normalized = (email || 'guest@agro4life.bo').toLowerCase().trim();
  return `agro4life_pocket_${normalized}`;
}

function estimateArchiveSizeMb(analysis: AnalysisResult): number {
  const bytes = JSON.stringify(analysis).length;
  const cardFactor = (analysis.cards?.length || 1) * 0.45;
  const mediaFactor =
    analysis.inputKind === 'file' ? 0.8 : analysis.inputKind === 'audio' ? 0.6 : 0.3;
  return Number(Math.min(12.5, Math.max(0.8, 0.7 + cardFactor + mediaFactor + bytes / 6000)).toFixed(1));
}

function formatNowShort(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `29 nov 2026, ${hh}:${mm}`;
}

function routeFromHash(): AppRoute {
  const hash = window.location.hash.replace('#', '').split('?')[0];
  const valid: AppRoute[] = [
    'landing',
    'auth',
    'dashboard',
    'diagnosis',
    'analysis',
    'community',
    'agropocket',
    'alerts',
    'profile',
  ];
  return valid.includes(hash as AppRoute) ? (hash as AppRoute) : 'landing';
}

function focusedPostFromHash(): string | null {
  const raw = window.location.hash;
  const qIdx = raw.indexOf('?');
  if (qIdx === -1) return null;
  const params = new URLSearchParams(raw.slice(qIdx + 1));
  return params.get('post');
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => routeFromHash());
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('agro4life_lang');
      return saved === 'en' ? 'en' : 'es';
    } catch {
      return 'es';
    }
  });
  const [connectivity, setConnectivity] = useState<ConnectivityState>('connected');
  const [lastSyncLabel, setLastSyncLabel] = useState<string>('29 nov, 07:10');
  const [availableUpdates, setAvailableUpdates] = useState<number>(2);
  // Bearer session token kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [activeAnalysisId, setActiveAnalysisId] = useState<string>('ANL-2026-084');
  const [diagnoses, setDiagnoses] = useState<QuickDiagnosisResult[]>(INITIAL_DIAGNOSES);
  const [posts, setPosts] = useState<CommunityPost[]>(INITIAL_POSTS);
  const [focusedPostId, setFocusedPostId] = useState<string | null>(() => focusedPostFromHash());
  const [alerts, setAlerts] = useState<RegionalAlert[]>(INITIAL_ALERTS);
  const [munis, setMunis] = useState<SantaCruzMuni[]>(INITIAL_SCZ_MUNIS);
  const [focusedMuniIdx, setFocusedMuniIdx] = useState<number | null>(null);
  const [pocketGuides, setPocketGuides] = useState<AgroPocketGuide[]>(INITIAL_POCKET_GUIDES);
  const [pocketQueries, setPocketQueries] = useState<AgroPocketQuery[]>(INITIAL_POCKET_QUERIES);
  const [pocketDiags, setPocketDiags] = useState<AgroPocketDiag[]>(INITIAL_POCKET_DIAGS);
  const [pocketArchives, setPocketArchives] = useState<OfflineAnalysisArchive[]>(INITIAL_POCKET_ARCHIVES);
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [cacheCleared, setCacheCleared] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [activePocketEmail, setActivePocketEmail] = useState<string>(INITIAL_USER.email);

  // Hydrate main state on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      let loadedEmail = INITIAL_USER.email;
      let legacyGuides: AgroPocketGuide[] | null = null;
      let legacyQueries: AgroPocketQuery[] | null = null;
      let legacyDiags: AgroPocketDiag[] | null = null;
      let legacySync: string | null = null;
      let legacyUpdates: number | null = null;
      let legacyCleared: boolean | null = null;

      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.user) {
          setUser(parsed.user);
          loadedEmail = parsed.user.email || INITIAL_USER.email;
        }
        if (Array.isArray(parsed.customAnalyses)) setAnalyses(parsed.customAnalyses);
        if (typeof parsed.activeAnalysisId === 'string') setActiveAnalysisId(parsed.activeAnalysisId);
        if (Array.isArray(parsed.diagnoses) && parsed.diagnoses.length > 0) {
          setDiagnoses(parsed.diagnoses);
        }
        if (Array.isArray(parsed.posts)) setPosts(parsed.posts);
        if (Array.isArray(parsed.alerts)) {
          setAlerts(
            parsed.alerts.map((stored: RegionalAlert) => {
              const seed = INITIAL_ALERTS.find((a) => a.id === stored.id);
              if (!seed) return stored;
              return {
                ...seed,
                ...stored,
                author: stored.author || seed.author,
                authorRole_es: stored.authorRole_es || seed.authorRole_es,
                authorRole_en: stored.authorRole_en || seed.authorRole_en,
                source_es: stored.source_es || seed.source_es,
                source_en: stored.source_en || seed.source_en,
                verificationMethod_es: stored.verificationMethod_es || seed.verificationMethod_es,
                verificationMethod_en: stored.verificationMethod_en || seed.verificationMethod_en,
                verificationStatus: stored.verificationStatus || seed.verificationStatus,
                affectedCrop_es: stored.affectedCrop_es || seed.affectedCrop_es,
                affectedCrop_en: stored.affectedCrop_en || seed.affectedCrop_en,
              };
            })
          );
        }
        if (Array.isArray(parsed.munis)) setMunis(parsed.munis);
        if (Array.isArray(parsed.pocketGuides)) legacyGuides = parsed.pocketGuides;
        if (Array.isArray(parsed.pocketQueries)) legacyQueries = parsed.pocketQueries;
        if (Array.isArray(parsed.pocketDiags)) legacyDiags = parsed.pocketDiags;
        if (typeof parsed.lastSyncLabel === 'string') legacySync = parsed.lastSyncLabel;
        if (typeof parsed.availableUpdates === 'number') legacyUpdates = parsed.availableUpdates;
        if (typeof parsed.cacheCleared === 'boolean') legacyCleared = parsed.cacheCleared;
      }

      // Load per-user AgroPocket storage (200 MB quota per user)
      const pocketRaw = localStorage.getItem(getUserPocketKey(loadedEmail));
      if (pocketRaw) {
        const p = JSON.parse(pocketRaw);
        if (Array.isArray(p.pocketGuides)) setPocketGuides(p.pocketGuides);
        if (Array.isArray(p.pocketQueries)) setPocketQueries(p.pocketQueries);
        if (Array.isArray(p.pocketDiags)) setPocketDiags(p.pocketDiags);
        if (Array.isArray(p.pocketArchives)) setPocketArchives(p.pocketArchives);
        if (typeof p.lastSyncLabel === 'string') setLastSyncLabel(p.lastSyncLabel);
        if (typeof p.availableUpdates === 'number') setAvailableUpdates(p.availableUpdates);
        if (typeof p.cacheCleared === 'boolean') setCacheCleared(p.cacheCleared);
      } else {
        if (legacyGuides) setPocketGuides(legacyGuides);
        if (legacyQueries) setPocketQueries(legacyQueries);
        if (legacyDiags) setPocketDiags(legacyDiags);
        if (legacySync) setLastSyncLabel(legacySync);
        if (legacyUpdates !== null) setAvailableUpdates(legacyUpdates);
        if (legacyCleared !== null) setCacheCleared(legacyCleared);
      }
      setActivePocketEmail(loadedEmail);
    } catch {
      // ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Switch per-user AgroPocket cache cleanly when active user email changes
  useEffect(() => {
    if (!hydrated) return;
    const nextNorm = (user.email || 'guest@agro4life.bo').toLowerCase().trim();
    const prevNorm = activePocketEmail.toLowerCase().trim();
    if (nextNorm === prevNorm) return;

    try {
      const raw = localStorage.getItem(getUserPocketKey(nextNorm));
      if (raw) {
        const p = JSON.parse(raw);
        setPocketGuides(Array.isArray(p.pocketGuides) ? p.pocketGuides : INITIAL_POCKET_GUIDES);
        setPocketQueries(Array.isArray(p.pocketQueries) ? p.pocketQueries : INITIAL_POCKET_QUERIES);
        setPocketDiags(Array.isArray(p.pocketDiags) ? p.pocketDiags : INITIAL_POCKET_DIAGS);
        setPocketArchives(Array.isArray(p.pocketArchives) ? p.pocketArchives : INITIAL_POCKET_ARCHIVES);
        setLastSyncLabel(typeof p.lastSyncLabel === 'string' ? p.lastSyncLabel : '29 nov, 07:10');
        setAvailableUpdates(typeof p.availableUpdates === 'number' ? p.availableUpdates : 2);
        setCacheCleared(Boolean(p.cacheCleared));
      } else {
        setPocketGuides(INITIAL_POCKET_GUIDES);
        setPocketQueries(INITIAL_POCKET_QUERIES);
        setPocketDiags(INITIAL_POCKET_DIAGS);
        setPocketArchives(INITIAL_POCKET_ARCHIVES);
        setLastSyncLabel('29 nov, 07:10');
        setAvailableUpdates(2);
        setCacheCleared(false);
      }
    } catch {
      // ignore
    }
    setActivePocketEmail(user.email);
  }, [user.email, hydrated, activePocketEmail]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user,
          customAnalyses: analyses,
          activeAnalysisId,
          diagnoses,
          posts,
          alerts,
          munis,
        })
      );
      localStorage.setItem(
        getUserPocketKey(user.email),
        JSON.stringify({
          pocketGuides,
          pocketQueries,
          pocketDiags,
          pocketArchives,
          lastSyncLabel,
          availableUpdates,
          cacheCleared,
        })
      );
    } catch {
      // ignore quota error
    }
  }, [
    hydrated,
    user,
    analyses,
    activeAnalysisId,
    diagnoses,
    posts,
    alerts,
    munis,
    pocketGuides,
    pocketQueries,
    pocketDiags,
    pocketArchives,
    lastSyncLabel,
    availableUpdates,
    cacheCleared,
  ]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(routeFromHash());
      const fp = focusedPostFromHash();
      if (fp) setFocusedPostId(fp);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const refreshPosts = async (tokenOverride?: string | null) => {
    const activeTok = tokenOverride !== undefined ? tokenOverride : authToken;
    try {
      const headers: Record<string, string> = {};
      if (activeTok) headers.Authorization = `Bearer ${activeTok}`;
      const resp = await fetch('/api/forum/posts', { headers });
      if (!resp.ok) return;
      const data = await resp.json();
      if (Array.isArray(data.posts)) {
        setPosts(
          data.posts.map((p: CommunityPost) => ({
            ...p,
            savedToPocket: pocketGuides.some((g) => g.id === `guide-post-${p.id}`),
          }))
        );
      }
    } catch {
      // Offline fallback retains cached posts in state
    }
  };

  useEffect(() => {
    if (!hydrated) return;
    void refreshPosts(authToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, authToken]);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem('agro4life_lang', next);
    } catch {
      // ignore
    }
  };

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.location.hash = next === 'landing' ? '' : `#${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addNotification = (input: Omit<AppNotification, 'id' | 'unread'>) => {
    setNotifications((prev) => [
      {
        ...input,
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        unread: true,
        createdAt: input.createdAt || new Date().toISOString(),
        category: input.category || 'system',
        severity: input.severity || 'info',
      },
      ...prev.slice(0, 24),
    ]);
  };

  const toggleConnectivity = () => {
    setConnectivity((prev) => {
      const next = prev === 'offline' ? 'connected' : 'offline';
      addNotification({
        category: 'system',
        severity: next === 'offline' ? 'caut' : 'ok',
        title_es:
          next === 'offline'
            ? 'Modo sin conexión activado'
            : 'Conexión restablecida en tiempo real',
        title_en:
          next === 'offline'
            ? 'Offline field mode enabled'
            : 'Real-time connection restored',
        text_es:
          next === 'offline'
            ? 'Tus fichas guardadas en AgroPocket siguen disponibles localmente. Los nuevos envíos quedarán en espera.'
            : 'El canal regional de alertas y sincronización AgroPocket volvió a estar en línea.',
        text_en:
          next === 'offline'
            ? 'Your saved AgroPocket cards remain accessible locally. New submissions will queue until reconnect.'
            : 'Regional alerts feed and AgroPocket sync are back online.',
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'agropocket',
        author: 'Monitor de Sistema',
        source_es: 'Estado de red del dispositivo',
        source_en: 'Device connectivity monitor',
        verification_es:
          next === 'offline'
            ? 'Almacenamiento local activo (200 MB/usuario)'
            : 'Enlace verificado con servidor regional',
        verification_en:
          next === 'offline'
            ? 'Local cache active (200 MB/user)'
            : 'Verified link with regional server',
      });
      return next;
    });
  };

  const syncOffline = () => {
    setConnectivity('syncing');
    setTimeout(() => {
      setCacheCleared(false);
      setPocketGuides((prev) => {
        const synced = prev.map((g) => ({ ...g, syncStatus: 'ready' as const }));
        if (availableUpdates > 0) {
          const toAdd = REGIONAL_UPDATE_GUIDES.filter(
            (upd) => !synced.some((existing) => existing.id === upd.id)
          );
          return [...toAdd, ...synced];
        }
        return synced;
      });
      setPocketArchives((prev) =>
        prev.map((a) => ({ ...a, syncStatus: 'ready' as const }))
      );
      setAvailableUpdates(0);
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setLastSyncLabel(`29 nov, ${hh}:${mm}`);
      setConnectivity('connected');
      if (user.notifications.technicalGuides) {
        addNotification({
          category: 'sync',
          severity: 'ok',
          title_es: 'Sincronización AgroPocket completada',
          title_en: 'AgroPocket sync completed',
          text_es: 'AgroPocket sincronizado con las últimas guías técnicas y resúmenes offline.',
          text_en: 'AgroPocket synced with the latest technical guides and offline summaries.',
          time_es: 'Ahora mismo',
          time_en: 'Just now',
          targetRoute: 'agropocket',
          author: 'Sistema AgroPocket',
          source_es: `Sincronización local (${hh}:${mm})`,
          source_en: `Local sync (${hh}:${mm})`,
          verification_es: 'Verificación de suma e integridad local completada',
          verification_en: 'Local integrity verification completed',
        });
      }
    }, 750);
  };

  const registerAccount = async (input: {
    name: string;
    email: string;
    password: string;
    municipality: string;
    cropsText: string;
    avatarFile?: File | null;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const formData = new FormData();
      formData.append('name', input.name);
      formData.append('email', input.email);
      formData.append('password', input.password);
      formData.append('municipality', input.municipality);
      formData.append('cropsText', input.cropsText);
      if (input.avatarFile) {
        formData.append('avatar', input.avatarFile);
      }
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'No se pudo crear la cuenta.' };
      }
      setAuthToken(data.token);
      setUser(data.user);
      await refreshPosts(data.token);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: lang === 'en' ? 'Network error during registration.' : 'Error de red al registrar usuario.',
      };
    }
  };

  const loginAccount = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'Credenciales incorrectas.' };
      }
      setAuthToken(data.token);
      setUser(data.user);
      await refreshPosts(data.token);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: lang === 'en' ? 'Network error during login.' : 'Error de red al iniciar sesión.',
      };
    }
  };

  const logoutAccount = async (): Promise<void> => {
    const tok = authToken;
    setAuthToken(null);
    setUser(INITIAL_USER);
    if (tok) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tok}` },
      }).catch(() => {});
    }
    await refreshPosts(null);
  };

  const uploadForumImage = async (
    file: File
  ): Promise<{ ok: boolean; url?: string; error?: string }> => {
    if (!authToken) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Please sign in to upload images.'
            : 'Inicia sesión para subir imágenes.',
      };
    }
    if (file.type.startsWith('video/') || /\.(mp4|mov|webm|avi|mkv|m4v)$/i.test(file.name)) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Videos are not allowed. Only images (JPG, PNG, WEBP, GIF).'
            : 'No se permiten videos. Solo se aceptan imágenes JPG, PNG, WEBP o GIF.',
      };
    }
    try {
      const fd = new FormData();
      fd.append('image', file);
      const resp = await fetch('/api/uploads/image', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: fd,
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'No se pudo subir la imagen.' };
      }
      return { ok: true, url: data.url };
    } catch {
      return {
        ok: false,
        error: lang === 'en' ? 'Network error uploading image.' : 'Error de red al subir la imagen.',
      };
    }
  };

  const updateUser = async (patch: Partial<UserProfile>): Promise<{ ok: boolean; error?: string }> => {
    setUser((prev) => {
      const next = { ...prev, ...patch };
      if (patch.cropsText !== undefined) {
        next.cropsList = patch.cropsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return next;
    });

    if (!authToken) {
      return { ok: true };
    }

    try {
      const resp = await fetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'No se pudo guardar en el servidor.' };
      }
      setUser(data.user);
      await refreshPosts(authToken);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de red al actualizar perfil.' };
    }
  };

  // Compute realistic storage breakdown against the 200 MB per-user quota
  const guidesDeltaMb = pocketGuides.reduce((sum, g) => sum + g.sizeMb, 0);
  const archivesMb = Number(
    pocketArchives.reduce((sum, a) => sum + a.sizeMb, 0).toFixed(1)
  );
  const guidesMb = cacheCleared
    ? Number(guidesDeltaMb.toFixed(1))
    : Math.max(0, Math.round(24 + (guidesDeltaMb - 6.3)));
  const imagesMb = cacheCleared ? 0 : 10;
  const queriesMb = cacheCleared ? 0 : 4;
  const storageUsedMb = Number(
    Math.min(
      POCKET_STORAGE_LIMIT_MB,
      cacheCleared
        ? guidesDeltaMb + archivesMb
        : guidesMb + archivesMb + imagesMb + queriesMb
    ).toFixed(1)
  );

  const saveAnalysisToPocketArchive = (
    analysis: AnalysisResult
  ): { ok: boolean; reason?: 'quota_exceeded' } => {
    const entrySizeMb = estimateArchiveSizeMb(analysis);
    const existing = pocketArchives.find((a) => a.analysisId === analysis.id);
    const delta = existing ? Math.max(0, entrySizeMb - existing.sizeMb) : entrySizeMb;
    if (storageUsedMb + delta > POCKET_STORAGE_LIMIT_MB) {
      addNotification({
        text_es: 'Almacenamiento AgroPocket lleno (200 MB). Libera espacio para guardar nuevos resúmenes.',
        text_en: 'AgroPocket storage full (200 MB). Free up space to save new summaries.',
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'agropocket',
      });
      return { ok: false, reason: 'quota_exceeded' };
    }

    setCacheCleared(false);
    setPocketArchives((prev) => {
      const nextArchive: OfflineAnalysisArchive = {
        id: `arch-${analysis.id}`,
        analysisId: analysis.id,
        savedAt: existing?.savedAt || formatNowShort(),
        sizeMb: entrySizeMb,
        syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
        analysis,
      };
      if (prev.some((a) => a.analysisId === analysis.id)) {
        return prev.map((a) => (a.analysisId === analysis.id ? nextArchive : a));
      }
      return [nextArchive, ...prev];
    });
    return { ok: true };
  };

  const removePocketArchive = (id: string) => {
    setPocketArchives((prev) => prev.filter((a) => a.id !== id));
  };

  const addAnalysis = (analysis: AnalysisResult) => {
    setAnalyses((prev) => [analysis, ...prev]);
    setActiveAnalysisId(analysis.id);
    setPocketDiags((prev) => [
      {
        id: `diag-${analysis.id}`,
        code: analysis.id,
        title_es: `${analysis.id}: ${analysis.title}`,
        title_en: `${analysis.id}: ${analysis.title}`,
        detail_es: analysis.preliminaryDiagnosis,
        detail_en: analysis.preliminaryDiagnosis,
        tone: analysis.riskTone === 'danger' || analysis.riskTone === 'warning' ? 'warning' : 'primary',
      },
      ...prev,
    ]);
    saveAnalysisToPocketArchive(analysis);
    if (user.notifications.technicalGuides) {
      addNotification({
        category: 'analysis',
        severity:
          analysis.riskTone === 'danger'
            ? 'crit'
            : analysis.riskTone === 'warning'
            ? 'caut'
            : 'ok',
        title_es: 'Nuevo análisis IA con citas directas',
        title_en: 'New grounded AI analysis ready',
        text_es: `Resumen y fichas guardados en AgroPocket: ${analysis.title}`,
        text_en: `Summary and cards saved to AgroPocket: ${analysis.title}`,
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'analysis',
        author: user.name,
        source_es: analysis.fileName || 'Entrada directa de campo',
        source_en: analysis.fileName || 'Direct field input',
        verification_es: 'Modo Notebook estricto • Citas directas de la fuente',
        verification_en: 'Strict Notebook grounding • Verbatim source quotes',
        municipality: analysis.municipality,
      });
    }
  };

  const updateAnalysis = (id: string, patch: Partial<AnalysisResult>) => {
    const base = lang === 'en' ? INITIAL_ANALYSIS_EN : INITIAL_ANALYSIS_ES;
    setAnalyses((prev) => {
      const exists = prev.some((a) => a.id === id);
      if (!exists) {
        if (id === base.id) {
          return [{ ...base, ...patch }, ...prev];
        }
        return prev;
      }
      return prev.map((a) => (a.id === id ? { ...a, ...patch } : a));
    });
    setPocketArchives((prev) =>
      prev.map((arch) => {
        if (arch.analysisId !== id) return arch;
        const updatedAnalysis = { ...arch.analysis, ...patch };
        return {
          ...arch,
          sizeMb: estimateArchiveSizeMb(updatedAnalysis),
          syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
          analysis: updatedAnalysis,
        };
      })
    );
  };

  const toggleUpvote = async (postId: string): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Sign in or register to like posts.'
            : 'Inicia sesión o regístrate para dar like.',
      };
    }
    try {
      const resp = await fetch(`/api/forum/posts/${encodeURIComponent(postId)}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await resp.json();
      if (!resp.ok) return { ok: false, error: data.error };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, upvotedByMe: data.liked, upvotes: data.upvotes } : p
        )
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de red.' };
    }
  };

  const toggleCommentLike = async (
    postId: string,
    commentId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Sign in or register to like comments.'
            : 'Inicia sesión o regístrate para dar like a comentarios.',
      };
    }
    try {
      const resp = await fetch(
        `/api/forum/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/like`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      const data = await resp.json();
      if (!resp.ok) return { ok: false, error: data.error };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                replies: p.replies.map((r) =>
                  r.id === commentId
                    ? { ...r, upvotedByMe: data.liked, upvotes: data.upvotes }
                    : r
                ),
              }
            : p
        )
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de red.' };
    }
  };

  const sharePost = async (
    postId: string
  ): Promise<{ ok: boolean; shareUrl?: string; shares?: number; error?: string }> => {
    try {
      const resp = await fetch(`/api/forum/posts/${encodeURIComponent(postId)}/share`, {
        method: 'POST',
      });
      const data = await resp.json();
      if (!resp.ok) return { ok: false, error: data.error };
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, shares: data.shares } : p))
      );
      const shareUrl = `${window.location.origin}${window.location.pathname}${data.shareHash}`;
      return { ok: true, shareUrl, shares: data.shares };
    } catch {
      return { ok: false, error: 'Error al compartir.' };
    }
  };

  const toggleSavePost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    const nextSaved = !target.savedToPocket;
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, savedToPocket: nextSaved } : p)));
    if (nextSaved) {
      setCacheCleared(false);
      setPocketGuides((prev) => {
        const gId = `guide-post-${postId}`;
        if (prev.some((g) => g.id === gId)) return prev;
        return [
          {
            id: gId,
            categoryLabel_es: 'Comunidad',
            categoryLabel_en: 'Community',
            tone: 'primary',
            title_es: target.title_es,
            title_en: target.title_en,
            updated_es: 'Guardado hoy',
            updated_en: 'Saved today',
            sizeMb: 0.6,
            syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
            content_es: `${target.author} (${target.municipality}): ${target.body_es}`,
            content_en: `${target.author} (${target.municipality}): ${target.body_en}`,
          },
          ...prev,
        ];
      });
    } else {
      setPocketGuides((prev) => prev.filter((g) => g.id !== `guide-post-${postId}`));
    }
  };

  const addPost = async (input: {
    category: CommunityPost['category'];
    title: string;
    body: string;
    imageUrl?: string;
    attachedAnalysisId?: string;
    attachedAnalysisTitle?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Please sign in or register to publish in the public forum.'
            : 'Inicia sesión o regístrate para publicar en el foro público.',
      };
    }
    try {
      const resp = await fetch('/api/forum/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(input),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'No se pudo publicar.' };
      }
      if (data.post) {
        setPosts((prev) => [data.post, ...prev]);
        setFocusedPostId(data.post.id);
      } else {
        await refreshPosts(authToken);
      }
      if (user.notifications.communityReplies) {
        addNotification({
          category: 'community',
          severity: 'ok',
          title_es: 'Publicación enviada al foro público',
          title_en: 'Post published to public forum',
          text_es: `Tu tema "${input.title}" ya está visible para productores de ${user.municipality}.`,
          text_en: `Your topic "${input.title}" is now visible to growers in ${user.municipality}.`,
          time_es: 'Ahora mismo',
          time_en: 'Just now',
          targetRoute: 'community',
          author: user.name,
          source_es: `Foro público • ${input.category}`,
          source_en: `Public forum • ${input.category}`,
          verification_es: 'Publicado con cuenta autenticada',
          verification_en: 'Published by authenticated account',
          municipality: user.municipality,
        });
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de red al publicar.' };
    }
  };

  const deletePost = async (postId: string): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) return { ok: false, error: 'No autenticado.' };
    try {
      const resp = await fetch(`/api/forum/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        return { ok: false, error: data.error || 'No se pudo eliminar.' };
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de red.' };
    }
  };

  const addReply = async (
    postId: string,
    text: string,
    parentCommentId?: string | null
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Please sign in or register to comment.'
            : 'Inicia sesión o regístrate para comentar.',
      };
    }
    try {
      const resp = await fetch(`/api/forum/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ text, parentCommentId: parentCommentId || null }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'No se pudo comentar.' };
      }
      if (data.post) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...data.post, savedToPocket: p.savedToPocket } : p
          )
        );
      } else {
        await refreshPosts(authToken);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de red al comentar.' };
    }
  };

  const addAlert = (input: {
    category: 'plagas' | 'enfermedad' | 'ganaderia' | 'clima';
    municipality: string;
    description: string;
    author?: string;
    source?: string;
    verificationMethod?: string;
    affectedCrop?: string;
    isFieldVerified?: boolean;
  }) => {
    const sevMap: Record<typeof input.category, 'crit' | 'caut' | 'info'> = {
      enfermedad: 'crit',
      plagas: 'caut',
      ganaderia: 'caut',
      clima: 'info',
    };
    const catEs: Record<typeof input.category, string> = {
      plagas: 'Brote de plagas',
      enfermedad: 'Enfermedad de cultivo',
      ganaderia: 'Salud ganadera',
      clima: 'Riesgo climático',
    };
    const catEn: Record<typeof input.category, string> = {
      plagas: 'Pest outbreak',
      enfermedad: 'Crop disease',
      ganaderia: 'Livestock health',
      clima: 'Weather risk',
    };

    const idx = munis.findIndex(
      (m) =>
        m.city.toLowerCase() === input.municipality.toLowerCase() ||
        m.name.toLowerCase() === input.municipality.toLowerCase()
    );

    const severity = sevMap[input.category];
    const cleanAuthor = input.author?.trim() || user.name || 'Productor local';
    const cleanSource =
      input.source?.trim() ||
      (lang === 'en'
        ? `Direct field observation in ${input.municipality}`
        : `Observación directa en parcela de ${input.municipality}`);
    const cleanVerification =
      input.verificationMethod?.trim() ||
      (input.isFieldVerified
        ? lang === 'en'
          ? 'Field inspection with visual evidence'
          : 'Inspección directa en campo con registro visual'
        : lang === 'en'
        ? 'Pending agronomic & community confirmation'
        : 'Pendiente de validación agronómica y comunitaria');
    const cleanCrop =
      input.affectedCrop?.trim() ||
      (input.category === 'ganaderia'
        ? lang === 'en'
          ? 'Cattle / Pastures'
          : 'Ganado / Pasturas'
        : user.cropsList[0] || (lang === 'en' ? 'Regional crop' : 'Cultivo regional'));

    const alertId = `alert-${Date.now()}`;
    const createdAt = new Date().toISOString();
    const newAlert: RegionalAlert = {
      id: alertId,
      severity,
      municipality: input.municipality,
      muniIdx: idx >= 0 ? idx : undefined,
      date_es: 'Hoy',
      date_en: 'Today',
      title_es: `${catEs[input.category]} en ${input.municipality}`,
      title_en: `${catEn[input.category]} in ${input.municipality}`,
      desc_es: input.description,
      desc_en: input.description,
      confirmations: 1,
      confirmedByMe: true,
      category_es: catEs[input.category],
      category_en: catEn[input.category],
      author: cleanAuthor,
      authorRole_es: `Reportado desde ${input.municipality}`,
      authorRole_en: `Reported from ${input.municipality}`,
      source_es: cleanSource,
      source_en: cleanSource,
      verificationMethod_es: cleanVerification,
      verificationMethod_en: cleanVerification,
      verificationStatus: input.isFieldVerified ? 'verified_field' : 'preliminary',
      affectedCrop_es: cleanCrop,
      affectedCrop_en: cleanCrop,
      createdAt,
    };
    setAlerts((prev) => [newAlert, ...prev]);

    if (idx >= 0) {
      setFocusedMuniIdx(idx);
      setMunis((prev) =>
        prev.map((m, i) =>
          i === idx
            ? {
                ...m,
                status: severity,
                note_es: input.description.slice(0, 60),
                note_en: input.description.slice(0, 60),
              }
            : m
        )
      );
    }

    if (user.notifications.regionalAlerts) {
      addNotification({
        category: 'alert',
        severity,
        title_es: `${catEs[input.category]} en ${input.municipality}`,
        title_en: `${catEn[input.category]} in ${input.municipality}`,
        text_es: input.description,
        text_en: input.description,
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'alerts',
        author: cleanAuthor,
        source_es: cleanSource,
        source_en: cleanSource,
        verification_es: cleanVerification,
        verification_en: cleanVerification,
        municipality: input.municipality,
        alertId,
        createdAt,
      });
    }
  };

  const confirmAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id !== alertId) return a;
        const next = !a.confirmedByMe;
        const nextCount = Math.max(0, a.confirmations + (next ? 1 : -1));
        const nextStatus =
          a.verificationStatus === 'verified_field'
            ? 'verified_field'
            : nextCount >= 5
            ? 'community_corroborated'
            : 'preliminary';
        return {
          ...a,
          confirmedByMe: next,
          confirmations: nextCount,
          verificationStatus: nextStatus,
        };
      })
    );
  };

  const saveActionSheetToPocket = (analysis: AnalysisResult) => {
    if (storageUsedMb + 0.8 > POCKET_STORAGE_LIMIT_MB) {
      addNotification({
        text_es: 'Espacio AgroPocket insuficiente (límite 200 MB por usuario).',
        text_en: 'Insufficient AgroPocket space (200 MB per-user limit).',
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'agropocket',
      });
      return;
    }
    setCacheCleared(false);
    setPocketGuides((prev) => {
      const gId = `guide-${analysis.id}`;
      if (prev.some((g) => g.id === gId)) return prev;
      const citationsList = (analysis.actionSheet.citations || [])
        .map(
          (c) =>
            `[${c.id}] ${c.claim}\n«${c.verbatimQuote}» (${c.sourceLocation}${
              c.sourceLabel ? ` • ${c.sourceLabel}` : ''
            })`
        )
        .join('\n\n');
      return [
        {
          id: gId,
          categoryLabel_es: 'IA',
          categoryLabel_en: 'AI',
          tone: 'info',
          title_es: analysis.actionSheet.title,
          title_en: analysis.actionSheet.title,
          updated_es: 'Guardado hoy',
          updated_en: 'Saved today',
          sizeMb: 0.8,
          syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
          content_es: analysis.actionSheet.problem + ' ' + analysis.actionSheet.action,
          content_en: analysis.actionSheet.problem + ' ' + analysis.actionSheet.action,
          sections: [
            {
              heading_es: 'Materiales o recursos requeridos',
              heading_en: 'Required materials or resources',
              body_es: analysis.actionSheet.materials,
              body_en: analysis.actionSheet.materials,
            },
            {
              heading_es: 'Precauciones',
              heading_en: 'Precautions',
              body_es: analysis.actionSheet.precautions,
              body_en: analysis.actionSheet.precautions,
            },
            ...(citationsList
              ? [
                  {
                    heading_es: 'Citas directas de la fuente original',
                    heading_en: 'Direct citations from original source',
                    body_es: citationsList,
                    body_en: citationsList,
                  },
                ]
              : []),
          ],
        },
        ...prev,
      ];
    });
  };

  const saveCardToPocket = (card: AdaptedCard, analysis: AnalysisResult) => {
    if (storageUsedMb + 0.6 > POCKET_STORAGE_LIMIT_MB) {
      addNotification({
        text_es: 'Espacio AgroPocket insuficiente (límite 200 MB por usuario).',
        text_en: 'Insufficient AgroPocket space (200 MB per-user limit).',
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'agropocket',
      });
      return;
    }
    setCacheCleared(false);
    const gId = `guide-card-${analysis.id}-${card.id}`;
    setPocketGuides((prev) => {
      if (prev.some((g) => g.id === gId)) return prev;
      const stepsText = card.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
      const citationsText = (card.citations || [])
        .map(
          (c) =>
            `[${c.id}] ${c.claim}\n«${c.verbatimQuote}» (${c.sourceLocation}${
              c.sourceLabel ? ` • ${c.sourceLabel}` : ''
            })`
        )
        .join('\n\n');
      return [
        {
          id: gId,
          categoryLabel_es: card.cardType,
          categoryLabel_en: card.cardType,
          tone: card.tone === 'danger' || card.tone === 'warning' ? 'warning' : card.tone === 'info' ? 'info' : 'primary',
          title_es: card.title,
          title_en: card.title,
          updated_es: `Guardado hoy • ${analysis.municipality}${
            card.verifiedByHuman ? ' • Verificado' : ''
          }`,
          updated_en: `Saved today • ${analysis.municipality}${
            card.verifiedByHuman ? ' • Verified' : ''
          }`,
          sizeMb: 0.6,
          syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
          content_es: card.summary,
          content_en: card.summary,
          sections: [
            {
              heading_es: 'Pasos de ejecución',
              heading_en: 'Action steps',
              body_es: stepsText,
              body_en: stepsText,
            },
            {
              heading_es: 'Materiales y recursos',
              heading_en: 'Materials & resources',
              body_es: card.materials,
              body_en: card.materials,
            },
            {
              heading_es: 'Precauciones',
              heading_en: 'Precautions',
              body_es: card.precautions,
              body_en: card.precautions,
            },
            ...(citationsText
              ? [
                  {
                    heading_es: 'Citas literales de la fuente (Human-in-the-Loop)',
                    heading_en: 'Verbatim source citations (Human-in-the-Loop)',
                    body_es: citationsText,
                    body_en: citationsText,
                  },
                ]
              : []),
          ],
        },
        ...prev,
      ];
    });
  };

  const saveAllCardsToPocket = (analysis: AnalysisResult): number => {
    saveAnalysisToPocketArchive(analysis);
    const cards = analysis.cards || [];
    if (cards.length === 0) {
      saveActionSheetToPocket(analysis);
      return 1;
    }
    let added = 0;
    let runningUsed = storageUsedMb;
    for (const c of cards) {
      if (runningUsed + 0.6 > POCKET_STORAGE_LIMIT_MB) break;
      saveCardToPocket(c, analysis);
      runningUsed += 0.6;
      added += 1;
    }
    return added;
  };

  const addCustomPocketGuide = (guide: Omit<AgroPocketGuide, 'id'>) => {
    if (storageUsedMb + guide.sizeMb > POCKET_STORAGE_LIMIT_MB) {
      addNotification({
        text_es: 'Espacio AgroPocket insuficiente (límite 200 MB por usuario).',
        text_en: 'Insufficient AgroPocket space (200 MB per-user limit).',
        time_es: 'Ahora mismo',
        time_en: 'Just now',
        targetRoute: 'agropocket',
      });
      return;
    }
    setCacheCleared(false);
    setPocketGuides((prev) => [
      { ...guide, id: `guide-custom-${Date.now()}` },
      ...prev,
    ]);
  };

  const addPocketQuery = (q: Omit<AgroPocketQuery, 'id'>) => {
    setPocketQueries((prev) => [{ ...q, id: `q-${Date.now()}` }, ...prev]);
  };

  const removePocketGuide = (id: string) => {
    setPocketGuides((prev) => prev.filter((g) => g.id !== id));
  };

  const clearOfflineCache = () => {
    setCacheCleared(true);
    setPocketGuides([]);
    setPocketArchives([]);
  };

  const restoreSampleCache = () => {
    setCacheCleared(false);
    setPocketGuides(INITIAL_POCKET_GUIDES);
    setPocketArchives(INITIAL_POCKET_ARCHIVES);
  };

  const markNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const restoreNotifications = () => {
    setNotifications(INITIAL_NOTIFICATIONS);
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const addDiagnosis = (diag: QuickDiagnosisResult) => {
    setDiagnoses((prev) => [diag, ...prev.slice(0, 19)]);
    setPocketDiags((prev) => [
      {
        id: `pdiag-${diag.id}`,
        code: diag.id,
        title_es: `${diag.crop} (${diag.municipality}): ${diag.diagnosisTitle}`,
        title_en: `${diag.crop} (${diag.municipality}): ${diag.diagnosisTitle}`,
        detail_es: diag.simpleExplanation,
        detail_en: diag.simpleExplanation,
        tone: diag.urgencyLevel === 'critica' || diag.urgencyLevel === 'precaucion' ? 'warning' : 'primary',
      },
      ...prev,
    ]);
    addNotification({
      category: 'analysis',
      severity:
        diag.urgencyLevel === 'critica'
          ? 'crit'
          : diag.urgencyLevel === 'precaucion'
          ? 'caut'
          : 'ok',
      title_es: `Ficha de Diagnóstico Rápido lista (${diag.municipality})`,
      title_en: `Quick Diagnosis Sheet ready (${diag.municipality})`,
      text_es: `${diag.diagnosisTitle} — Contrastado con cartillas técnicas de ANAPO y CIPCA.`,
      text_en: `${diag.diagnosisTitle} — Cross-checked against ANAPO & CIPCA manuals.`,
      time_es: 'Ahora mismo',
      time_en: 'Just now',
      targetRoute: 'diagnosis',
      author: user.name,
      source_es: diag.manualMatches.map((m) => `${m.institution}: ${m.manualTitle}`).join(' • ') || 'Cartillas ANAPO y CIPCA',
      source_en: diag.manualMatches.map((m) => `${m.institution}: ${m.manualTitle}`).join(' • ') || 'ANAPO & CIPCA manuals',
      verification_es: 'Diagnóstico multimodal (Foto + Voz campesina)',
      verification_en: 'Multimodal diagnosis (Photo + Farmer voice)',
      municipality: diag.municipality,
    });
  };

  const saveDiagnosisToPocket = (
    diag: QuickDiagnosisResult
  ): { ok: boolean; reason?: 'quota_exceeded' } => {
    if (storageUsedMb + 0.7 > POCKET_STORAGE_LIMIT_MB) {
      return { ok: false, reason: 'quota_exceeded' };
    }
    setCacheCleared(false);
    const guideId = `guide-dx-${diag.id}`;
    const actionsText = diag.immediateActions.map((s, i) => `${i + 1}. ${s}`).join('\n');
    const manualsText = diag.manualMatches
      .map((m) => `[${m.institution}] ${m.manualTitle} (${m.sectionRef}): "${m.excerpt}"`)
      .join('\n\n');

    setPocketGuides((prev) => {
      if (prev.some((g) => g.id === guideId)) return prev;
      return [
        {
          id: guideId,
          categoryLabel_es: 'Diagnóstico',
          categoryLabel_en: 'Diagnosis',
          tone: diag.urgencyLevel === 'critica' || diag.urgencyLevel === 'precaucion' ? 'warning' : 'primary',
          title_es: `${diag.diagnosisTitle} (${diag.municipality})`,
          title_en: `${diag.diagnosisTitle} (${diag.municipality})`,
          updated_es: 'Guardado hoy',
          updated_en: 'Saved today',
          sizeMb: 0.7,
          syncStatus: connectivity === 'offline' ? 'pending' : 'ready',
          content_es: diag.simpleExplanation,
          content_en: diag.simpleExplanation,
          sections: [
            {
              heading_es: 'Qué hacer ahora en parcela',
              heading_en: 'Immediate field actions',
              body_es: actionsText,
              body_en: actionsText,
            },
            {
              heading_es: 'Cartillas ANAPO / CIPCA contrastadas',
              heading_en: 'Matched ANAPO / CIPCA manuals',
              body_es: manualsText || 'ANAPO / CIPCA',
              body_en: manualsText || 'ANAPO / CIPCA',
            },
            {
              heading_es: 'Precauciones y cuándo llamar al técnico',
              heading_en: 'Precautions & technician escalation',
              body_es: `${diag.precautions}\n\n${diag.whenToCallTechnician}`,
              body_en: `${diag.precautions}\n\n${diag.whenToCallTechnician}`,
            },
          ],
        },
        ...prev,
      ];
    });
    setDiagnoses((prev) =>
      prev.map((d) => (d.id === diag.id ? { ...d, savedToPocket: true } : d))
    );
    return { ok: true };
  };

  const effectiveDefaultAnalysis = lang === 'en' ? INITIAL_ANALYSIS_EN : INITIAL_ANALYSIS_ES;
  const hasCustomDefault = analyses.some((a) => a.id === effectiveDefaultAnalysis.id);
  const allAnalyses = hasCustomDefault ? analyses : [...analyses, effectiveDefaultAnalysis];

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        lang,
        setLang,
        connectivity,
        setConnectivity,
        toggleConnectivity,
        syncOffline,
        lastSyncLabel,
        availableUpdates,
        isAuthenticated: Boolean(authToken),
        user,
        registerAccount,
        loginAccount,
        logoutAccount,
        uploadForumImage,
        updateUser,
        analyses: allAnalyses,
        activeAnalysisId,
        setActiveAnalysisId,
        addAnalysis,
        updateAnalysis,
        diagnoses,
        addDiagnosis,
        saveDiagnosisToPocket,
        posts,
        refreshPosts: () => refreshPosts(),
        toggleUpvote,
        toggleCommentLike,
        sharePost,
        toggleSavePost,
        addPost,
        deletePost,
        addReply,
        focusedPostId,
        setFocusedPostId,
        alerts,
        addAlert,
        confirmAlert,
        munis,
        focusedMuniIdx,
        setFocusedMuniIdx,
        pocketGuides,
        pocketQueries,
        pocketDiags,
        pocketArchives,
        selectedGuideId,
        setSelectedGuideId,
        selectedArchiveId,
        setSelectedArchiveId,
        saveActionSheetToPocket,
        saveCardToPocket,
        saveAllCardsToPocket,
        saveAnalysisToPocketArchive,
        removePocketArchive,
        addCustomPocketGuide,
        addPocketQuery,
        removePocketGuide,
        clearOfflineCache,
        restoreSampleCache,
        storageLimitMb: POCKET_STORAGE_LIMIT_MB,
        storageUsedMb,
        storageBreakdown: {
          guidesMb: Math.max(0, guidesMb),
          archivesMb: Math.max(0, archivesMb),
          imagesMb,
          queriesMb,
        },
        notifications,
        markNotificationsRead,
        markNotificationRead,
        dismissNotification,
        restoreNotifications,
        clearNotifications,
        addNotification,
        searchQuery,
        setSearchQuery,
        authMode,
        setAuthMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
