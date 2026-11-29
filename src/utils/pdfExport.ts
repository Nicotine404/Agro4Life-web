import { jsPDF } from 'jspdf';
import { AdaptedCard, AgroPocketGuide, Lang, OfflineAnalysisArchive } from '../types';

function toPdfSafeText(input: string | undefined | null): string {
  if (!input) return '';
  return input
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2026/g, '...')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ')
    // Strip unsupported astral characters (e.g. emojis) outside BMP / WinAnsi range
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, ' ');
}

function safeFileSlug(title: string): string {
  return (title || 'AgroPocket_Ficha')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 54);
}

class PdfDocBuilder {
  doc: jsPDF;
  y: number;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly margin = 16;
  readonly contentWidth: number;
  readonly footerText: string;

  constructor(footerText: string) {
    this.doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.contentWidth = this.pageWidth - this.margin * 2;
    this.y = this.margin;
    this.footerText = toPdfSafeText(footerText);
  }

  ensureSpace(neededMm: number) {
    if (this.y + neededMm > this.pageHeight - 18) {
      this.doc.addPage();
      this.y = this.margin;
    }
  }

  addBrandBanner(badge: string, title: string, subtitle: string) {
    const cleanTitle = toPdfSafeText(title);
    const cleanSub = toPdfSafeText(subtitle);
    const titleLines = this.doc.splitTextToSize(cleanTitle, this.contentWidth - 10);
    const subLines = this.doc.splitTextToSize(cleanSub, this.contentWidth - 10);
    const boxHeight = 14 + titleLines.length * 6.5 + subLines.length * 4.5 + 4;

    this.doc.setFillColor(234, 243, 236); // #EAF3EC mint
    this.doc.setDrawColor(143, 174, 150); // #8FAE96 sage
    this.doc.roundedRect(this.margin, this.y, this.contentWidth, boxHeight, 3, 3, 'FD');

    this.doc.setFillColor(23, 76, 53); // #174C35 primary
    this.doc.rect(this.margin, this.y, 3, boxHeight, 'F');

    let innerY = this.y + 7;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(23, 76, 53);
    this.doc.text(toPdfSafeText(badge).toUpperCase(), this.margin + 6, innerY);

    innerY += 6;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(14);
    this.doc.setTextColor(37, 45, 40);
    this.doc.text(titleLines, this.margin + 6, innerY);
    innerY += titleLines.length * 6.5;

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9);
    this.doc.setTextColor(104, 115, 108);
    this.doc.text(subLines, this.margin + 6, innerY);

