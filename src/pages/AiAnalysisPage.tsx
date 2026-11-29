import React, { useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { useApp } from '../context/AppContext';
import { AdaptedCard, Tone } from '../types';

function toneChipClass(tone: Tone): string {
  switch (tone) {
    case 'danger':
      return 'bg-danger-container text-on-danger-container';
    case 'warning':
      return 'bg-warning-container text-on-warning-container';
    case 'info':
      return 'bg-info-container text-on-info-container';
    default:
      return 'bg-primary-container text-on-primary-container';
  }
}

function fileIconName(mimeType: string, name: string): string {
  const lower = name.toLowerCase();
  if (mimeType.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/.test(lower)) return 'image';
  if (mimeType.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac|flac)$/.test(lower)) return 'audio_file';
  if (mimeType.startsWith('video/') || /\.(mp4|webm|mov|avi|mkv)$/.test(lower)) return 'video_file';
  if (lower.endsWith('.epub') || lower.endsWith('.docx')) return 'menu_book';
  if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')) return 'article';
  return 'picture_as_pdf';
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type InputTab = 'file' | 'text' | 'audio';

export const AiAnalysisPage: React.FC = () => {
  const {
    lang,
    navigate,
    connectivity,
    analyses,
    activeAnalysisId,
    setActiveAnalysisId,
    addAnalysis,
    updateAnalysis,
    saveActionSheetToPocket,
    saveCardToPocket,
    saveAllCardsToPocket,
    saveAnalysisToPocketArchive,
    pocketGuides,
    pocketArchives,
    setSelectedArchiveId,
    storageUsedMb,
    storageLimitMb,
    addPost,
    munis,
  } = useApp();

  const activeAnalysis =
    analyses.find((a) => a.id === activeAnalysisId) ?? analyses[0];
  const activeArchive = pocketArchives.find((a) => a.analysisId === activeAnalysis.id);

  const [inputTab, setInputTab] = useState<InputTab>('file');
  const [selectedFile, setSelectedFile] = useState<{
    file: File;
    name: string;
    sizeLabel: string;
    mimeType: string;
    previewUrl: string | null;
    textSnippet: string | null;
  } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [pastedText, setPastedText] = useState('');

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<{
    blob: Blob;
    url: string;
    name: string;
  } | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Configuration
  const [crop, setCrop] = useState('Soya');
  const [analysisType, setAnalysisType] = useState('Sanidad vegetal y plagas');
  const [municipality, setMunicipality] = useState('Montero');
  const [cardCount, setCardCount] = useState('3');
  const [contextText, setContextText] = useState('');

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [savedToPocketNotice, setSavedToPocketNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [bulkSavedNotice, setBulkSavedNotice] = useState<string | null>(null);

  // Editing an adapted card & human-in-the-loop citation toggles
  const [editingCard, setEditingCard] = useState<AdaptedCard | null>(null);
  const [collapsedCardCitations, setCollapsedCardCitations] = useState<Record<string, boolean>>({});

  // Follow-up Q&A state
  const [followUpInput, setFollowUpInput] = useState('');
  const [isFollowUpLoading, setIsFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (selectedFile?.previewUrl) URL.revokeObjectURL(selectedFile.previewUrl);
      if (recordedAudio?.url) URL.revokeObjectURL(recordedAudio.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processFile = (file: File) => {
    setErrorMsg(null);
    const maxBytes = 80 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg(
        lang === 'en'
          ? 'File exceeds 80 MB maximum upload limit.'
          : 'El archivo supera el límite máximo de 80 MB.'
      );
      return;
    }

    if (selectedFile?.previewUrl) URL.revokeObjectURL(selectedFile.previewUrl);

    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
    const sizeMb =
      file.size < 1024 * 1024
        ? `${Math.max(1, Math.round(file.size / 1024))} KB`
        : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

    const isMediaPreview =
      file.type.startsWith('image/') ||
      file.type.startsWith('audio/') ||
      file.type.startsWith('video/') ||
      /\.(jpg|jpeg|png|webp|gif|mp3|wav|m4a|ogg|mp4|webm|mov)$/i.test(file.name);

    const previewUrl = isMediaPreview ? URL.createObjectURL(file) : null;

    if (/\.(txt|md|csv|json)$/i.test(file.name) || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setSelectedFile({
          file,
          name: file.name,
          sizeLabel: `${ext} • ${sizeMb}`,
          mimeType: file.type || 'text/plain',
          previewUrl,
          textSnippet: text.slice(0, 320),
        });
      };
      reader.readAsText(file);
    } else {
      setSelectedFile({
        file,
        name: file.name,
        sizeLabel: `${ext} • ${sizeMb}`,
        mimeType: file.type || 'application/octet-stream',
        previewUrl,
        textSnippet: null,
      });
    }
  };

  const startRecording = async () => {
    setMicError(null);
    setErrorMsg(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          lang === 'en'
            ? 'Microphone recording is not supported in this browser.'
            : 'La grabación de micrófono no está soportada en este navegador.'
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
        if (recordedAudio?.url) URL.revokeObjectURL(recordedAudio.url);
        const url = URL.createObjectURL(blob);
        setRecordedAudio({
          blob,
          url,
          name: `Nota_de_voz_${new Date().toISOString().slice(11, 16).replace(':', '-')}.${ext}`,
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
          ? 'Could not access microphone. You can also upload an MP3/WAV audio file.'
          : 'No se pudo acceder al micrófono. También puedes subir un archivo de audio MP3/WAV.'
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

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (connectivity === 'offline') {
      setErrorMsg(
        lang === 'en'
          ? 'You are currently in Offline Field Mode. Connect to run a new multimodal AI analysis.'
          : 'Estás en Modo Campo Offline. Conéctate para ejecutar un nuevo análisis IA multimodal.'
      );
      return;
    }

    const hasFile = inputTab === 'file' && selectedFile !== null;
    const hasAudio = inputTab === 'audio' && recordedAudio !== null;
    const hasText = inputTab === 'text' && pastedText.trim().length > 0;
    const hasContext = contextText.trim().length > 0;

    if (!hasFile && !hasAudio && !hasText && !hasContext) {
      setErrorMsg(
        lang === 'en'
          ? 'Please upload a file (PDF, book, image, audio, video), record a voice note, paste text, or write field context.'
          : 'Por favor sube un archivo (PDF, libro, imagen, audio, video), graba una nota de voz, pega un texto o escribe el contexto de campo.'
      );
      return;
    }

    setIsRunning(true);
    try {
      const formData = new FormData();
      formData.append('crop', crop);
      formData.append('analysisType', analysisType);
      formData.append('municipality', municipality);
      formData.append('context', contextText);
      formData.append('lang', lang);
      formData.append('cardCount', cardCount);
      formData.append('inputKind', inputTab);

      if (hasFile && selectedFile) {
        formData.append('file', selectedFile.file, selectedFile.name);
      } else if (hasAudio && recordedAudio) {
        formData.append('file', recordedAudio.blob, recordedAudio.name);
      }
      if (pastedText.trim()) {
        formData.append('pastedText', pastedText.trim());
      }

      const resp = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Error executing AI analysis');
      }
      addAnalysis(data);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Failed to complete analysis.'
          : 'No se pudo completar el análisis.'
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleFollowUp = async (createCard: boolean) => {
    const q = followUpInput.trim();
    if (!q) return;
    setFollowUpError(null);

    if (connectivity === 'offline') {
      setFollowUpError(
        lang === 'en'
          ? 'Connect to ask follow-up questions with AI.'
          : 'Conéctate para hacer preguntas de seguimiento con la IA.'
      );
      return;
    }

    setIsFollowUpLoading(true);
    try {
      const resp = await fetch('/api/analyze/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysis: activeAnalysis,
          question: q,
          lang,
          createCard,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Error running follow-up');

      if (createCard && data.card) {
        const existingCards = activeAnalysis.cards || [];
        updateAnalysis(activeAnalysis.id, {
          cards: [data.card, ...existingCards],
        });
      } else if (data.answer) {
        const existingQa = activeAnalysis.qaHistory || [];
        updateAnalysis(activeAnalysis.id, {
          qaHistory: [
            ...existingQa,
            {
              id: `qa-${Date.now()}`,
              question: q,
              answer: data.answer,
              citations: Array.isArray(data.citations) ? data.citations : [],
            },
          ],
        });
      }
      setFollowUpInput('');
    } catch (err: unknown) {
      setFollowUpError(
        err instanceof Error ? err.message : 'Error contacting AI.'
      );
    } finally {
      setIsFollowUpLoading(false);
    }
  };

  const handleSaveSheet = () => {
    saveActionSheetToPocket(activeAnalysis);
    setSavedToPocketNotice(true);
    setTimeout(() => {
      setSavedToPocketNotice(false);
      setActionSheetOpen(false);
      navigate('agropocket');
    }, 650);
  };

  const handleSaveAllCards = () => {
    const count = saveAllCardsToPocket(activeAnalysis);
    setBulkSavedNotice(
      lang === 'en'
        ? `${count} cards saved to AgroPocket!`
        : `¡${count} fichas guardadas en AgroPocket!`
    );
    setTimeout(() => setBulkSavedNotice(null), 3500);
  };

  const handleSaveEditedCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard) return;
    const nextCards = (activeAnalysis.cards || []).map((c) =>
      c.id === editingCard.id ? editingCard : c
    );
    updateAnalysis(activeAnalysis.id, { cards: nextCards });
    setEditingCard(null);
  };

  const handleShareToCommunity = () => {
    addPost({
      category: activeAnalysis.crop.toLowerCase().includes('ma')
        ? 'maiz'
        : activeAnalysis.crop.toLowerCase().includes('arroz')
        ? 'arroz'
        : activeAnalysis.crop.toLowerCase().includes('ganad')
        ? 'ganaderia'
        : 'soya',
      title: activeAnalysis.title,
      body: `${activeAnalysis.executiveSummary}\n\n${activeAnalysis.preliminaryDiagnosis}`,
      attachedAnalysisId: activeAnalysis.id,
      attachedAnalysisTitle: activeAnalysis.actionSheet.title,
    });
    navigate('community');
  };

  const toggleCardHumanVerification = (cardId: string) => {
    const nextCards = (activeAnalysis.cards || []).map((c) =>
      c.id === cardId ? { ...c, verifiedByHuman: !c.verifiedByHuman } : c
    );
    updateAnalysis(activeAnalysis.id, { cards: nextCards });
  };

  const exportCardMarkdown = (card: AdaptedCard) => {
    const citationsSection = (card.citations || []).length
      ? `\n\n## ${
          lang === 'en' ? 'Direct Source Citations' : 'Citas Directas de la Fuente Original'
        }\n${(card.citations || [])
          .map(
            (c) =>
              `- [${c.id}] ${c.claim}\n  "${c.verbatimQuote}" (${c.sourceLocation}${
                c.sourceLabel ? ` • ${c.sourceLabel}` : ''
              })`
          )
          .join('\n')}`
      : '';
    const verifiedNote = card.verifiedByHuman
      ? lang === 'en'
        ? 'Human-verified against source'
        : 'Verificado manualmente contra la fuente'
      : lang === 'en'
      ? 'Pending human verification'
      : 'Pendiente de revisión humana';
    const md = `# ${card.title}\n(${card.cardType} • ${activeAnalysis.municipality} • ${verifiedNote})\n\n${card.summary}\n\n## ${
      lang === 'en' ? 'Action Steps' : 'Pasos de Acción'
    }\n${card.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n## ${
      lang === 'en' ? 'Materials' : 'Materiales'
    }\n${card.materials}\n\n## ${lang === 'en' ? 'Precautions' : 'Precauciones'}\n${
      card.precautions
    }${citationsSection}\n`;
    downloadTextFile(`${card.title.replace(/[^a-z0-9]/gi, '_')}.txt`, md);
  };

  const cards = activeAnalysis.cards || [];
  const verifiedCardsCount = cards.filter((c) => c.verifiedByHuman).length;

  return (
    <AppShell
      headerVariant="dashboard"
      showConnectivityInTopbar
      showUserMenuInTopbar
      showMobileBottomNav
    >
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              {lang === 'en' ? 'Multimodal AI Analysis' : 'Metaanálisis Multimodal IA'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              {lang === 'en'
                ? 'Upload books, PDFs, images, videos, texts, or voice notes so AI summarizes and adapts them into field cards.'
                : 'Sube libros, PDFs, imágenes, videos, textos o notas de audio para que la IA los resuma y adapte a fichas prácticas.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleShareToCommunity}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 rounded-sm border border-outline-variant bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-md transition-colors whitespace-nowrap"
            >
              <Icon name="share" className="text-[18px]" />
              <span>
                {lang === 'en' ? 'Share to Community' : 'Compartir en Comunidad'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActionSheetOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors whitespace-nowrap"
            >
              <Icon name="fact_check" className="text-[20px]" />
              <span>
                {lang === 'en'
                  ? 'Generate quick action sheet'
                  : 'Generar ficha de acción rápida'}
              </span>
            </button>
          </div>
        </div>

        {/* History Bar when multiple analyses exist */}
        {analyses.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 bg-surface border border-outline-variant rounded-lg px-gutter-lg py-gutter-sm">
            <span className="font-label text-label-sm text-on-surface-variant mr-1">
              {lang === 'en' ? 'Analyses history:' : 'Historial de análisis:'}
            </span>
            {analyses.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAnalysisId(item.id)}
                className={`px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors whitespace-nowrap ${
                  item.id === activeAnalysis.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-subtle border border-outline-variant text-on-surface hover:bg-primary-container/50'
                }`}
              >
                <span className="font-mono">{item.id}</span> • {item.title.slice(0, 28)}
                {item.title.length > 28 ? '…' : ''}
              </button>
            ))}
          </div>
        )}

        {/* Upload & Configuration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left: Upload + Voice + Text + Config (5 cols) */}
          <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'Upload agricultural material' : 'Cargar material agrícola'}
              </h2>

              {/* Input Type Switcher */}
              <div
                role="tablist"
                className="grid grid-cols-3 gap-1 p-1 rounded-md bg-surface-subtle border border-outline-variant"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === 'file'}
                  onClick={() => setInputTab('file')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xs font-label text-label-sm transition-colors ${
                    inputTab === 'file'
                      ? 'bg-surface text-primary border border-outline-variant shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="upload_file" className="text-[16px]" />
                  <span>{lang === 'en' ? 'Files' : 'Archivos'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === 'text'}
                  onClick={() => setInputTab('text')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xs font-label text-label-sm transition-colors ${
                    inputTab === 'text'
                      ? 'bg-surface text-primary border border-outline-variant shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="menu_book" className="text-[16px]" />
                  <span>{lang === 'en' ? 'Text / Book' : 'Texto / Libro'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputTab === 'audio'}
                  onClick={() => setInputTab('audio')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xs font-label text-label-sm transition-colors ${
                    inputTab === 'audio'
                      ? 'bg-surface text-primary border border-outline-variant shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name="mic" className="text-[16px]" />
                  <span>{lang === 'en' ? 'Voice note' : 'Nota de voz'}</span>
                </button>
              </div>

              {/* TAB 1: Multimodal File Upload */}
              {inputTab === 'file' && (
                <>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) processFile(f);
                    }}
                    className={`border-2 border-dashed rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md transition-colors ${
                      dragOver
                        ? 'border-primary bg-primary-container/40'
                        : 'border-sage bg-surface-subtle'
                    }`}
                  >
                    <span className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                      <Icon name="cloud_upload" className="text-[24px]" />
                    </span>
                    <div>
                      <p className="font-label text-label-lg text-on-surface">
                        {lang === 'en'
                          ? 'Drag your file here or browse'
                          : 'Arrastra tu archivo aquí o selecciónalo'}
                      </p>
                      <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
                        PDF, EPUB, DOCX, TXT, JPG/PNG, MP3/WAV, MP4 •{' '}
                        <span>{lang === 'en' ? 'Up to 80 MB' : 'Hasta 80 MB'}</span>
                      </p>
                    </div>
                    <label className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-sm bg-surface border border-primary text-primary hover:bg-primary-container cursor-pointer font-label text-label-md transition-colors">
                      <Icon name="folder_open" className="text-[18px]" />
                      <span>{lang === 'en' ? 'Select file' : 'Seleccionar archivo'}</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.epub,.docx,.txt,.md,.csv,.json,.mp4,.webm,.mov,.avi,.mp3,.wav,.m4a,.ogg,.aac,.flac,.jpg,.jpeg,.png,.webp,.gif"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) processFile(f);
                        }}
                      />
                    </label>
                  </div>

                  {selectedFile && (
                    <div className="p-gutter-md rounded-md border border-outline-variant bg-surface flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            name={fileIconName(selectedFile.mimeType, selectedFile.name)}
                            className="text-primary text-[22px] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-label text-label-md text-on-surface truncate">
                              {selectedFile.name}
                            </p>
                            <p className="font-mono text-mono-sm text-on-surface-variant">
                              {selectedFile.sizeLabel} •{' '}
                              <span>
                                {isRunning
                                  ? lang === 'en'
                                    ? 'Processing with AI...'
                                    : 'Procesando con IA...'
                                  : lang === 'en'
                                  ? 'Ready to analyze'
                                  : 'Listo para analizar'}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedFile.previewUrl) URL.revokeObjectURL(selectedFile.previewUrl);
                            setSelectedFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="w-9 h-9 flex items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-subtle shrink-0"
                          aria-label={lang === 'en' ? 'Remove file' : 'Quitar archivo'}
                        >
                          <Icon name="close" className="text-[18px]" />
                        </button>
                      </div>

                      {/* Real Media Previews */}
                      {selectedFile.previewUrl &&
                        selectedFile.mimeType.startsWith('image/') && (
                          <img
                            src={selectedFile.previewUrl}
                            alt={selectedFile.name}
                            className="w-full max-h-48 object-cover rounded-sm border border-outline-variant"
                          />
                        )}
                      {selectedFile.previewUrl &&
                        (selectedFile.mimeType.startsWith('audio/') ||
                          /\.(mp3|wav|m4a|ogg)$/i.test(selectedFile.name)) && (
                          <audio controls src={selectedFile.previewUrl} className="w-full h-10" />
                        )}
                      {selectedFile.previewUrl &&
                        (selectedFile.mimeType.startsWith('video/') ||
                          /\.(mp4|webm|mov)$/i.test(selectedFile.name)) && (
                          <video
                            controls
                            src={selectedFile.previewUrl}
                            className="w-full max-h-52 rounded-sm border border-outline-variant bg-on-surface/5"
                          />
                        )}
                      {selectedFile.textSnippet && (
                        <pre className="p-2 rounded-xs bg-surface-subtle border border-outline-variant font-mono text-mono-sm text-on-surface-variant whitespace-pre-wrap max-h-28 overflow-y-auto">
                          {selectedFile.textSnippet}…
                        </pre>
                      )}

                      <div className="w-full h-1.5 rounded-full bg-outline-variant overflow-hidden">
                        <div
                          className={`h-full bg-secondary transition-all ${
                            isRunning ? 'w-2/3 animate-pulse' : 'w-full'
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: Paste Text / Book Excerpt */}
              {inputTab === 'text' && (
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface">
                      {lang === 'en'
                        ? 'Paste book chapter, manual text, or notes'
                        : 'Pega un capítulo de libro, manual o texto'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPastedText(
                          lang === 'en'
                            ? 'Chapter 4 — Fall Armyworm (Spodoptera frugiperda) in Tropical Corn:\nMonitor whorl damage twice weekly from V2 to V8. Intervene when >20% of plants show fresh window-pane feeding or frass. Calibrate boom sprayers at 180–220 L/ha aimed directly into the whorl during late afternoon (17:30–20:00) using Bacillus thuringiensis or selective larvicides. Avoid broad-spectrum pyrethroids during early stages to preserve natural predators like Doru luteipes.'
                            : 'Capítulo 4 — Manejo del Gusano Cogollero (Spodoptera frugiperda) en Maíz:\nMonitorear el cogollo dos veces por semana desde V2 hasta V8. El umbral de acción técnico es del 20% de plantas con raspado fresco o excremento reciente en el cogollo. Calibrar pulverizadora a 180–220 L/ha dirigiendo la boquilla al cogollo en horario crepuscular (17:30–20:00), priorizando Bacillus thuringiensis (Bt) o reguladores selectivos. Evitar piretroides tempranos para conservar enemigos naturales como la tijereta (Doru luteipes).'
                        )
                      }
                      className="font-label text-label-sm text-primary hover:underline"
                    >
                      {lang === 'en' ? 'Load sample excerpt' : 'Cargar texto de ejemplo'}
                    </button>
                  </div>
                  <textarea
                    rows={7}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'Paste paragraphs from a book, guide, transcript, or field report here to summarize and adapt into cards...'
                        : 'Pega aquí párrafos de un libro, manual técnico, transcripción o informe para resumirlo y convertirlo en fichas...'
                    }
                    className="w-full px-3 py-2.5 rounded-md bg-surface-subtle border border-outline-variant text-body-md text-on-surface focus:bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="flex items-center justify-between font-mono text-mono-sm text-on-surface-variant">
                    <span>{pastedText.length.toLocaleString()} chars</span>
                    {pastedText && (
                      <button
                        type="button"
                        onClick={() => setPastedText('')}
                        className="text-danger hover:underline"
                      >
                        {lang === 'en' ? 'Clear text' : 'Limpiar texto'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: Live Voice Note Recorder */}
              {inputTab === 'audio' && (
                <div className="border border-outline-variant rounded-md bg-surface-subtle p-gutter-lg flex flex-col items-center text-center gap-gutter-md">
                  <span
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                      isRecording
                        ? 'bg-danger text-on-primary animate-pulse'
                        : 'bg-primary-container text-on-primary-container'
                    }`}
                  >
                    <Icon name={isRecording ? 'graphic_eq' : 'mic'} className="text-[28px]" />
                  </span>
                  <div>
                    <p className="font-label text-label-lg text-on-surface">
                      {isRecording
                        ? lang === 'en'
                          ? `Recording voice note… ${String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:${String(recordSeconds % 60).padStart(2, '0')}`
                          : `Grabando nota de voz… ${String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:${String(recordSeconds % 60).padStart(2, '0')}`
                        : lang === 'en'
                        ? 'Record field observation or technical audio'
                        : 'Graba tu observación de campo o audio técnico'}
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant mt-1">
                      {lang === 'en'
                        ? 'AI listens to your voice note, extracts findings, and generates field cards.'
                        : 'La IA escucha tu nota de audio, extrae hallazgos y genera fichas de acción.'}
                    </p>
                  </div>

                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={startRecording}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                    >
                      <Icon name="fiber_manual_record" className="text-[18px]" />
                      <span>
                        {recordedAudio
                          ? lang === 'en'
                            ? 'Record again'
                            : 'Grabar de nuevo'
                          : lang === 'en'
                          ? 'Start recording'
                          : 'Iniciar grabación'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-sm bg-danger text-on-primary font-label text-label-lg"
                    >
                      <Icon name="stop" className="text-[18px]" />
                      <span>{lang === 'en' ? 'Stop recording' : 'Detener grabación'}</span>
                    </button>
                  )}

                  {micError && (
                    <p className="font-body text-body-md text-on-danger-container bg-danger-container px-3 py-2 rounded-sm">
                      {micError}
                    </p>
                  )}

                  {recordedAudio && !isRecording && (
                    <div className="w-full p-3 rounded-md bg-surface border border-outline-variant flex flex-col gap-2 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-md text-on-surface truncate">
                          {recordedAudio.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            URL.revokeObjectURL(recordedAudio.url);
                            setRecordedAudio(null);
                          }}
                          className="text-on-surface-variant hover:text-danger"
                          aria-label={lang === 'en' ? 'Delete recording' : 'Eliminar grabación'}
                        >
                          <Icon name="delete" className="text-[18px]" />
                        </button>
                      </div>
                      <audio controls src={recordedAudio.url} className="w-full h-10" />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Analysis Configuration */}
            <form
              onSubmit={handleRunAnalysis}
              className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
            >
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'Analysis configuration' : 'Configuración del análisis'}
              </h2>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en'
                    ? 'Crop or livestock activity'
                    : 'Cultivo o actividad ganadera'}
                </span>
                <select
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Soya">{lang === 'en' ? 'Soybean' : 'Soya'}</option>
                  <option value="Maíz">{lang === 'en' ? 'Corn' : 'Maíz'}</option>
                  <option value="Caña de azúcar">
                    {lang === 'en' ? 'Sugarcane' : 'Caña de azúcar'}
                  </option>
                  <option value="Arroz">{lang === 'en' ? 'Rice' : 'Arroz'}</option>
                  <option value="Ganadería">
                    {lang === 'en' ? 'Livestock' : 'Ganadería'}
                  </option>
                  <option value="Otros cultivos">
                    {lang === 'en' ? 'Other crops' : 'Otros cultivos'}
                  </option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Analysis type' : 'Tipo de análisis'}
                </span>
                <select
                  value={analysisType}
                  onChange={(e) => setAnalysisType(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Sanidad vegetal y plagas">
                    {lang === 'en'
                      ? 'Plant health and pests'
                      : 'Sanidad vegetal y plagas'}
                  </option>
                  <option value="Manejo de suelos y fertilización">
                    {lang === 'en'
                      ? 'Soil management and fertilization'
                      : 'Manejo de suelos y fertilización'}
                  </option>
                  <option value="Resumen técnico de campo">
                    {lang === 'en'
                      ? 'Field technical summary'
                      : 'Resumen técnico de campo'}
                  </option>
                  <option value="Adaptación de libro o manual a fichas">
                    {lang === 'en'
                      ? 'Adapt book or manual into field cards'
                      : 'Adaptación de libro o manual a fichas'}
                  </option>
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Municipality' : 'Municipio'}
                  </span>
                  <select
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-md bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {munis.map((m) => (
                      <option key={m.city} value={m.city}>
                        {m.city}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Cards to generate' : 'Fichas a generar'}
                  </span>
                  <select
                    value={cardCount}
                    onChange={(e) => setCardCount(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-md bg-surface border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="2">{lang === 'en' ? '2 cards' : '2 fichas'}</option>
                    <option value="3">{lang === 'en' ? '3 cards' : '3 fichas'}</option>
                    <option value="4">{lang === 'en' ? '4 cards' : '4 fichas'}</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Additional context' : 'Contexto adicional'}
                </span>
                <textarea
                  rows={3}
                  value={contextText}
                  onChange={(e) => setContextText(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'E.g. Summarize chapters 2-4 into dosing and scouting cards for a 15 ha plot...'
                      : 'Ej. Resumir en fichas de dosificación y monitoreo para lote de 15 ha en R3...'
                  }
                  className="w-full px-3 py-2 rounded-md bg-surface border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              {errorMsg && (
                <div
                  role="alert"
                  className="p-gutter-md rounded-md bg-danger-container text-on-danger-container font-body text-body-md"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isRunning}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg transition-colors"
              >
                <Icon
                  name={isRunning ? 'progress_activity' : 'auto_awesome'}
                  className={`text-[20px] ${isRunning ? 'animate-spin' : ''}`}
                />
                <span>
                  {isRunning
                    ? lang === 'en'
                      ? 'Analyzing & adapting cards...'
                      : 'Analizando y adaptando a fichas...'
                    : lang === 'en'
                    ? 'Summarize & adapt into cards'
                    : 'Resumir y adaptar a fichas'}
                </span>
              </button>
            </form>
          </section>

          {/* Right: Structured Results + Adapted Cards + Follow-up Chat (7 cols) */}
          <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Validation Status Header */}
            <div className="bg-surface border border-outline-variant border-t-4 border-t-info rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                    <Icon name="menu_book" className="text-[15px]" />
                    <span>
                      {lang === 'en'
                        ? 'NotebookLM Mode • Direct source quotes'
                        : 'Modo NotebookLM • Citas directas de fuente'}
                    </span>
                  </span>
                  {cards.length > 0 && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm ${
                        verifiedCardsCount === cards.length
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      <Icon
                        name={verifiedCardsCount === cards.length ? 'verified_user' : 'fact_check'}
                        className="text-[15px]"
                      />
                      <span>
                        {lang === 'en'
                          ? `Human-in-the-loop: ${verifiedCardsCount}/${cards.length} verified`
                          : `Human-in-the-loop: ${verifiedCardsCount}/${cards.length} verificadas`}
                      </span>
                    </span>
                  )}
                  {activeArchive ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedArchiveId(activeArchive.id);
                        navigate('agropocket');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container hover:opacity-90 font-label text-label-sm transition-opacity"
                    >
                      <Icon name="offline_pin" className="text-[15px]" />
                      <span>
                        {lang === 'en'
                          ? `AgroPocket Offline (${activeArchive.sizeMb} MB • ${storageUsedMb}/${storageLimitMb} MB)`
                          : `AgroPocket Offline (${activeArchive.sizeMb} MB • ${storageUsedMb}/${storageLimitMb} MB)`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => saveAnalysisToPocketArchive(activeAnalysis)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-primary text-primary hover:bg-primary-container/50 font-label text-label-sm transition-colors"
                    >
                      <Icon name="download_for_offline" className="text-[15px]" />
                      <span>
                        {lang === 'en'
                          ? 'Save to AgroPocket history'
                          : 'Guardar en historial AgroPocket'}
                      </span>
                    </button>
                  )}
                </div>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded-xs bg-surface-subtle border border-outline-variant text-on-surface-variant tabular-nums">
                  ID: {activeAnalysis.id}
                </span>
              </div>

              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? '1. Executive Summary' : '1. Resumen Ejecutivo'}
                </h2>
                <p className="font-label text-label-md text-primary mt-0.5">
                  {activeAnalysis.title}
                </p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {activeAnalysis.tags.map((t, i) => (
                    <span
                      key={i}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-label-sm ${toneChipClass(
                        t.tone
                      )}`}
                    >
                      {t.label}
                    </span>
                  ))}
                </div>
                <p className="font-body text-body-md text-on-surface-variant mt-3 text-pretty max-w-prose">
                  {activeAnalysis.executiveSummary}
                </p>

                {activeAnalysis.summaryCitations && activeAnalysis.summaryCitations.length > 0 && (
                  <div className="mt-3 p-3 rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-2">
                    <span className="font-label text-label-sm text-primary inline-flex items-center gap-1.5">
                      <Icon name="format_quote" className="text-[16px]" />
                      <span>
                        {lang === 'en'
                          ? 'Direct quotes from original source'
                          : 'Citas literales de la fuente original'}
                      </span>
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {activeAnalysis.summaryCitations.map((cit, idx) => (
                        <div
                          key={`${cit.id}-${idx}`}
                          className="p-2 rounded-xs bg-surface border border-outline-variant text-body-md"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                            <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-xs bg-info-container text-on-info-container">
                              [{cit.id}]
                            </span>
                            <span className="font-mono text-mono-sm text-on-surface-variant">
                              {cit.sourceLocation}
                              {cit.sourceLabel ? ` • ${cit.sourceLabel}` : ''}
                            </span>
                          </div>
                          <p className="font-body text-body-md italic text-on-surface">
                            «{cit.verbatimQuote}»
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Key Findings & Assessment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <article className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? '2. Key Findings' : '2. Hallazgos Principales'}
                </h3>
                <ul className="flex flex-col gap-2 font-body text-body-md text-on-surface-variant">
                  {activeAnalysis.findings.map((f, i) => (
                    <li
                      key={i}
                      className="flex flex-col gap-1.5 p-2.5 rounded-sm bg-surface-subtle border border-outline-variant"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-xs font-mono text-mono-sm shrink-0 tabular-nums ${toneChipClass(
                            f.tone
                          )}`}
                        >
                          {f.metric}
                        </span>
                        <span className="text-on-surface">{f.text}</span>
                      </div>
                      {f.verbatimQuote && (
                        <div className="pl-2 border-l-2 border-info text-on-surface-variant text-label-sm">
                          <span className="italic block">«{f.verbatimQuote}»</span>
                          {f.sourceLocation && (
                            <span className="font-mono text-mono-sm text-primary block mt-0.5">
                              {f.sourceLocation}
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </article>

              <article className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en'
                      ? '4. Preliminary Assessment'
                      : '4. Diagnóstico Preliminar'}
                  </h3>
                  <span
                    className={`self-start px-2.5 py-0.5 rounded-full font-label text-label-sm ${toneChipClass(
                      activeAnalysis.riskTone
                    )}`}
                  >
                    {activeAnalysis.riskLevel}
                  </span>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {activeAnalysis.preliminaryDiagnosis}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm self-start">
                  <Icon name="schedule" className="text-[15px]" />
                  <span>
                    {lang === 'en'
                      ? 'Verify source quotes before field action'
                      : 'Verifica las citas de fuente antes de aplicar'}
                  </span>
                </span>
              </article>
            </div>

            {/* Technical Recommendations */}
            <article className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h3 className="font-headline text-headline-sm text-on-surface">
                {lang === 'en'
                  ? '3. Technical Recommendations'
                  : '3. Recomendaciones Técnicas'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {activeAnalysis.recommendations.map((rec, i) => {
                  const isInfo = rec.tone === 'info';
                  return (
                    <div
                      key={i}
                      className={`p-gutter-md rounded-md bg-surface-subtle border border-outline-variant border-l-4 flex flex-col gap-1.5 ${
                        isInfo ? 'border-l-info' : 'border-l-primary'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`w-6 h-6 rounded-full font-label text-label-sm flex items-center justify-center shrink-0 tabular-nums ${
                            isInfo
                              ? 'bg-info-container text-on-info-container'
                              : 'bg-primary-container text-on-primary-container'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span
                          className={`font-mono text-mono-sm ${
                            isInfo ? 'text-on-info-container' : 'text-primary'
                          }`}
                        >
                          {rec.tag}
                        </span>
                      </div>
                      <p className="font-label text-label-lg text-on-surface mt-1">
                        {rec.title}
                      </p>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {rec.description}
                      </p>
                      {rec.verbatimQuote && (
                        <div className="mt-1 pt-1.5 border-t border-outline-variant text-label-sm text-on-surface-variant">
                          <span className="italic block">«{rec.verbatimQuote}»</span>
                          {rec.sourceLocation && (
                            <span className="font-mono text-mono-sm text-primary block mt-0.5">
                              {rec.sourceLocation}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>

            {/* 5. Sources & Evidence */}
            <article className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h3 className="font-headline text-headline-sm text-on-surface">
                {lang === 'en' ? '5. Sources and Evidence' : '5. Fuentes y Evidencia'}
              </h3>
              <div className="flex flex-col gap-2 font-body text-body-md">
                {activeAnalysis.sources.map((src, i) => (
                  <div
                    key={i}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-sm bg-surface-subtle border border-outline-variant"
                  >
                    <span className="font-label text-label-md text-on-surface">
                      {src.title}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${toneChipClass(
                        src.tone
                      )}`}
                    >
                      {src.badge}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            {/* 6. Adapted Pocket Cards (Fichas Adaptadas) */}
            <article className="bg-surface border border-outline-variant border-t-4 border-t-primary rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en'
                      ? `6. Adapted Field Cards (${cards.length})`
                      : `6. Fichas Adaptadas para Campo (${cards.length})`}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {lang === 'en'
                      ? 'Every claim cites a verbatim quote from your original source for Human-in-the-Loop review before saving.'
                      : 'Cada dato incluye una cita literal de la fuente original para tu verificación (Human-in-the-Loop) antes de guardar.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveAllCards}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shrink-0 whitespace-nowrap"
                >
                  <Icon name="offline_pin" className="text-[18px]" />
                  <span>
                    {lang === 'en' ? 'Save all to AgroPocket' : 'Guardar todas en AgroPocket'}
                  </span>
                </button>
              </div>

              {bulkSavedNotice && (
                <div className="p-2.5 rounded-sm bg-primary-container text-on-primary-container font-label text-label-md flex items-center justify-between gap-2">
                  <span>{bulkSavedNotice}</span>
                  <button
                    type="button"
                    onClick={() => navigate('agropocket')}
                    className="underline font-semibold"
                  >
                    {lang === 'en' ? 'Open AgroPocket' : 'Abrir AgroPocket'}
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-gutter-md">
                {cards.map((card) => {
                  const isSaved = pocketGuides.some(
                    (g) => g.id === `guide-card-${activeAnalysis.id}-${card.id}`
                  );
                  const citations = card.citations || [];
                  const citationsOpen = collapsedCardCitations[card.id] !== true;
                  return (
                    <div
                      key={card.id}
                      className={`p-gutter-lg rounded-md bg-surface-subtle border flex flex-col gap-gutter-sm ${
                        card.verifiedByHuman
                          ? 'border-primary/50'
                          : 'border-outline-variant'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${toneChipClass(
                              card.tone
                            )}`}
                          >
                            {card.cardType}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCardHumanVerification(card.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm border transition-colors ${
                              card.verifiedByHuman
                                ? 'bg-primary-container text-on-primary-container border-primary/30'
                                : 'bg-warning-container/70 text-on-warning-container border-warning/40 hover:bg-warning-container'
                            }`}
                            title={
                              lang === 'en'
                                ? 'Toggle Human-in-the-Loop source verification'
                                : 'Marcar o desmarcar revisión humana contra fuente'
                            }
                          >
                            <Icon
                              name={card.verifiedByHuman ? 'verified_user' : 'pending_actions'}
                              className="text-[14px]"
                            />
                            <span>
                              {card.verifiedByHuman
                                ? lang === 'en'
                                  ? 'Human verified'
                                  : 'Verificada por humano'
                                : lang === 'en'
                                ? 'Mark verified'
                                : 'Marcar verificada'}
                            </span>
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingCard(card)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-sm text-on-surface"
                          >
                            <Icon name="edit" className="text-[15px]" />
                            <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => exportCardMarkdown(card)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-sm text-on-surface"
                          >
                            <Icon name="download" className="text-[15px]" />
                            <span>{lang === 'en' ? 'Export' : 'Descargar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => saveCardToPocket(card, activeAnalysis)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xs font-label text-label-sm transition-colors ${
                              isSaved
                                ? 'bg-primary-container text-on-primary-container border border-primary/30'
                                : 'bg-primary text-on-primary hover:bg-primary-hover'
                            }`}
                          >
                            <Icon
                              name={isSaved ? 'check_circle' : 'offline_pin'}
                              className="text-[15px]"
                            />
                            <span>
                              {isSaved
                                ? lang === 'en'
                                  ? 'Saved in AgroPocket'
                                  : 'Guardada en AgroPocket'
                                : lang === 'en'
                                ? 'Save card'
                                : 'Guardar ficha'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <h4 className="font-headline text-headline-sm text-on-surface">
                        {card.title}
                      </h4>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {card.summary}
                      </p>

                      {card.steps.length > 0 && (
                        <ol className="list-decimal list-inside flex flex-col gap-1 font-body text-body-md text-on-surface bg-surface p-3 rounded-sm border border-outline-variant">
                          {card.steps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ol>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-md">
                        <div className="p-2.5 rounded-sm bg-surface border border-outline-variant">
                          <span className="font-label text-label-sm text-primary block">
                            {lang === 'en' ? 'Materials' : 'Materiales'}
                          </span>
                          <span className="text-on-surface-variant">{card.materials}</span>
                        </div>
                        <div className="p-2.5 rounded-sm bg-surface border border-outline-variant">
                          <span className="font-label text-label-sm text-on-warning-container block">
                            {lang === 'en' ? 'Precautions' : 'Precauciones'}
                          </span>
                          <span className="text-on-surface-variant">{card.precautions}</span>
                        </div>
                      </div>

                      {/* Direct Verbatim Citations Drawer (NotebookLM Human-in-the-Loop) */}
                      <div className="rounded-sm bg-surface border border-outline-variant overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedCardCitations((prev) => ({
                              ...prev,
                              [card.id]: citationsOpen,
                            }))
                          }
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 bg-info-container/35 hover:bg-info-container/55 text-left transition-colors"
                        >
                          <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-info-container">
                            <Icon name="format_quote" className="text-[16px]" />
                            <span>
                              {lang === 'en'
                                ? `Original Source Citations (${citations.length})`
                                : `Citas directas de la fuente original (${citations.length})`}
                            </span>
                          </span>
                          <Icon
                            name={citationsOpen ? 'expand_less' : 'expand_more'}
                            className="text-[18px] text-on-info-container"
                          />
                        </button>
                        {citationsOpen && (
                          <div className="p-2.5 flex flex-col gap-2 border-t border-outline-variant">
                            {citations.length === 0 ? (
                              <p className="font-body text-body-md text-on-surface-variant italic">
                                {lang === 'en'
                                  ? 'No verbatim citations attached to this card.'
                                  : 'Sin citas literales adjuntas en esta ficha.'}
                              </p>
                            ) : (
                              citations.map((cit, idx) => (
                                <div
                                  key={`${cit.id}-${idx}`}
                                  className="p-2.5 rounded-xs bg-surface-subtle border border-outline-variant flex flex-col gap-1"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="font-label text-label-sm text-primary inline-flex items-center gap-1.5">
                                      <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-xs bg-info-container text-on-info-container">
                                        [{cit.id}]
                                      </span>
                                      <span>{cit.claim}</span>
                                    </span>
                                    <span className="font-mono text-mono-sm text-on-surface-variant">
                                      {cit.sourceLocation}
                                      {cit.sourceLabel ? ` • ${cit.sourceLabel}` : ''}
                                    </span>
                                  </div>
                                  <blockquote className="pl-2.5 border-l-2 border-info font-body text-body-md italic text-on-surface">
                                    «{cit.verbatimQuote}»
                                  </blockquote>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            {/* 7. Interactive Follow-up Q&A & Custom Card Generator */}
            <article className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-sm bg-info-container text-on-info-container flex items-center justify-center">
                  <Icon name="psychology" className="text-[18px]" />
                </span>
                <div>
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en'
                      ? 'Ask AI about this source or generate another grounded card'
                      : 'Consultar esta fuente con IA o crear otra ficha citada'}
                  </h3>
                </div>
              </div>

              {activeAnalysis.qaHistory && activeAnalysis.qaHistory.length > 0 && (
                <div className="flex flex-col gap-2">
                  {activeAnalysis.qaHistory.map((qa) => (
                    <div
                      key={qa.id}
                      className="p-3 rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-1.5"
                    >
                      <p className="font-label text-label-md text-primary">{qa.question}</p>
                      <p className="font-body text-body-md text-on-surface-variant whitespace-pre-line">
                        {qa.answer}
                      </p>
                      {qa.citations && qa.citations.length > 0 && (
                        <div className="mt-1 pt-2 border-t border-outline-variant flex flex-col gap-1.5">
                          {qa.citations.map((cit, idx) => (
                            <div
                              key={`${cit.id}-${idx}`}
                              className="p-2 rounded-xs bg-surface border border-outline-variant text-label-sm"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span className="font-mono text-mono-sm text-on-info-container">
                                  [{cit.id}] {cit.claim}
                                </span>
                                <span className="font-mono text-mono-sm text-on-surface-variant">
                                  {cit.sourceLocation}
                                </span>
                              </div>
                              <p className="italic text-on-surface mt-0.5">
                                «{cit.verbatimQuote}»
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {followUpError && (
                <p className="p-2.5 rounded-sm bg-danger-container text-on-danger-container font-body text-body-md">
                  {followUpError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={followUpInput}
                  onChange={(e) => setFollowUpInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleFollowUp(false);
                    }
                  }}
                  placeholder={
                    lang === 'en'
                      ? 'E.g. What nozzle pressure does the document state? or Create a checklist card...'
                      : 'Ej. ¿Qué dosis exacta menciona el texto? o Crea una ficha de checklist...'
                  }
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isFollowUpLoading || !followUpInput.trim()}
                    onClick={() => handleFollowUp(false)}
                    className="min-h-[44px] px-3.5 py-2 rounded-sm border border-primary text-primary hover:bg-primary-container disabled:opacity-50 font-label text-label-md whitespace-nowrap"
                  >
                    {lang === 'en' ? 'Ask' : 'Preguntar'}
                  </button>
                  <button
                    type="button"
                    disabled={isFollowUpLoading || !followUpInput.trim()}
                    onClick={() => handleFollowUp(true)}
                    className="min-h-[44px] px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 font-label text-label-md whitespace-nowrap"
                  >
                    {isFollowUpLoading
                      ? '...'
                      : lang === 'en'
                      ? '+ New card'
                      : '+ Nueva ficha'}
                  </button>
                </div>
              </div>
            </article>
          </section>
        </div>
      </main>

      {/* Edit Adapted Card Modal */}
      {editingCard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'Customize Field Card' : 'Personalizar Ficha de Campo'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedCard} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Card title' : 'Título de la ficha'}
                </span>
                <input
                  type="text"
                  required
                  value={editingCard.title}
                  onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value })}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Summary' : 'Resumen'}
                </span>
                <textarea
                  rows={2}
                  value={editingCard.summary}
                  onChange={(e) => setEditingCard({ ...editingCard, summary: e.target.value })}
                  className="px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Steps (one per line)' : 'Pasos (uno por línea)'}
                </span>
                <textarea
                  rows={4}
                  value={editingCard.steps.join('\n')}
                  onChange={(e) =>
                    setEditingCard({
                      ...editingCard,
                      steps: e.target.value.split('\n').filter(Boolean),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Materials' : 'Materiales'}
                </span>
                <input
                  type="text"
                  value={editingCard.materials}
                  onChange={(e) => setEditingCard({ ...editingCard, materials: e.target.value })}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Precautions' : 'Precauciones'}
                </span>
                <input
                  type="text"
                  value={editingCard.precautions}
                  onChange={(e) => setEditingCard({ ...editingCard, precautions: e.target.value })}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="min-h-[44px] px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                >
                  {lang === 'en' ? 'Save changes' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Action Sheet Modal */}
      {actionSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-2xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm mb-1">
                  {lang === 'en' ? 'AI generated' : 'Generado por IA'}
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {activeAnalysis.actionSheet.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActionSheetOpen(false)}
                className="w-[44px] h-[44px] flex items-center justify-center rounded-sm border border-outline-variant hover:bg-surface-subtle shrink-0"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <dl className="grid grid-cols-1 gap-gutter-md font-body text-body-md">
              <div>
                <dt className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Identified issue' : 'Problema identificado'}
                </dt>
                <dd className="text-on-surface-variant mt-0.5">
                  {activeAnalysis.actionSheet.problem}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Recommended action' : 'Acción recomendada'}
                </dt>
                <dd className="text-on-surface-variant mt-0.5">
                  {activeAnalysis.actionSheet.action}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-md text-on-surface">
                  {lang === 'en'
                    ? 'Required materials or resources'
                    : 'Materiales o recursos requeridos'}
                </dt>
                <dd className="text-on-surface-variant mt-0.5">
                  {activeAnalysis.actionSheet.materials}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Precautions' : 'Precauciones'}
                </dt>
                <dd className="text-on-surface-variant mt-0.5">
                  {activeAnalysis.actionSheet.precautions}
                </dd>
              </div>
            </dl>
            {activeAnalysis.actionSheet.citations &&
              activeAnalysis.actionSheet.citations.length > 0 && (
                <div className="p-3 rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-2">
                  <span className="font-label text-label-sm text-primary inline-flex items-center gap-1.5">
                    <Icon name="format_quote" className="text-[16px]" />
                    <span>
                      {lang === 'en'
                        ? 'Direct citations from source'
                        : 'Citas directas de la fuente original'}
                    </span>
                  </span>
                  {activeAnalysis.actionSheet.citations.map((cit, idx) => (
                    <div
                      key={`${cit.id}-${idx}`}
                      className="p-2 rounded-xs bg-surface border border-outline-variant text-label-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono text-mono-sm text-on-info-container">
                          [{cit.id}] {cit.claim}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant">
                          {cit.sourceLocation}
                        </span>
                      </div>
                      <p className="italic text-on-surface mt-0.5">«{cit.verbatimQuote}»</p>
                    </div>
                  ))}
                </div>
              )}
            <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-md border-t border-outline-variant">
              {(savedToPocketNotice || copiedNotice) && (
                <span className="font-label text-label-sm text-primary mr-auto">
                  {copiedNotice
                    ? lang === 'en'
                      ? 'Copied to clipboard!'
                      : '¡Copiado al portapapeles!'
                    : lang === 'en'
                    ? 'Saved to AgroPocket!'
                    : '¡Guardado en AgroPocket!'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  const text = `${activeAnalysis.actionSheet.title}\n\n${activeAnalysis.actionSheet.problem}\n${activeAnalysis.actionSheet.action}\nMateriales: ${activeAnalysis.actionSheet.materials}\nPrecauciones: ${activeAnalysis.actionSheet.precautions}`;
                  navigator.clipboard?.writeText(text);
                  setCopiedNotice(true);
                  setTimeout(() => setCopiedNotice(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-sm border border-outline-variant text-on-surface hover:bg-surface-subtle font-label text-label-md"
              >
                <Icon name="content_copy" className="text-[18px]" />
                <span>{lang === 'en' ? 'Copy' : 'Copiar'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    `${activeAnalysis.id}_ficha.txt`,
                    `${activeAnalysis.actionSheet.title}\n\nProblema: ${activeAnalysis.actionSheet.problem}\nAcción: ${activeAnalysis.actionSheet.action}\nMateriales: ${activeAnalysis.actionSheet.materials}\nPrecauciones: ${activeAnalysis.actionSheet.precautions}\n`
                  )
                }
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-sm border border-outline-variant text-on-surface hover:bg-surface-subtle font-label text-label-md"
              >
                <Icon name="download" className="text-[18px]" />
                <span>{lang === 'en' ? 'Download' : 'Descargar'}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveSheet}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                <Icon name="offline_pin" className="text-[18px]" />
                <span>
                  {lang === 'en' ? 'Save to AgroPocket' : 'Guardar en AgroPocket'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActionSheetOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-sm border border-outline-variant text-on-surface hover:bg-surface-subtle font-label text-label-md"
              >
                {lang === 'en' ? 'Close' : 'Cerrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
