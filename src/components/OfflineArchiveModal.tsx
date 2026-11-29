import React, { useState } from 'react';
import { Icon } from './Icon';
import { Lang, OfflineAnalysisArchive, Tone } from '../types';
import { exportArchiveToPdf, exportSingleCardToPdf } from '../utils/pdfExport';

interface OfflineArchiveModalProps {
  archive: OfflineAnalysisArchive | null;
  lang: Lang;
  onClose: () => void;
  onOpenInAgroPocket?: (archiveId: string) => void;
  onDeleteArchive?: (archiveId: string) => void;
}

function toneBadgeClass(tone: Tone): string {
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

export function downloadArchiveBundleText(archive: OfflineAnalysisArchive, lang: Lang) {
  const { analysis } = archive;
  const cardsText = (analysis.cards || [])
    .map((c, idx) => {
      const steps = c.steps.map((s, si) => `  ${si + 1}. ${s}`).join('\n');
      const cites = (c.citations || [])
        .map(
          (cit) =>
            `  - [${cit.id}] ${cit.claim}: "${cit.verbatimQuote}" (${cit.sourceLocation})`
        )
        .join('\n');
      return `--- ${lang === 'en' ? 'CARD' : 'FICHA'} ${idx + 1}: ${c.title} (${c.cardType}) ---\n${c.summary}\n${
        lang === 'en' ? 'Steps:' : 'Pasos:'
      }\n${steps}\n${lang === 'en' ? 'Materials:' : 'Materiales:'} ${c.materials}\n${
        lang === 'en' ? 'Precautions:' : 'Precauciones:'
      } ${c.precautions}${
        cites
          ? `\n${lang === 'en' ? 'Source Citations:' : 'Citas de la fuente:'}\n${cites}`
          : ''
      }`;
    })
    .join('\n\n');

  const findingsText = analysis.findings
    .map(
      (f) =>
        `- [${f.metric}] ${f.text}${
          f.verbatimQuote ? `\n  "${f.verbatimQuote}" (${f.sourceLocation || ''})` : ''
        }`
    )
    .join('\n');

  const recText = analysis.recommendations
    .map((r) => `- (${r.tag}) ${r.title}: ${r.description}`)
    .join('\n');

  const fullText = [
    `AGROPOCKET OFFLINE — ${analysis.id}`,
    `${analysis.title}`,
    `${lang === 'en' ? 'Document:' : 'Documento:'} ${analysis.fileName} (${analysis.fileSizeLabel})`,
    `${lang === 'en' ? 'Crop / Municipality:' : 'Cultivo / Municipio:'} ${analysis.crop} • ${analysis.municipality}`,
    `${lang === 'en' ? 'Saved offline:' : 'Guardado offline:'} ${archive.savedAt} (${archive.sizeMb} MB)`,
    '',
    `== ${lang === 'en' ? 'EXECUTIVE SUMMARY' : 'RESUMEN EJECUTIVO'} ==`,
    analysis.executiveSummary,
    '',
    `== ${lang === 'en' ? 'KEY FINDINGS' : 'HALLAZGOS CLAVE'} ==`,
    findingsText,
    '',
    `== ${lang === 'en' ? 'PRELIMINARY DIAGNOSIS' : 'DIAGNÓSTICO PRELIMINAR'} (${analysis.riskLevel}) ==`,
    analysis.preliminaryDiagnosis,
    '',
    `== ${lang === 'en' ? 'RECOMMENDATIONS' : 'RECOMENDACIONES'} ==`,
    recText,
    '',
    `== ${lang === 'en' ? 'ADAPTED TECHNICAL CARDS' : 'FICHAS TÉCNICAS ADAPTADAS'} ==`,
    cardsText || `${analysis.actionSheet.title}\n${analysis.actionSheet.problem}\n${analysis.actionSheet.action}`,
  ].join('\n');

  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${analysis.id}_${analysis.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const OfflineArchiveModal: React.FC<OfflineArchiveModalProps> = ({
  archive,
  lang,
  onClose,
  onOpenInAgroPocket,
  onDeleteArchive,
}) => {
  const [viewMode, setViewMode] = useState<'summary' | 'cards'>('summary');

  if (!archive) return null;
  const { analysis } = archive;
  const cards = analysis.cards || [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
    >
      <div className="bg-surface border border-outline-variant rounded-xl max-w-3xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md max-h-[88vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-gutter-md">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                <Icon name="offline_pin" className="text-[14px]" />
                <span>AgroPocket Offline • {archive.sizeMb} MB</span>
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                {analysis.id}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">
                {archive.savedAt}
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-on-surface mt-1.5">
              {analysis.title}
            </h2>
            <p className="font-label text-label-sm text-on-surface-variant mt-0.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <Icon name="description" className="text-[15px] text-primary" />
                <span>{analysis.fileName}</span>
              </span>
              <span>•</span>
              <span>{analysis.fileSizeLabel}</span>
              <span>•</span>
              <span>
                {analysis.crop} ({analysis.municipality})
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle shrink-0"
            aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        {/* View Switcher: Summary vs Technical Cards */}
        <div className="flex items-center gap-2 bg-surface-subtle border border-outline-variant rounded-md p-1">
          <button
            type="button"
            onClick={() => setViewMode('summary')}
            className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-xs font-label text-label-md transition-colors ${
              viewMode === 'summary'
                ? 'bg-surface text-primary border border-outline-variant shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {lang === 'en' ? 'Executive Summary & Diagnosis' : 'Resumen y Diagnóstico'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-xs font-label text-label-md transition-colors ${
              viewMode === 'cards'
                ? 'bg-surface text-primary border border-outline-variant shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {lang === 'en'
              ? `Technical Cards (${cards.length})`
              : `Fichas Técnicas (${cards.length})`}
          </button>
        </div>

        {viewMode === 'summary' ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant">
              <h3 className="font-label text-label-lg text-on-surface">
                {lang === 'en' ? 'Executive Summary' : 'Resumen Ejecutivo'}
              </h3>
              <p className="font-body text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                {analysis.executiveSummary}
              </p>
            </div>

            {analysis.findings.length > 0 && (
              <div>
                <h3 className="font-label text-label-lg text-on-surface mb-2">
                  {lang === 'en' ? 'Key Findings' : 'Hallazgos Principales'}
                </h3>
                <ul className="flex flex-col gap-2">
                  {analysis.findings.map((f, i) => (
                    <li
                      key={i}
                      className="flex flex-col gap-1 p-2.5 rounded-sm bg-surface-subtle border border-outline-variant font-body text-body-md text-on-surface-variant"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-xs font-mono text-mono-sm shrink-0 tabular-nums ${toneBadgeClass(
                            f.tone
                          )}`}
                        >
                          {f.metric}
                        </span>
                        <span>{f.text}</span>
                      </div>
                      {f.verbatimQuote && (
                        <div className="pl-2 border-l-2 border-info text-label-sm">
                          <span className="italic block">«{f.verbatimQuote}»</span>
                          {f.sourceLocation && (
                            <span className="font-mono text-mono-sm text-primary">
                              {f.sourceLocation}
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="p-gutter-md rounded-md bg-warning-container/40 border border-warning/30">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-label text-label-lg text-on-surface">
                  {lang === 'en' ? 'Preliminary Assessment' : 'Diagnóstico Preliminar'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                  {analysis.riskLevel}
                </span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant mt-1.5">
                {analysis.preliminaryDiagnosis}
              </p>
            </div>

            {analysis.recommendations.length > 0 && (
              <div>
                <h3 className="font-label text-label-lg text-on-surface mb-2">
                  {lang === 'en' ? 'Technical Recommendations' : 'Recomendaciones Técnicas'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {analysis.recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant"
                    >
                      <span
                        className={`inline-block px-2 py-0.5 rounded-xs font-label text-label-sm ${toneBadgeClass(
                          rec.tone
                        )}`}
                      >
                        {rec.tag}
                      </span>
                      <p className="font-label text-label-md text-on-surface mt-1.5">
                        {rec.title}
                      </p>
                      <p className="font-body text-body-md text-on-surface-variant mt-1">
                        {rec.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {cards.length === 0 ? (
              <div className="p-gutter-md rounded-md bg-surface-subtle border border-outline-variant">
                <h3 className="font-label text-label-lg text-on-surface">
                  {analysis.actionSheet.title}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {analysis.actionSheet.problem}
                </p>
                <p className="font-body text-body-md text-on-surface mt-2">
                  <strong>{lang === 'en' ? 'Action:' : 'Acción:'}</strong>{' '}
                  {analysis.actionSheet.action}
                </p>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  <strong>{lang === 'en' ? 'Materials:' : 'Materiales:'}</strong>{' '}
                  {analysis.actionSheet.materials}
                </p>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  <strong>{lang === 'en' ? 'Precautions:' : 'Precauciones:'}</strong>{' '}
                  {analysis.actionSheet.precautions}
                </p>
              </div>
            ) : (
              cards.map((card, idx) => (
                <article
                  key={card.id}
                  className="p-gutter-lg rounded-md bg-surface-subtle border border-outline-variant flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-xs font-label text-label-sm ${toneBadgeClass(
                          card.tone
                        )}`}
                      >
                        {lang === 'en' ? `Card ${idx + 1}` : `Ficha ${idx + 1}`} • {card.cardType}
                      </span>
                      {card.verifiedByHuman && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                          <Icon name="verified_user" className="text-[13px]" />
                          <span>{lang === 'en' ? 'Human verified' : 'Verificada'}</span>
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        exportSingleCardToPdf(card, analysis.id, analysis.municipality, lang)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle text-on-surface font-label text-label-sm"
                      title={lang === 'en' ? 'Export card as PDF' : 'Exportar ficha en PDF'}
                    >
                      <Icon name="picture_as_pdf" className="text-[15px] text-primary" />
                      <span>PDF</span>
                    </button>
                  </div>
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {card.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {card.summary}
                  </p>
                  <ol className="list-decimal pl-5 flex flex-col gap-1 font-body text-body-md text-on-surface">
                    {card.steps.map((step, si) => (
                      <li key={si}>{step}</li>
                    ))}
                  </ol>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-outline-variant font-body text-body-md">
                    <p className="text-on-surface-variant">
                      <strong className="text-on-surface">
                        {lang === 'en' ? 'Materials:' : 'Materiales:'}
                      </strong>{' '}
                      {card.materials}
                    </p>
                    <p className="text-on-surface-variant">
                      <strong className="text-on-surface">
                        {lang === 'en' ? 'Precautions:' : 'Precauciones:'}
                      </strong>{' '}
                      {card.precautions}
                    </p>
                  </div>
                  {card.citations && card.citations.length > 0 && (
                    <div className="pt-2 border-t border-outline-variant flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-primary">
                        {lang === 'en'
                          ? `Direct source citations (${card.citations.length})`
                          : `Citas directas de la fuente (${card.citations.length})`}
                      </span>
                      {card.citations.map((cit, ci) => (
                        <div
                          key={`${cit.id}-${ci}`}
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
                </article>
              ))
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-outline-variant">
          <div className="flex flex-wrap items-center gap-2">
            {onDeleteArchive && (
              <button
                type="button"
                onClick={() => {
                  onDeleteArchive(archive.id);
                  onClose();
                }}
                className="min-h-[42px] px-3 py-2 rounded-sm border border-danger/40 text-on-danger-container hover:bg-danger-container font-label text-label-md"
              >
                {lang === 'en' ? 'Remove from offline' : 'Eliminar de offline'}
              </button>
            )}
            {onOpenInAgroPocket && (
              <button
                type="button"
                onClick={() => {
                  onOpenInAgroPocket(archive.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm border border-primary text-primary hover:bg-primary-container/50 font-label text-label-md"
              >
                <Icon name="download_for_offline" className="text-[18px]" />
                <span>
                  {lang === 'en' ? 'Open in AgroPocket' : 'Abrir en AgroPocket'}
                </span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportArchiveToPdf(archive, lang)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-sm bg-primary-container text-on-primary-container hover:opacity-90 font-label text-label-md"
            >
              <Icon name="picture_as_pdf" className="text-[18px]" />
              <span>{lang === 'en' ? 'Export PDF' : 'Exportar PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadArchiveBundleText(archive, lang)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-sm border border-outline-variant text-on-surface hover:bg-surface-subtle font-label text-label-md"
              title={lang === 'en' ? 'Download plain text (.txt)' : 'Descargar texto plano (.txt)'}
            >
              <Icon name="download" className="text-[18px]" />
              <span>.txt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
            >
              {lang === 'en' ? 'Close' : 'Cerrar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