    this.y += boxHeight + 7;
  }

  addSectionHeading(text: string) {
    this.ensureSpace(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(11.5);
    this.doc.setTextColor(23, 76, 53);
    this.doc.text(toPdfSafeText(text), this.margin, this.y);
    this.y += 2;
    this.doc.setDrawColor(218, 228, 220);
    this.doc.line(this.margin, this.y, this.pageWidth - this.margin, this.y);
    this.y += 5;
  }

  addParagraph(text: string, fontSize = 9.8, color: [number, number, number] = [37, 45, 40]) {
    const clean = toPdfSafeText(text);
    if (!clean) return;
    const lines = this.doc.splitTextToSize(clean, this.contentWidth);
    const lineHeight = fontSize * 0.45;
    for (const line of lines) {
      this.ensureSpace(lineHeight + 2);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(fontSize);
      this.doc.setTextColor(...color);
      this.doc.text(line, this.margin, this.y);
      this.y += lineHeight;
    }
    this.y += 2.5;
  }

  addBullet(label: string, text: string) {
    const clean = toPdfSafeText(`${label ? `[${label}] ` : ''}${text}`);
    const lines = this.doc.splitTextToSize(clean, this.contentWidth - 5);
    const lineHeight = 4.6;
    this.ensureSpace(lines.length * lineHeight + 2);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(37, 45, 40);
    this.doc.text('*', this.margin + 1, this.y);
    this.doc.text(lines, this.margin + 5, this.y);
    this.y += lines.length * lineHeight + 1.5;
  }

  addTechnicalCard(card: AdaptedCard, index: number, lang: Lang) {
    const verifiedTag = card.verifiedByHuman
      ? lang === 'en'
        ? ' [VERIFIED]'
        : ' [VERIFICADA]'
      : '';
    const cardLabel = `${lang === 'en' ? 'TECHNICAL CARD' : 'FICHA TECNICA'} #${index + 1} - ${card.cardType}${verifiedTag}`;
    const titleLines = this.doc.splitTextToSize(toPdfSafeText(card.title), this.contentWidth - 10);
    const summaryLines = this.doc.splitTextToSize(toPdfSafeText(card.summary), this.contentWidth - 10);
    const stepLinesList = card.steps.map((s, idx) =>
      this.doc.splitTextToSize(toPdfSafeText(`${idx + 1}. ${s}`), this.contentWidth - 12)
    );
    const matLines = this.doc.splitTextToSize(
      toPdfSafeText(`${lang === 'en' ? 'Materials:' : 'Materiales:'} ${card.materials}`),
      this.contentWidth - 10
    );
    const precLines = this.doc.splitTextToSize(
      toPdfSafeText(`${lang === 'en' ? 'Precautions:' : 'Precauciones:'} ${card.precautions}`),
      this.contentWidth - 10
    );

    const stepsHeight = stepLinesList.reduce((sum, l) => sum + l.length * 4.4 + 1, 0);
    const totalHeight =
      14 +
      titleLines.length * 5.2 +
      summaryLines.length * 4.4 +
      stepsHeight +
      matLines.length * 4.4 +
      precLines.length * 4.4 +
      10;

    this.ensureSpace(Math.min(totalHeight, 95));

    // If card is very tall, render cleanly in flow with subtle left accent bar
    const startY = this.y;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(57, 134, 90);
    this.doc.text(toPdfSafeText(cardLabel).toUpperCase(), this.margin + 4, this.y + 4);
    this.y += 8.5;

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(11);
    this.doc.setTextColor(37, 45, 40);
    this.doc.text(titleLines, this.margin + 4, this.y);
    this.y += titleLines.length * 5.2 + 1.5;

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(80, 90, 84);
    this.doc.text(summaryLines, this.margin + 4, this.y);
    this.y += summaryLines.length * 4.4 + 2.5;

    for (const sLines of stepLinesList) {
      this.ensureSpace(sLines.length * 4.4 + 3);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(9.5);
      this.doc.setTextColor(37, 45, 40);
      this.doc.text(sLines, this.margin + 6, this.y);
      this.y += sLines.length * 4.4 + 1.2;
    }
    this.y += 1.5;

    this.ensureSpace(matLines.length * 4.4 + precLines.length * 4.4 + 6);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9);
    this.doc.setTextColor(23, 76, 53);
    this.doc.text(matLines, this.margin + 4, this.y);
    this.y += matLines.length * 4.3 + 1.5;

    this.doc.setTextColor(92, 65, 12);
    this.doc.text(precLines, this.margin + 4, this.y);
    this.y += precLines.length * 4.3 + 3;

    const citations = card.citations || [];
    if (citations.length > 0) {
      this.ensureSpace(10);
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(26, 79, 122);
      this.doc.text(
        toPdfSafeText(
          lang === 'en'
            ? 'Direct Source Citations (Human-in-the-Loop):'
            : 'Citas Directas de la Fuente (Human-in-the-Loop):'
        ),
        this.margin + 4,
        this.y
      );
      this.y += 4.2;

      for (const cit of citations) {
        const citeText = toPdfSafeText(
          `[${cit.id}] ${cit.claim}: "${cit.verbatimQuote}" (${cit.sourceLocation})`
        );
        const citeLines = this.doc.splitTextToSize(citeText, this.contentWidth - 10);
        this.ensureSpace(citeLines.length * 4.0 + 3);
        this.doc.setFont('helvetica', 'italic');
        this.doc.setFontSize(8.3);
        this.doc.setTextColor(70, 82, 75);
        this.doc.text(citeLines, this.margin + 5, this.y);
        this.y += citeLines.length * 3.9 + 1.4;
      }
      this.y += 1.5;
    }

    if (this.doc.getCurrentPageInfo().pageNumber === this.doc.getNumberOfPages()) {
      const boxEndY = this.y;
      if (boxEndY > startY + 5) {
        this.doc.setDrawColor(143, 174, 150);
        this.doc.line(this.margin, startY + 1, this.margin, boxEndY - 2);
      }
    }
    this.y += 3;
  }

  save(fileName: string) {
    const totalPages = this.doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      this.doc.setPage(i);
      this.doc.setDrawColor(233, 238, 234);
      this.doc.line(this.margin, this.pageHeight - 13, this.pageWidth - this.margin, this.pageHeight - 13);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      this.doc.setTextColor(104, 115, 108);
      this.doc.text(this.footerText, this.margin, this.pageHeight - 8);
      this.doc.text(`${i} / ${totalPages}`, this.pageWidth - this.margin - 8, this.pageHeight - 8);
    }
    this.doc.save(fileName);
  }
}

