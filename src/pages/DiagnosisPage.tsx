import React, { useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { useApp } from '../context/AppContext';
import { QuickDiagnosisResult } from '../types';

function formatTimer(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function downloadDiagnosisTxt(diag: QuickDiagnosisResult, lang: 'es' | 'en') {
  const lines = [
    `AGRO4LIFE — ${lang === 'en' ? 'QUICK FIELD DIAGNOSIS SHEET' : 'FICHA DE DIAGNÓSTICO RÁPIDO'} (${diag.id})`,
    `${lang === 'en' ? 'Crop' : 'Cultivo'}: ${diag.crop} · ${lang === 'en' ? 'Municipality' : 'Municipio'}: ${diag.municipality}`,
    `${lang === 'en' ? 'Diagnosis' : 'Diagnóstico'}: ${diag.diagnosisTitle}`,
    '',
    `${lang === 'en' ? 'VOICE / TEXT SUMMARY' : 'VOZ / DESCRIPCIÓN DEL AGRICULTOR'}:`,
    diag.voiceTranscript,
    '',
    `${lang === 'en' ? 'PHOTO OBSERVATION' : 'OBSERVACIÓN EN FOTO'}:`,
    diag.photoSummary,
    '',
    `${lang === 'en' ? 'PLAIN EXPLANATION' : 'EXPLICACIÓN CLARA'}:`,
    diag.simpleExplanation,
    '',
    `${lang === 'en' ? 'ANAPO & CIPCA MANUAL CONTRAST' : 'CONTRASTE CON CARTILLAS ANAPO Y CIPCA'}:`,
    ...diag.manualMatches.map(
      (m) => `- [${m.institution}] ${m.manualTitle} (${m.sectionRef}): "${m.excerpt}" -> ${m.relevance}`
    ),
    '',
    `${lang === 'en' ? 'IMMEDIATE FIELD STEPS' : 'QUÉ HACER AHORA EN PARCELA'}:`,
    ...diag.immediateActions.map((step, i) => `${i + 1}. ${step}`),
    '',
    `${lang === 'en' ? 'MATERIALS' : 'MATERIALES'}: ${diag.materialsNeeded}`,
    `${lang === 'en' ? 'PRECAUTIONS' : 'PRECAUCIONES'}: ${diag.precautions}`,
    `${lang === 'en' ? 'CALL TECHNICIAN WHEN' : 'CUÁNDO LLAMAR AL TÉCNICO'}: ${diag.whenToCallTechnician}`,
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${diag.id}_${diag.crop}_${diag.municipality}.txt`.replace(/\s+/g, '_');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const RURAL_EXAMPLES_ES = [
  {
    label: 'Soya · San Julián (manchas y bordes secos)',
    crop: 'Soya',
    muni: 'San Julián',
    text: 'Tengo manchas amarillas y los bordes secos en mi soya en San Julián, sobre todo en las hojas de abajo después de la lluvia.',
  },
  {
    label: 'Maíz · Montero (bichito en el cogollo)',
    crop: 'Maíz',
    muni: 'Montero',
    text: 'Hay un bichito comiendo el cogollo de mi maíz tierno en Montero y deja como aserrín húmedo entre las hojas.',
  },
  {
    label: 'Soya · Cuatro Cañadas (polvillo café abajo)',
    crop: 'Soya',
    muni: 'Cuatro Cañadas',
    text: 'Las hojas de abajo de mi soya en Cuatro Cañadas tienen puntitos amarillos arriba y como polvillo café por debajo después de tres días de lluvia.',
  },
];

const RURAL_EXAMPLES_EN = [
  {
    label: 'Soybean · San Julián (yellow spots & dry edges)',
    crop: 'Soybean',
    muni: 'San Julián',
    text: 'I have yellow spots and dry edges on my soybean in San Julián, mostly on the lower leaves after heavy rain.',
  },
  {
    label: 'Corn · Montero (worm inside whorl)',
    crop: 'Corn',
    muni: 'Montero',
    text: 'There is a caterpillar eating the whorl of my young corn in Montero leaving wet sawdust-like frass inside.',
  },
  {
    label: 'Soybean · Cuatro Cañadas (brown dust underneath)',
    crop: 'Soybean',
    muni: 'Cuatro Cañadas',
    text: 'The lower leaves of my soybean in Cuatro Cañadas have tiny yellow specks on top and brown dust underneath after three days of rain.',
  },
];

export const DiagnosisPage: React.FC = () => {
  const {
    lang,
    user,
    munis,
    diagnoses,
    addDiagnosis,
    saveDiagnosisToPocket,
    connectivity,
    navigate,
  } = useApp();

  const [activeDxId, setActiveDxId] = useState<string>(diagnoses[0]?.id || '');
  const activeDx = diagnoses.find((d) => d.id === activeDxId) ?? diagnoses[0];

  // Photo input state
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Voice recording & audio file state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioData, setAudioData] = useState<{
    blob: Blob;
    url: string;
    name: string;
  } | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Spoken/colloquial description + optional context
  const [spokenText, setSpokenText] = useState('');
  const [municipality, setMunicipality] = useState(user.municipality || 'San Julián');
  const [cropHint, setCropHint] = useState('auto');

  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pocketNotice, setPocketNotice] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      if (audioData?.url) URL.revokeObjectURL(audioData.url);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhotoSelect = (file: File) => {
    setErrorMsg(null);
    if (file.type.startsWith('video/') || /\.(mp4|mov|webm|avi|mkv)$/i.test(file.name)) {
      setErrorMsg(
        lang === 'en'
          ? 'Please select an image photo (JPG, PNG, WEBP), not a video.'
          : 'Por favor selecciona una fotografía (JPG, PNG, WEBP), no un video.'
      );
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg(
        lang === 'en'
          ? 'Photo must be under 15 MB.'
          : 'La fotografía debe pesar menos de 15 MB.'
      );
      return;
    }
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
  };

  const handleAudioFileSelect = (file: File) => {
    setMicError(null);
    setErrorMsg(null);
    if (file.size > 20 * 1024 * 1024) {
      setMicError(
        lang === 'en' ? 'Audio file must be under 20 MB.' : 'El audio debe pesar menos de 20 MB.'
      );
      return;
    }
    if (audioData?.url) URL.revokeObjectURL(audioData.url);
    setAudioData({
      blob: file,
      url: URL.createObjectURL(file),
      name: file.name,
    });
  };

  const startRecording = async () => {
    setMicError(null);
    setErrorMsg(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          lang === 'en'
            ? 'Microphone recording is unavailable in this browser. You can upload an audio file or write what you see.'
            : 'El micrófono no está disponible en este navegador. Puedes subir un audio o dictar/escribir tus síntomas abajo.'
        );
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/ogg')
        ? 'audio/ogg'
        : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const finalMime = recorder.mimeType || 'audio/webm';
        const ext = finalMime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(audioChunksRef.current, { type: finalMime });
        if (audioData?.url) URL.revokeObjectURL(audioData.url);
        setAudioData({
          blob,
          url: URL.createObjectURL(blob),
          name: `Voz_campo_${new Date().toISOString().slice(11, 16).replace(':', '-')}.${ext}`,
        });
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err: unknown) {
      setMicError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Could not access microphone. You can upload an audio file or describe symptoms in plain words.'
          : 'No se pudo activar el micrófono. También puedes subir un archivo de audio o escribir con tus palabras.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const clearAudio = () => {
    if (audioData?.url) URL.revokeObjectURL(audioData.url);
    setAudioData(null);
    setRecordSeconds(0);
  };

  const handleRunDiagnosis = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPocketNotice(null);

    if (!photoFile && !audioData && !spokenText.trim()) {
      setErrorMsg(
        lang === 'en'
          ? 'Please take/upload a photo of the leaf, record a voice note, or describe what you see in everyday words.'
          : 'Sube una foto de la hoja, graba una nota de voz o cuéntanos con tus palabras qué notas en tu parcela.'
      );
      return;
    }

    if (connectivity === 'offline') {
      setErrorMsg(
        lang === 'en'
          ? 'You are in offline mode. Switch to connected mode to run multimodal Gemini diagnosis, or review your saved sheets in AgroPocket.'
          : 'Estás en modo sin conexión. Conéctate para ejecutar el diagnóstico multimodal con Gemini, o revisa tus fichas guardadas en AgroPocket.'
      );
      return;
    }

    setIsDiagnosing(true);
    try {
      const formData = new FormData();
      if (photoFile) {
        formData.append('photo', photoFile, photoFile.name);
      }
      if (audioData) {
        formData.append('audio', audioData.blob, audioData.name);
      }
      if (spokenText.trim()) {
        formData.append('spokenText', spokenText.trim());
      }
      formData.append('municipality', municipality);
      formData.append('cropHint', cropHint);
      formData.append('lang', lang);

      const resp = await fetch('/api/diagnose', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(
          data.error ||
            (lang === 'en'
              ? 'Could not generate quick diagnosis.'
              : 'No se pudo generar el diagnóstico rápido.')
        );
      }
      const created = data as QuickDiagnosisResult;
      addDiagnosis(created);
      setActiveDxId(created.id);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Error processing multimodal diagnosis.'
          : 'Error al procesar el diagnóstico multimodal.'
      );
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handleToggleSpeech = (dx: QuickDiagnosisResult) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const stepsText = dx.immediateActions.map((s, idx) => `${idx + 1}. ${s}`).join('. ');
    const fullSpeech = `${dx.diagnosisTitle}. ${dx.simpleExplanation}. ${
      lang === 'en' ? 'Immediate steps:' : 'Qué hacer ahora en tu parcela:'
    } ${stepsText}. ${dx.whenToCallTechnician}`;
    const utter = new SpeechSynthesisUtterance(fullSpeech);
    utter.lang = lang === 'en' ? 'en-US' : 'es-BO';
    utter.rate = 0.95;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleSavePocket = (dx: QuickDiagnosisResult) => {
    const res = saveDiagnosisToPocket(dx);
    if (!res.ok) {
      setPocketNotice(
        lang === 'en'
          ? 'AgroPocket storage full (200 MB limit).'
          : 'Almacenamiento AgroPocket lleno (límite 200 MB).'
      );
      return;
    }
    setPocketNotice(
      lang === 'en'
        ? 'Quick diagnosis sheet saved to AgroPocket for offline field consultation.'
        : 'Ficha de diagnóstico rápido guardada en AgroPocket para consulta sin señal.'
    );
  };

  const examples = lang === 'en' ? RURAL_EXAMPLES_EN : RURAL_EXAMPLES_ES;

  const urgencyMeta = activeDx
    ? activeDx.urgencyLevel === 'critica'
      ? {
          tone: 'bg-danger-container text-on-danger-container border-danger/35',
          icon: 'warning',
          label: lang === 'en' ? 'Priority attention' : 'Atención prioritaria',
        }
      : activeDx.urgencyLevel === 'precaucion'
      ? {
          tone: 'bg-warning-container text-on-warning-container border-warning/35',
          icon: 'pest_control',
          label: lang === 'en' ? 'Caution · Inspect soon' : 'Precaución · Revisar pronto',
        }
      : {
          tone: 'bg-primary-container text-on-primary-container border-primary/25',
          icon: 'visibility',
          label: lang === 'en' ? 'Routine monitoring' : 'Monitoreo preventivo',
        }
    : null;

  return (
    <AppShell
      pageTitle_es="Diagnóstico Multimodal (Foto + Voz)"
      pageTitle_en="Multimodal Field Diagnosis (Photo + Voice)"
      showMobileBottomNav
      headerAction={
        <button
          type="button"
          onClick={() => navigate('agropocket')}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm border border-outline-variant bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-md whitespace-nowrap shrink-0"
        >
          <Icon name="offline_pin" className="text-[18px] text-primary" />
          <span>AgroPocket</span>
        </button>
      }
    >
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Rural-friendly Hero Intro */}
        <section className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
          <div className="max-w-3xl flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 text-label-sm font-label text-primary">
              <span>{lang === 'en' ? 'Field Accessibility' : 'Accesibilidad Rural'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'en'
                  ? 'Computer Vision + Dialectal Voice'
                  : 'Visión por computadora + Voz dialectal'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'en' ? 'ANAPO & CIPCA Manuals' : 'Cartillas ANAPO y CIPCA'}</span>
            </div>
            <h1 className="font-headline text-headline-lg text-on-surface text-balance">
              {lang === 'en'
                ? 'Multimodal Pest & Symptom Diagnosis (Photo + Everyday Voice)'
                : 'Diagnóstico Multimodal de Plagas y Síntomas (Foto + Voz Campesina)'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              {lang === 'en'
                ? 'No technical jargon needed: take a photo of the affected leaf or send a voice note in your own words. AI cross-checks symptoms against ANAPO and CIPCA technical manuals and returns an easy Quick Diagnosis Sheet.'
                : 'No necesitas escribir términos técnicos: saca una foto de la hoja afectada o envía una nota de voz en lenguaje cotidiano. La IA analiza la imagen y el audio, contrasta con las cartillas técnicas de ANAPO y CIPCA, y entrega una Ficha de Diagnóstico Rápido.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('alerts')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm border border-outline-variant bg-surface-subtle hover:bg-surface font-label text-label-md text-on-surface whitespace-nowrap"
            >
              <Icon name="map" className="text-[18px] text-primary" />
              <span>{lang === 'en' ? 'Regional alerts' : 'Ver mapa de alertas'}</span>
            </button>
          </div>
        </section>

        {/* Main 12-Col Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-xl items-start">
          {/* Left Column (5 cols): Photo + Everyday Voice Input */}
          <section className="xl:col-span-5 bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? '1. Send photo & voice' : '1. Envía tu foto y tu voz'}
              </h2>
              <span className="font-label text-label-sm text-on-surface-variant">
                {lang === 'en' ? 'Photo or audio or both' : 'Foto, voz o ambos'}
              </span>
            </div>

            <form onSubmit={handleRunDiagnosis} className="flex flex-col gap-gutter-lg">
              {/* Step A: Leaf / Crop / Pest Photo */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-label text-label-md text-on-surface">
                    {lang === 'en'
                      ? 'Photo of affected leaf, pest, or plot'
                      : 'Fotografía de la hoja, plaga o parcela'}
                  </label>
                  {photoFile && (
                    <button
                      type="button"
                      onClick={clearPhoto}
                      className="font-label text-label-sm text-danger hover:underline whitespace-nowrap"
                    >
                      {lang === 'en' ? 'Remove photo' : 'Quitar foto'}
                    </button>
                  )}
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoSelect(f);
                    e.target.value = '';
                  }}
                />

                {photoPreviewUrl ? (
                  <div className="rounded-md border border-outline-variant overflow-hidden bg-surface-subtle">
                    <img
                      src={photoPreviewUrl}
                      alt={
                        lang === 'en'
                          ? 'Uploaded plant symptom preview'
                          : 'Vista previa de hoja o cultivo afectado'
                      }
                      className="w-full max-h-[240px] object-cover block"
                    />
                    <div className="px-3 py-2 flex items-center justify-between gap-2 bg-surface border-t border-outline-variant">
                      <span className="font-label text-label-sm text-on-surface truncate">
                        {photoFile?.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="font-label text-label-sm text-primary hover:underline whitespace-nowrap shrink-0"
                      >
                        {lang === 'en' ? 'Change photo' : 'Cambiar foto'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) handlePhotoSelect(f);
                    }}
                    onClick={() => photoInputRef.current?.click()}
                    className={`w-full rounded-md border-2 border-dashed p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors min-h-[140px] ${
                      dragOver
                        ? 'border-primary bg-primary-container/35'
                        : 'border-outline-variant bg-surface-subtle hover:border-primary/60'
                    }`}
                  >
                    <span className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                      <Icon name="add_a_photo" className="text-[22px]" />
                    </span>
                    <span className="font-label text-label-md text-on-surface">
                      {lang === 'en'
                        ? 'Take or upload a leaf photo'
                        : 'Sacar foto o elegir imagen'}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {lang === 'en'
                        ? 'Focus close to spots, undersides, or insects (JPG, PNG, WEBP)'
                        : 'Enfoca de cerca las manchas, el envés o el insecto (JPG, PNG, WEBP)'}
                    </span>
                  </button>
                )}
              </div>

              {/* Step B: Rural / Everyday Voice Recording + Text */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-label text-label-md text-on-surface">
                    {lang === 'en'
                      ? 'Voice note in everyday words'
                      : 'Nota de voz en lenguaje cotidiano'}
                  </label>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {lang === 'en' ? 'Dialect friendly' : 'Habla como en campo'}
                  </span>
                </div>

                {/* Big Mic Recorder Controls */}
                <div className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md whitespace-nowrap flex-1"
                      >
                        <Icon name="mic" className="text-[20px]" />
                        <span>
                          {audioData
                            ? lang === 'en'
                              ? 'Record new voice note'
                              : 'Grabar otra nota de voz'
                            : lang === 'en'
                            ? 'Record voice note'
                            : 'Grabar nota de voz'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-sm bg-danger text-white hover:opacity-90 font-label text-label-md whitespace-nowrap flex-1 tabular-nums"
                      >
                        <Icon name="stop_circle" className="text-[20px]" />
                        <span>
                          {lang === 'en'
                            ? `Stop recording (${formatTimer(recordSeconds)})`
                            : `Detener grabación (${formatTimer(recordSeconds)})`}
                        </span>
                      </button>
                    )}

                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleAudioFileSelect(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-sm border border-outline-variant bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm whitespace-nowrap shrink-0"
                    >
                      <Icon name="audio_file" className="text-[18px] text-primary" />
                      <span>{lang === 'en' ? 'Upload audio' : 'Subir audio'}</span>
                    </button>
                  </div>

                  {micError && (
                    <p className="font-label text-label-sm text-danger">{micError}</p>
                  )}

                  {audioData && (
                    <div className="pt-2 border-t border-outline-variant flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-on-surface truncate">
                          {audioData.name}
                        </span>
                        <button
                          type="button"
                          onClick={clearAudio}
                          className="font-label text-label-sm text-danger hover:underline whitespace-nowrap"
                        >
                          {lang === 'en' ? 'Delete audio' : 'Borrar audio'}
                        </button>
                      </div>
                      <audio controls src={audioData.url} className="w-full h-9" />
                    </div>
                  )}
                </div>

                {/* Everyday words text box (for dictation or typing) */}
                <textarea
                  rows={3}
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'Or describe simply: "I have yellow spots and dry edges on my soybean in San Julián"...'
                      : 'O cuéntanos con tus palabras: "tengo manchas amarillas y los bordes secos en mi soya en San Julián"...'
                  }
                  className="w-full px-3 py-2.5 rounded-md border border-outline-variant bg-surface text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />

                {/* Clickable Everyday Field Presets */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {lang === 'en'
                      ? 'Quick field examples to test:'
                      : 'Ejemplos reales de campo para probar:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {examples.map((ex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSpokenText(ex.text);
                          setMunicipality(ex.muni);
                          setCropHint(ex.crop);
                          setErrorMsg(null);
                        }}
                        className="px-2.5 py-1.5 rounded-sm border border-outline-variant bg-surface-subtle hover:border-primary hover:bg-primary-container/40 font-label text-label-sm text-on-surface text-left transition-colors"
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step C: Optional Crop & Municipality */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-2 border-t border-outline-variant">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface">
                    {lang === 'en' ? 'Municipality (Santa Cruz)' : 'Municipio (Santa Cruz)'}
                  </span>
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant bg-surface text-body-md focus:border-primary focus:outline-none"
                  >
                    {munis.map((m) => (
                      <option key={m.city} value={m.city}>
                        {m.city}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface">
                    {lang === 'en' ? 'Crop (optional)' : 'Cultivo (opcional)'}
                  </span>
                  <select
                    value={cropHint}
                    onChange={(e) => setCropHint(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-md border border-outline-variant bg-surface text-body-md focus:border-primary focus:outline-none"
                  >
                    <option value="auto">
                      {lang === 'en' ? 'Auto-detect from photo/voice' : 'Detectar por foto o voz'}
                    </option>
                    <option value="Soya">{lang === 'en' ? 'Soybean' : 'Soya'}</option>
                    <option value="Maíz">{lang === 'en' ? 'Corn' : 'Maíz'}</option>
                    <option value="Arroz">{lang === 'en' ? 'Rice' : 'Arroz'}</option>
                    <option value="Yuca">{lang === 'en' ? 'Cassava' : 'Yuca'}</option>
                    <option value="Caña de azúcar">{lang === 'en' ? 'Sugarcane' : 'Caña de azúcar'}</option>
                    <option value="Ganadería / Pasturas">
                      {lang === 'en' ? 'Livestock / Pastures' : 'Ganadería / Pasturas'}
                    </option>
                  </select>
                </label>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-danger-container text-on-danger-container border border-danger/30 font-label text-label-sm flex items-start gap-2"
                >
                  <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isDiagnosing}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg whitespace-nowrap transition-colors"
              >
                <Icon
                  name={isDiagnosing ? 'hourglass_top' : 'medical_services'}
                  className="text-[20px]"
                />
                <span>
                  {isDiagnosing
                    ? lang === 'en'
                      ? 'Contrasting with ANAPO & CIPCA...'
                      : 'Contrastando con cartillas ANAPO y CIPCA...'
                    : lang === 'en'
                    ? 'Generate Quick Diagnosis Sheet'
                    : 'Obtener Ficha de Diagnóstico Rápido'}
                </span>
              </button>
            </form>
          </section>

          {/* Right Column (7 cols): Ficha de Diagnóstico Rápido */}
          <section className="xl:col-span-7 flex flex-col gap-gutter-lg">
            {activeDx ? (
              <article className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
                {/* Sheet Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {urgencyMeta && (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-label text-label-sm ${urgencyMeta.tone}`}
                        >
                          <Icon name={urgencyMeta.icon} className="text-[14px]" />
                          <span>{urgencyMeta.label}</span>
                        </span>
                      )}
                      <span className="font-label text-label-sm text-on-surface-variant">
                        {activeDx.crop} · {activeDx.municipality} ·{' '}
                        <span className="font-mono tabular-nums">{activeDx.id}</span>
                      </span>
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface text-balance">
                      {activeDx.diagnosisTitle}
                    </h2>
                    <p className="font-label text-label-sm text-primary">
                      {lang === 'en' ? 'Confidence:' : 'Nivel de coincidencia:'}{' '}
                      <span className="capitalize">{activeDx.confidenceLevel}</span>
                    </p>
                  </div>

                  {/* Read Aloud Accessibility Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleSpeech(activeDx)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm border font-label text-label-md whitespace-nowrap shrink-0 transition-colors ${
                      isSpeaking
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-subtle border-outline-variant text-on-surface hover:border-primary'
                    }`}
                  >
                    <Icon
                      name={isSpeaking ? 'volume_off' : 'volume_up'}
                      className="text-[18px]"
                    />
                    <span>
                      {isSpeaking
                        ? lang === 'en'
                          ? 'Stop audio'
                          : 'Detener lectura'
                        : lang === 'en'
                        ? 'Listen aloud'
                        : 'Escuchar ficha'}
                    </span>
                  </button>
                </div>

                {/* What the AI heard & saw */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <div className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 font-label text-label-sm text-primary">
                      <Icon name="record_voice_over" className="text-[16px]" />
                      <span>
                        {lang === 'en'
                          ? 'What you told us (Voice / Text)'
                          : 'Lo que nos contaste (Voz / Texto)'}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface italic">
                      “{activeDx.voiceTranscript}”
                    </p>
                    <p className="font-label text-label-sm text-on-surface-variant mt-1">
                      {activeDx.dialectNotes}
                    </p>
                  </div>

                  <div className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 font-label text-label-sm text-info">
                      <Icon name="photo_camera" className="text-[16px]" />
                      <span>
                        {lang === 'en'
                          ? 'Visual leaf inspection'
                          : 'Lo observado en la fotografía'}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {activeDx.photoSummary}
                    </p>
                  </div>
                </div>

                {/* Plain-language Explanation */}
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en'
                      ? 'Plain explanation for your field'
                      : 'Explicación clara para tu parcela'}
                  </h3>
                  <p className="font-body text-body-lg text-on-surface text-pretty">
                    {activeDx.simpleExplanation}
                  </p>
                </div>

                {/* Contrast against ANAPO & CIPCA Technical Manuals */}
                <div className="flex flex-col gap-gutter-sm pt-2 border-t border-outline-variant">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {lang === 'en'
                        ? 'Cross-checked against ANAPO & CIPCA manuals'
                        : 'Contraste con cartillas técnicas de ANAPO y CIPCA'}
                    </h3>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {activeDx.manualMatches.length}{' '}
                      {lang === 'en' ? 'references' : 'referencias'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    {activeDx.manualMatches.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-gutter-md rounded-md bg-surface-subtle/70 border border-outline-variant flex flex-col gap-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-xs font-label text-label-sm ${
                              m.institution === 'ANAPO'
                                ? 'bg-info-container text-on-info-container'
                                : 'bg-primary-container text-on-primary-container'
                            }`}
                          >
                            {m.institution}
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant">
                            {m.sectionRef}
                          </span>
                        </div>
                        <p className="font-label text-label-md text-on-surface">
                          {m.manualTitle}
                        </p>
                        <p className="font-body text-body-md text-on-surface-variant">
                          “{m.excerpt}”
                        </p>
                        <p className="font-label text-label-sm text-primary">
                          {m.relevance}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Immediate Field Actions */}
                <div className="flex flex-col gap-gutter-sm pt-2 border-t border-outline-variant">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en'
                      ? 'What to check or do right now in the plot'
                      : 'Qué hacer ahora en el lote (paso a paso)'}
                  </h3>
                  <ol className="flex flex-col gap-2">
                    {activeDx.immediateActions.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 p-2.5 rounded-sm bg-surface-subtle border border-outline-variant"
                      >
                        <span className="w-6 h-6 rounded-full bg-primary text-on-primary font-mono text-mono-sm flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="font-body text-body-md text-on-surface">
                          {step}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Materials, Precautions, Technician Escalation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <div className="p-gutter-md rounded-md border border-outline-variant bg-surface">
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {lang === 'en' ? 'Simple tools / materials' : 'Materiales simples'}
                    </p>
                    <p className="font-body text-body-md text-on-surface mt-1">
                      {activeDx.materialsNeeded}
                    </p>
                  </div>
                  <div className="p-gutter-md rounded-md border border-warning/35 bg-warning-container/40">
                    <p className="font-label text-label-sm text-on-warning-container">
                      {lang === 'en' ? 'Precautions' : 'Precauciones'}
                    </p>
                    <p className="font-body text-body-md text-on-warning-container mt-1">
                      {activeDx.precautions}
                    </p>
                  </div>
                </div>

                <div className="p-gutter-md rounded-md border border-info/35 bg-info-container/35 flex items-start gap-2.5">
                  <Icon name="support_agent" className="text-[20px] text-on-info-container shrink-0 mt-0.5" />
                  <div>
                    <p className="font-label text-label-md text-on-info-container">
                      {lang === 'en'
                        ? 'When to call a local technician'
                        : 'Cuándo avisar a un técnico agrónomo'}
                    </p>
                    <p className="font-body text-body-md text-on-surface mt-0.5">
                      {activeDx.whenToCallTechnician}
                    </p>
                  </div>
                </div>

                {pocketNotice && (
                  <div className="p-3 rounded-md bg-primary-container text-on-primary-container font-label text-label-sm">
                    {pocketNotice}
                  </div>
                )}

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSavePocket(activeDx)}
                      className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm font-label text-label-md whitespace-nowrap transition-colors ${
                        activeDx.savedToPocket
                          ? 'bg-primary-container text-on-primary-container border border-primary/30'
                          : 'bg-primary text-on-primary hover:bg-primary-hover'
                      }`}
                    >
                      <Icon name="offline_pin" className="text-[18px]" />
                      <span>
                        {activeDx.savedToPocket
                          ? lang === 'en'
                            ? 'Saved in AgroPocket'
                            : 'Guardado en AgroPocket'
                          : lang === 'en'
                          ? 'Save to AgroPocket'
                          : 'Guardar en AgroPocket'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadDiagnosisTxt(activeDx, lang)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-md text-on-surface whitespace-nowrap"
                    >
                      <Icon name="download" className="text-[18px] text-primary" />
                      <span>{lang === 'en' ? 'Download sheet' : 'Descargar ficha'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('alerts')}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-md text-on-surface whitespace-nowrap"
                  >
                    <Icon name="add_alert" className="text-[18px] text-warning" />
                    <span>
                      {lang === 'en' ? 'Report to regional alerts' : 'Avisar en alertas regionales'}
                    </span>
                  </button>
                </div>
              </article>
            ) : null}

            {/* Recent Quick Diagnoses Switcher */}
            {diagnoses.length > 0 && (
              <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en'
                      ? 'Recent Quick Diagnosis Sheets'
                      : 'Historial reciente de diagnósticos rápidos'}
                  </h3>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {diagnoses.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                  {diagnoses.map((dx) => {
                    const selected = dx.id === activeDx?.id;
                    return (
                      <button
                        key={dx.id}
                        type="button"
                        onClick={() => {
                          setActiveDxId(dx.id);
                          setPocketNotice(null);
                        }}
                        className={`p-3 rounded-md border text-left transition-colors flex flex-col gap-1 ${
                          selected
                            ? 'bg-primary-container/40 border-primary'
                            : 'bg-surface-subtle/60 border-outline-variant hover:border-primary/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className="font-label text-label-sm text-primary">
                            {dx.crop} · {dx.municipality}
                          </span>
                          <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                            {dx.id}
                          </span>
                        </div>
                        <p className="font-label text-label-md text-on-surface line-clamp-1">
                          {dx.diagnosisTitle}
                        </p>
                        <p className="font-label text-label-sm text-on-surface-variant line-clamp-1">
                          “{dx.voiceTranscript}”
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </AppShell>
  );
};