export function exportArchiveToPdf(archive: OfflineAnalysisArchive, lang: Lang): void {
  const { analysis } = archive;
  const builder = new PdfDocBuilder(
    `Agro4Life - AgroPocket Offline | ${analysis.id} | ${archive.savedAt}`
  );

  const badge =
    lang === 'en'
      ? `AgroPocket Offline Technical Pack (${analysis.id})`
      : `AgroPocket Offline - Ficha y Resumen Tecnico (${analysis.id})`;

  const subtitle = `${analysis.crop} | ${analysis.municipality} | ${
    analysis.fileName || (lang === 'en' ? 'Uploaded material' : 'Material analizado')
  } | ${archive.savedAt}`;

  builder.addBrandBanner(badge, analysis.title, subtitle);

  builder.addSectionHeading(
    lang === 'en' ? '1. Executive Summary' : '1. Resumen Ejecutivo'
  );
  builder.addParagraph(analysis.executiveSummary);

  if (analysis.summaryCitations && analysis.summaryCitations.length > 0) {
    for (const cit of analysis.summaryCitations) {
      builder.addBullet(
        cit.id,
        `"${cit.verbatimQuote}" (${cit.sourceLocation})`
      );
    }
    builder.y += 1;
  }

  if (analysis.findings.length > 0) {
    builder.addSectionHeading(
      lang === 'en' ? '2. Key Findings' : '2. Hallazgos Principales'
    );
    for (const f of analysis.findings) {
      const quoteSuffix = f.verbatimQuote
        ? ` | "${f.verbatimQuote}" (${f.sourceLocation || ''})`
        : '';
      builder.addBullet(f.metric, `${f.text}${quoteSuffix}`);
    }
    builder.y += 2;
  }

  builder.addSectionHeading(
    lang === 'en'
      ? `3. Preliminary Assessment (${analysis.riskLevel})`
      : `3. Diagnostico Preliminar (${analysis.riskLevel})`
  );
  builder.addParagraph(analysis.preliminaryDiagnosis);

  if (analysis.recommendations.length > 0) {
    builder.addSectionHeading(
      lang === 'en' ? '4. Technical Recommendations' : '4. Recomendaciones Tecnicas'
    );
    for (const r of analysis.recommendations) {
      builder.addBullet(r.tag, `${r.title}: ${r.description}`);
    }
    builder.y += 2;
  }

  const cards = analysis.cards || [];
  builder.addSectionHeading(
    lang === 'en'
      ? `5. Adapted Technical Cards (${cards.length})`
      : `5. Fichas Tecnicas Adaptadas (${cards.length})`
  );

  if (cards.length > 0) {
    cards.forEach((card, idx) => builder.addTechnicalCard(card, idx, lang));
  } else {
    builder.addBullet(analysis.actionSheet.title, analysis.actionSheet.problem);
    builder.addParagraph(`${lang === 'en' ? 'Action:' : 'Accion:'} ${analysis.actionSheet.action}`);
    builder.addParagraph(`${lang === 'en' ? 'Materials:' : 'Materiales:'} ${analysis.actionSheet.materials}`);
    builder.addParagraph(`${lang === 'en' ? 'Precautions:' : 'Precauciones:'} ${analysis.actionSheet.precautions}`);
  }

  const fileName = `${analysis.id}_${safeFileSlug(analysis.title)}_AgroPocket.pdf`;
  builder.save(fileName);
}

export function exportSingleCardToPdf(
  card: AdaptedCard,
  analysisId: string,
  municipality: string,
  lang: Lang
): void {
  const builder = new PdfDocBuilder(
    `Agro4Life - AgroPocket Offline | ${analysisId} | ${municipality}`
  );
  builder.addBrandBanner(
    `AgroPocket Offline | ${card.cardType}`,
    card.title,
    `${analysisId} | ${municipality}`
  );
  builder.addTechnicalCard(card, 0, lang);
  const fileName = `${analysisId}_${safeFileSlug(card.title)}_Ficha.pdf`;
  builder.save(fileName);
}

export function exportGuideToPdf(guide: AgroPocketGuide, lang: Lang): void {
  const title = lang === 'en' ? guide.title_en : guide.title_es;
  const category = lang === 'en' ? guide.categoryLabel_en : guide.categoryLabel_es;
  const updated = lang === 'en' ? guide.updated_en : guide.updated_es;
  const content = lang === 'en' ? guide.content_en : guide.content_es;

  const builder = new PdfDocBuilder(`Agro4Life - AgroPocket Offline | ${category} | ${updated}`);
  builder.addBrandBanner(`AgroPocket Offline - ${category}`, title, `${updated} | ${guide.sizeMb} MB`);
  builder.addSectionHeading(lang === 'en' ? 'Technical Summary' : 'Resumen Tecnico');
  builder.addParagraph(content);

  for (const sec of guide.sections || []) {
    builder.addSectionHeading(lang === 'en' ? sec.heading_en : sec.heading_es);
    builder.addParagraph(lang === 'en' ? sec.body_en : sec.body_es);
  }

  const fileName = `${safeFileSlug(title)}_AgroPocket.pdf`;
  builder.save(fileName);
}
