import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import AdmZip from 'adm-zip';
import { GoogleGenAI, Type } from '@google/genai';
import {
  db,
  UPLOADS_DIR,
  DbUserRow,
  computeInitials,
  hashPassword,
  verifyPassword,
  createSession,
  getUserBySessionToken,
  deleteSessionByToken,
  sanitizeUserProfile,
  isValidSavedImageRef,
  saveValidatedImageFile,
  listForumPosts,
} from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

let cachedKey: string | undefined;
let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('MISSING_GEMINI_API_KEY');
    throw err;
  }
  if (!cachedAi || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastError;
}

function parseJsonSafe<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  if (!cleaned) return fallback;
  return JSON.parse(cleaned) as T;
}

const uploadDir = path.join(os.tmpdir(), 'agro4life-uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 80 * 1024 * 1024, // 80 MB max for AI analysis materials
  },
});

const imageUpload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max for profile & forum images
  },
});

const app = express();
app.use(express.json({ limit: '25mb' }));

const ALLOWED_FORUM_CATEGORIES = new Set([
  'soya',
  'maiz',
  'cana',
  'ganaderia',
  'arroz',
  'suelos',
  'plagas',
]);

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAuth(req: express.Request, res: express.Response): DbUserRow | null {
  const token = extractBearerToken(req);
  const user = getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({
      error: 'Debes iniciar sesión para realizar esta acción.',
    });
    return null;
  }
  return user;
}

function isVideoUpload(file: Express.Multer.File): boolean {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();
  return (
    mime.startsWith('video/') ||
    ['.mp4', '.mov', '.webm', '.avi', '.mkv', '.m4v', '.flv', '.wmv'].includes(ext)
  );
}

function stripXmlTags(raw: string): string {
  return raw
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|tr|br|w:p)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function extractTextFromArchive(filePath: string, ext: string): string {
  const zip = new AdmZip(filePath);
  const entries = zip.getEntries();
  if (ext === '.docx') {
    const docEntry = entries.find((e) => e.entryName === 'word/document.xml');
    if (!docEntry) {
      throw new Error('Could not find document text inside DOCX file.');
    }
    return stripXmlTags(docEntry.getData().toString('utf8'));
  }

  // .epub
  const htmlEntries = entries
    .filter(
      (e) =>
        !e.isDirectory &&
        /\.(xhtml|html|htm|xml)$/i.test(e.entryName) &&
        !/META-INF|container\.xml|toc\.ncx/i.test(e.entryName)
    )
    .sort((a, b) => a.entryName.localeCompare(b.entryName));

  const chunks: string[] = [];
  for (const entry of htmlEntries) {
    const txt = stripXmlTags(entry.getData().toString('utf8'));
    if (txt.length > 20) chunks.push(txt);
    if (chunks.join('\n\n').length > 350000) break;
  }
  const combined = chunks.join('\n\n').slice(0, 350000);
  if (!combined) {
    throw new Error('Could not extract readable text from EPUB book.');
  }
  return combined;
}

function resolveMimeType(file: Express.Multer.File): string {
  const ext = path.extname(file.originalname).toLowerCase();
  const extMap: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.txt': 'text/plain',
    '.md': 'text/markdown',
    '.csv': 'text/csv',
    '.json': 'application/json',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.flac': 'audio/flac',
    '.mp4': 'video/mp4',
    '.mov': 'video/quicktime',
    '.mpeg': 'video/mpeg',
    '.avi': 'video/x-msvideo',
    '.webm': file.mimetype.startsWith('audio/') ? 'audio/webm' : 'video/webm',
  };
  if (extMap[ext]) return extMap[ext];
  if (file.mimetype && file.mimetype !== 'application/octet-stream') {
    return file.mimetype;
  }
  return 'application/octet-stream';
}

const CITATION_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: 'Short marker like C1, C2, C3' },
    claim: { type: Type.STRING, description: 'The specific statement, dosage, step, or fact in the card/summary being supported' },
    verbatimQuote: {
      type: Type.STRING,
      description: 'Exact verbatim quote copied from the source text/document, or exact spoken transcript phrase for audio/video, or exact visual observation for images. Never paraphrase or invent.',
    },
    sourceLocation: {
      type: Type.STRING,
      description: 'Exact location in the original source (e.g. "Pág. 3, párr. 2", "Cap. 4", "Texto pegado, línea 3", "Audio 00:42–01:05", "Imagen: envés foliar").',
    },
    sourceLabel: { type: Type.STRING, description: 'File name or source title' },
  },
  required: ['id', 'claim', 'verbatimQuote', 'sourceLocation', 'sourceLabel'],
};

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Short descriptive analysis title strictly grounded in the source' },
    tags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          tone: { type: Type.STRING, description: 'danger | primary | info | warning' },
        },
        required: ['label', 'tone'],
      },
    },
    executiveSummary: {
      type: Type.STRING,
      description: 'Grounded executive summary referencing citations with inline markers like [C1], [C2]. Only facts explicitly supported by the source.',
    },
    summaryCitations: {
      type: Type.ARRAY,
      description: 'Direct verbatim quotes from the uploaded/pasted source supporting the executiveSummary and preliminaryDiagnosis.',
      items: CITATION_ITEM_SCHEMA,
    },
    findings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          metric: { type: Type.STRING, description: 'Short numeric/badge metric explicitly stated in the source e.g. 8%, 22 °C, Cap. 4' },
          text: { type: Type.STRING },
          tone: { type: Type.STRING, description: 'warning | info | primary | danger' },
          verbatimQuote: {
            type: Type.STRING,
            description: 'Direct verbatim quote from the original source proving this finding',
          },
          sourceLocation: {
            type: Type.STRING,
            description: 'Exact location in the source (page, section, timestamp, or visual region)',
          },
        },
        required: ['metric', 'text', 'tone', 'verbatimQuote', 'sourceLocation'],
      },
    },
    riskLevel: { type: Type.STRING, description: 'Short risk or priority classification label grounded in source evidence' },
    riskTone: { type: Type.STRING, description: 'warning | danger | info | primary' },
    preliminaryDiagnosis: { type: Type.STRING },
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tag: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          tone: { type: Type.STRING, description: 'primary | info' },
          verbatimQuote: {
            type: Type.STRING,
            description: 'Direct verbatim quote from the source supporting this recommendation',
          },
          sourceLocation: {
            type: Type.STRING,
            description: 'Exact location in the source (page, section, paragraph, or timestamp)',
          },
        },
        required: ['tag', 'title', 'description', 'tone', 'verbatimQuote', 'sourceLocation'],
      },
    },
    sources: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          badge: { type: Type.STRING },
          tone: { type: Type.STRING, description: 'info | primary' },
        },
        required: ['title', 'badge', 'tone'],
      },
    },
    actionSheet: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        problem: { type: Type.STRING },
        action: { type: Type.STRING },
        materials: { type: Type.STRING },
        precautions: { type: Type.STRING },
        citations: {
          type: Type.ARRAY,
          description: 'Direct verbatim quotes from the source backing each claim in the actionSheet',
          items: CITATION_ITEM_SCHEMA,
        },
      },
      required: ['title', 'problem', 'action', 'materials', 'precautions', 'citations'],
    },
    cards: {
      type: Type.ARRAY,
      description: 'Practical field/study cards strictly synthesized from the uploaded/pasted source with direct verbatim citations per claim for human-in-the-loop verification',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          cardType: { type: Type.STRING, description: 'e.g. Acción rápida, Resumen clave, Diagnóstico y síntomas, Protocolo de campo' },
          title: { type: Type.STRING },
          summary: { type: Type.STRING, description: 'Include inline citation markers like [C1] matching the citations array' },
          steps: {
            type: Type.ARRAY,
            description: 'Each step should reflect source content only and can include [C1], [C2] markers',
            items: { type: Type.STRING },
          },
          materials: { type: Type.STRING, description: 'Only materials explicitly mentioned in the source; otherwise write "No especificado en la fuente" / "Not specified in source"' },
          precautions: { type: Type.STRING, description: 'Only precautions explicitly mentioned in the source; otherwise write "No especificado en la fuente" / "Not specified in source"' },
          tone: { type: Type.STRING, description: 'primary | info | warning | danger' },
          citations: {
            type: Type.ARRAY,
            description: 'MANDATORY: Direct verbatim quotes from the original source for EVERY key fact, number, step, material, and precaution included in this card',
            items: CITATION_ITEM_SCHEMA,
          },
        },
        required: ['id', 'cardType', 'title', 'summary', 'steps', 'materials', 'precautions', 'tone', 'citations'],
      },
    },
  },
  required: [
    'title',
    'tags',
    'executiveSummary',
    'summaryCitations',
    'findings',
    'riskLevel',
    'riskTone',
    'preliminaryDiagnosis',
    'recommendations',
    'sources',
    'actionSheet',
    'cards',
  ],
};

function handleGeminiError(err: unknown, res: express.Response, lang: string = 'es') {
  console.error('Gemini API error:', err);
  const message = err instanceof Error ? err.message : 'Error running Gemini analysis.';
  const isEn = lang === 'en';

  if (message === 'MISSING_GEMINI_API_KEY') {
    return res.status(503).json({
      error: isEn
        ? 'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.'
        : 'La clave de Gemini (GEMINI_API_KEY) aún no está configurada. Agrégala en el panel Settings > Secrets (Ajustes > Secretos).',
    });
  }

  if (
    message.includes('403') ||
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID') ||
    message.includes('API key not valid')
  ) {
    return res.status(403).json({
      error: isEn
        ? 'Invalid or unauthorized Gemini API key. Please check GEMINI_API_KEY in Settings > Secrets.'
        : 'La clave de Gemini es inválida o no tiene permisos. Verifica GEMINI_API_KEY en Settings > Secrets.',
    });
  }

  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: isEn
        ? 'Gemini API rate limit or quota exceeded. Wait a moment or check your key in Settings > Secrets.'
        : 'Se alcanzó el límite o cuota de la API de Gemini. Espera un momento o revisa tu clave en Settings > Secrets.',
    });
  }

  const status = message.includes('400') || message.includes('INVALID_ARGUMENT') ? 400 : 500;
  return res.status(status).json({ error: message });
}

app.get('/api/health/ai', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  res.json({ configured, model: GEMINI_MODEL });
});

app.post('/api/analyze', upload.single('file'), async (req, res) => {
  const uploadedFile = req.file;
  let geminiUploadedFileName: string | null = null;
  let activeAi: GoogleGenAI | null = null;
  const reqLang = String(req.body?.lang || 'es');

  try {
    activeAi = getGeminiClient();

    const {
      crop,
      analysisType,
      municipality,
      context = '',
      pastedText = '',
      lang = 'es',
      inputKind = 'file',
      cardCount = '3',
    } = req.body ?? {};

    if (!crop || !analysisType || !municipality) {
      return res.status(400).json({
        error: 'Missing required fields: crop, analysisType, municipality.',
      });
    }

    if (!uploadedFile && !String(pastedText).trim() && !String(context).trim()) {
      return res.status(400).json({
        error:
          lang === 'en'
            ? 'Please upload a file, record an audio note, paste text/book content, or enter field context.'
            : 'Sube un archivo, graba una nota de audio, pega texto/libro o describe el contexto de campo.',
      });
    }

    const targetLanguage = lang === 'en' ? 'English' : 'Spanish';
    const notSpecifiedText =
      lang === 'en' ? 'Not specified in source' : 'No especificado en la fuente';
    const systemInstruction = `You operate strictly in NotebookLM Grounded Source Mode for Agro4Life (human-in-the-loop verification).
ANTI-HALLUCINATION RULES (MANDATORY):
1. Treat ONLY the uploaded document/book/media, pasted text, and user-provided field context as your ground truth. DO NOT extrapolate, assume, or invent outside facts, chemical dosages, product brands, weather metrics, or steps that are not explicitly present in the provided source(s).
2. If any requested detail (for example: materials, precautions, or exact dosage) is NOT stated in the provided source(s), write "${notSpecifiedText}" instead of guessing or filling from general knowledge.
3. DIRECT VERBATIM CITATIONS FOR HUMAN-IN-THE-LOOP:
   - Every finding in \`findings\`, every recommendation in \`recommendations\`, the \`executiveSummary\` (\`summaryCitations\`), the \`actionSheet\` (\`actionSheet.citations\`), and EVERY adapted card in \`cards\` (\`cards[].citations\`) MUST include direct verbatim quotes (\`verbatimQuote\`) from the source material and exact source locations (\`sourceLocation\`, e.g., page number "Pág. 4, párr. 2", section/chapter "Cap. 4 / Sección 2.1", pasted text line/sentence, audio/video timestamp "00:35–00:52", or image visual region).
   - Inside each card's \`summary\` and \`steps\`, reference the supporting citations inline using markers like [C1], [C2] matching the card's \`citations\` array so a human reviewer can audit every single claim against the exact original quote.
   - Copy \`verbatimQuote\` word-for-word in the source's original wording (or faithful verbatim transcription for audio/video, or concrete objective visual description for images). Never fabricate quotes or citations.
4. Generate ${cardCount} distinct, self-contained "Adapted Cards / Fichas" (in \`cards\`) plus \`actionSheet\`, formatted cleanly for offline review in AgroPocket.
5. Output field values in ${targetLanguage} (while preserving verbatim quotes accurately). Never invent URLs or fake official alerts.`;

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
      | { fileData: { fileUri: string; mimeType: string } }
    > = [];

    let fileLabelForResponse: string | null = null;
    let fileSizeLabel: string | undefined;

    if (uploadedFile) {
      fileLabelForResponse = uploadedFile.originalname;
      const ext = path.extname(uploadedFile.originalname).toLowerCase();
      const sizeMb = (uploadedFile.size / (1024 * 1024)).toFixed(2);
      fileSizeLabel = `${ext.replace('.', '').toUpperCase() || 'FILE'} • ${sizeMb} MB`;
      const mimeType = resolveMimeType(uploadedFile);

      if (ext === '.epub' || ext === '.docx') {
        const extracted = extractTextFromArchive(uploadedFile.path, ext);
        parts.push({
          text: `=== EXTRACTED TEXT FROM ${uploadedFile.originalname} ===\n${extracted}`,
        });
      } else if (
        ext === '.txt' ||
        ext === '.md' ||
        ext === '.csv' ||
        ext === '.json' ||
        ext === '.rtf' ||
        mimeType.startsWith('text/')
      ) {
        const rawText = fs.readFileSync(uploadedFile.path, 'utf8').slice(0, 350000);
        parts.push({
          text: `=== DOCUMENT TEXT (${uploadedFile.originalname}) ===\n${rawText}`,
        });
      } else if (uploadedFile.size <= 12 * 1024 * 1024) {
        const buf = fs.readFileSync(uploadedFile.path);
        parts.push({
          inlineData: {
            mimeType,
            data: buf.toString('base64'),
          },
        });
      } else {
        // Large PDF book, video, or long audio -> Gemini Files API
        const gFile = await callWithRetry(() =>
          activeAi!.files.upload({
            file: uploadedFile.path,
            config: {
              mimeType,
              displayName: uploadedFile.originalname,
            },
          })
        );
        if (!gFile.name || !gFile.uri) {
          throw new Error('Failed to upload large media file to Gemini Files API.');
        }
        geminiUploadedFileName = gFile.name;

        let current = gFile;
        const maxWaitMs = 90000;
        const started = Date.now();
        while (current.state === 'PROCESSING' && Date.now() - started < maxWaitMs) {
          await new Promise((r) => setTimeout(r, 2000));
          current = await activeAi.files.get({ name: gFile.name });
        }
        if (current.state === 'FAILED') {
          throw new Error('Gemini failed to process the uploaded media file.');
        }
        parts.push({
          fileData: {
            fileUri: current.uri || gFile.uri,
            mimeType: current.mimeType || mimeType,
          },
        });
      }
    }

    if (String(pastedText).trim()) {
      parts.push({
        text: `=== USER PROVIDED TEXT / BOOK EXCERPT ===\n${String(pastedText).trim().slice(0, 350000)}`,
      });
      if (!fileLabelForResponse) {
        fileLabelForResponse = lang === 'en' ? 'Text / Book Excerpt' : 'Texto / Fragmento de libro';
        const kb = Math.max(1, Math.round(Buffer.byteLength(String(pastedText), 'utf8') / 1024));
        fileSizeLabel = `TXT • ${kb} KB`;
      }
    }

    const promptText = `Analyze strictly the provided source material using NotebookLM citation rules:
- Crop / Livestock Activity: ${crop}
- Analysis Type: ${analysisType}
- Municipality (Santa Cruz, Bolivia): ${municipality}
- Input Source: ${fileLabelForResponse || 'Field context notes'}
- Additional Field Context: ${String(context).trim() || 'None'}

Requirements:
- Base EVERY claim exclusively on the provided source(s). Do NOT invent external facts.
- If materials or precautions are absent from the source, set them to "${notSpecifiedText}".
- Include exact \`verbatimQuote\` and \`sourceLocation\` in \`summaryCitations\`, every \`findings[]\` item, every \`recommendations[]\` item, \`actionSheet.citations\`, and every \`cards[].citations\` item (referenced as [C1], [C2] inside the card summary/steps).
- Generate ${cardCount} grounded field/study cards (\`cards\`) + \`actionSheet\` strictly in ${targetLanguage}.`;

    parts.push({ text: promptText });

    const response = await callWithRetry(() =>
      activeAi!.models.generateContent({
        model: GEMINI_MODEL,
        contents: { parts },
        config: {
          systemInstruction,
          seed: 42,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        },
      })
    );

    const parsed = parseJsonSafe<Record<string, unknown>>(response.text, {});
    const rawCards = Array.isArray(parsed.cards) ? parsed.cards : [];
    const normalizedCards = rawCards.map((c: Record<string, unknown>, idx: number) => ({
      ...c,
      id: typeof c.id === 'string' && c.id ? c.id : `card-${Date.now()}-${idx + 1}`,
      citations: Array.isArray(c.citations) ? c.citations : [],
      verifiedByHuman: false,
    }));

    return res.json({
      id: `ANL-2026-${String(Math.floor(100 + Math.random() * 899))}`,
      createdAt: new Date().toISOString(),
      crop,
      analysisType,
      municipality,
      fileName: fileLabelForResponse,
      fileSizeLabel,
      inputKind,
      groundingMode: 'notebook_strict',
      ...parsed,
      cards: normalizedCards,
    });
  } catch (err: unknown) {
    return handleGeminiError(err, res, reqLang);
  } finally {
    if (uploadedFile && fs.existsSync(uploadedFile.path)) {
      fs.unlink(uploadedFile.path, () => {});
    }
    if (geminiUploadedFileName && activeAi) {
      activeAi.files.delete({ name: geminiUploadedFileName }).catch(() => {});
    }
  }
});

app.post('/api/analyze/followup', async (req, res) => {
  const reqLang = String(req.body?.lang || 'es');
  try {
    const ai = getGeminiClient();

    const { analysis, question, lang = 'es', createCard = false } = req.body ?? {};
    if (!analysis || !question) {
      return res.status(400).json({ error: 'Missing analysis context or question.' });
    }

    const targetLanguage = lang === 'en' ? 'English' : 'Spanish';
    const notSpecifiedText =
      lang === 'en'
        ? 'Not specified in the analyzed source.'
        : 'No especificado en la fuente analizada.';

    const groundedEvidence = {
      title: analysis.title,
      fileName: analysis.fileName,
      executiveSummary: analysis.executiveSummary,
      summaryCitations: analysis.summaryCitations || [],
      findings: analysis.findings || [],
      preliminaryDiagnosis: analysis.preliminaryDiagnosis,
      recommendations: analysis.recommendations || [],
      cards: (analysis.cards || []).map((c: Record<string, unknown>) => ({
        title: c.title,
        summary: c.summary,
        steps: c.steps,
        materials: c.materials,
        precautions: c.precautions,
        citations: c.citations || [],
      })),
    };

    const systemInstruction = `You are operating in strict NotebookLM Grounded Mode for human-in-the-loop verification.
ONLY answer or construct cards using facts and verbatim quotes present in the provided analysis evidence below.
DO NOT invent external agronomic figures, products, dosages, or recommendations not supported by the source quotes.
If the answer or card detail is not covered in the source quotes/evidence, explicitly state "${notSpecifiedText}".
Cite verbatim quotes from the provided evidence in the \`citations\` array using [C1], [C2] markers.
Respond in ${targetLanguage}.`;

    if (createCard) {
      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: `Grounded evidence from the analyzed material:\n${JSON.stringify(groundedEvidence)}\n\nUser request for a new adapted card: "${question}"\nGenerate one practical field card strictly grounded in this evidence in ${targetLanguage}, with \`citations\` linking every claim to the original source quotes.`,
          config: {
            systemInstruction,
            seed: 42,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                cardType: { type: Type.STRING },
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                materials: { type: Type.STRING },
                precautions: { type: Type.STRING },
                tone: { type: Type.STRING, description: 'primary | info | warning | danger' },
                citations: { type: Type.ARRAY, items: CITATION_ITEM_SCHEMA },
              },
              required: [
                'id',
                'cardType',
                'title',
                'summary',
                'steps',
                'materials',
                'precautions',
                'tone',
                'citations',
              ],
            },
          },
        })
      );
      const card = parseJsonSafe<Record<string, unknown>>(response.text, {});
      return res.json({
        card: {
          ...card,
          id: typeof card.id === 'string' && card.id ? card.id : `card-${Date.now()}`,
          citations: Array.isArray(card.citations) ? card.citations : [],
          verifiedByHuman: false,
        },
      });
    }

    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Grounded evidence from the analyzed material:\n${JSON.stringify(groundedEvidence)}\n\nUser follow-up question: "${question}"\n\nAnswer strictly from the source evidence above in ${targetLanguage}. Include inline markers [C1], [C2] and populate \`citations\` with the exact verbatim quotes and source locations supporting your answer. If the source does not mention the answer, explicitly say "${notSpecifiedText}".`,
        config: {
          systemInstruction,
          seed: 42,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              citations: { type: Type.ARRAY, items: CITATION_ITEM_SCHEMA },
            },
            required: ['answer', 'citations'],
          },
        },
      })
    );

    const parsed = parseJsonSafe<{ answer?: string; citations?: unknown[] }>(response.text, {});
    return res.json({
      answer: (parsed.answer || '').trim(),
      citations: Array.isArray(parsed.citations) ? parsed.citations : [],
    });
  } catch (err: unknown) {
    return handleGeminiError(err, res, reqLang);
  }
});

app.post('/api/community/summarize', async (req, res) => {
  const reqLang = String(req.body?.lang || 'es');
  try {
    const ai = getGeminiClient();

    const { post, lang = 'es' } = req.body ?? {};
    if (!post) {
      return res.status(400).json({ error: 'Missing community post data.' });
    }

    const targetLanguage = lang === 'en' ? 'English' : 'Spanish';
    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Summarize this Santa Cruz agricultural community discussion into a clean offline technical guide card in ${targetLanguage}:
Title: ${lang === 'en' ? post.title_en : post.title_es}
Author & Municipality: ${post.author} (${post.municipality})
Body: ${lang === 'en' ? post.body_en : post.body_es}
Replies: ${(post.replies || [])
          .map((r: { author: string; text_es: string; text_en: string }) => `${r.author}: ${lang === 'en' ? r.text_en : r.text_es}`)
          .join('\n')}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyPracticeHeading: { type: Type.STRING },
              keyPracticeBody: { type: Type.STRING },
              precautionHeading: { type: Type.STRING },
              precautionBody: { type: Type.STRING },
            },
            required: ['title', 'summary', 'keyPracticeHeading', 'keyPracticeBody', 'precautionHeading', 'precautionBody'],
          },
        },
      })
    );

    const parsed = parseJsonSafe<Record<string, unknown>>(response.text, {});
    return res.json(parsed);
  } catch (err: unknown) {
    return handleGeminiError(err, res, reqLang);
  }
});

app.post('/api/pocket/query', async (req, res) => {
  const reqLang = String(req.body?.lang || 'es');
  try {
    const ai = getGeminiClient();
    const { topic, municipality = 'Montero', crops = '', lang = 'es' } = req.body ?? {};
    if (!topic || !String(topic).trim()) {
      return res.status(400).json({
        error: reqLang === 'en' ? 'Please enter a query topic.' : 'Ingresa el tema o consulta.',
      });
    }

    const targetLanguage = lang === 'en' ? 'English' : 'Spanish';
    const response = await callWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `You are an agricultural field specialist for Santa Cruz, Bolivia (municipality: ${municipality}, producer crops: ${crops || 'general'}).
Provide a concise, practical, field-ready technical answer (max 120 words) for offline storage in AgroPocket in ${targetLanguage}:
Question/Topic: ${String(topic).trim()}`,
      })
    );

    return res.json({ answer: (response.text ?? '').trim() });
  } catch (err: unknown) {
    return handleGeminiError(err, res, reqLang);
  }
});

const ANAPO_CIPCA_REFERENCE_MANUALS = `
=== CARTILLAS Y MANUALES TÉCNICOS DE REFERENCIA (ANAPO & CIPCA — SANTA CRUZ, BOLIVIA) ===

[1] ANAPO — Manual de Identificación y Manejo de Enfermedades de la Soya (Santa Cruz, Zona Este y Norte Integrado)
- Roya asiática (Phakopsora pachyrhizi): Inicia en las hojas del tercio inferior con pequeños puntos amarillentos en el haz y pústulas de color café claro a marrón oscuro ("polvillo") en el envés de la hoja. Favorecida por lluvias continuas, rocío prolongado (>85% humedad relativa) y temperaturas entre 18 °C y 26 °C. Verificación en campo: observar el envés con lupa de 20x. Acción recomendada: monitoreo cada 4 días desde R1, evaluación con técnico agrónomo y aplicación oportuna según umbral regional evitando subdosificación.
- Mancha anillada (Corynespora cassiicola): Manchas circulares de color marrón rojizo con anillos concéntricos y halo amarillento alrededor; puede provocar caída prematura de hojas inferiores. Común en condiciones húmedas de San Julián, Cuatro Cañadas y Pailón.
- Oídio o cenicilla (Erysiphe diffusa): Polvillo blanco harinoso sobre el haz de las hojas jóvenes en periodos secos o con días cálidos y noches frescas.
- Antracnosis y tizón del tallo: Manchas oscuras alargadas en pecíolos, tallos y vainas, favorecidas por alta humedad al final del ciclo.

[2] ANAPO — Cartilla Práctica de Plagas en Soya y Maíz (Norte Integrado, Montero, Warnes, San Julián)
- Chinche verde pequeña (Piezodorus guildinii) y chinche marrón (Euschistus heros) en soya: Causan vaneamiento de vainas, granos arrugados o manchados ("soya loca" / retención foliar). Umbral orientativo: 2 chinches por metro lineal de surco con paño de golpeo desde R3 hasta R6.
- Gusano cogollero (Spodoptera frugiperda) en maíz: En estados tempranos (V2–V6), las larvas raspan la lámina foliar dejando zonas transparentes ("ventanitas"), bordes mordidos y excremento húmedo tipo aserrín dentro del cogollo. Acción: muestrear 20 plantas en 5 puntos; si >20% presentan daño fresco en cogollo, priorizar aplicación nocturna/vespertina dirigida al cogollo (p. ej. Bacillus thuringiensis en estadios L1–L2 o control técnico autorizado).
- Chicharrita del maíz (Dalbulus maidis): Insecto pequeño pálido que transmite el complejo de achaparramiento; hojas muestran amarillamiento o enrojecimiento desde los bordes y acortamiento de entrenudos. Control preventivo: eliminar maíz guacho 20 días antes de la siembra.
- Orugas defoliadoras en soya (Anticarsia gemmatalis, Chrysodeixis includens): Perforan hojas dejando nervaduras. Umbral orientativo: 30% defoliación en etapa vegetativa o 15% en reproductiva (R1–R5).

[3] CIPCA — Cartilla Agroecológica de Suelos, Nutrición y Síntomas Foliares en Agricultura Familiar
- Deficiencia de Potasio (K) en soya, maíz y yuca: Se manifiesta primero en las hojas más viejas (inferiores) como amarillamiento (clorosis) que empieza en las puntas y avanza por los bordes, secándose y tomando aspecto de "hoja quemada" en las orillas ("bordes secos y amarillos"). Frecuente en suelos arenosos o lavados por lluvias fuertes en San Julián, Yapacaní y Guarayos. Acción sugerida: revisar humedad y compactación; realizar análisis de suelo y corregir con fertilización potásica (cloruro de potasio o abono orgánico rico en ceniza/compost) antes de la siguiente campaña o en cobertura según etapa.
- Deficiencia de Nitrógeno (N) en soya y maíz: Amarillamiento parejo de toda la hoja empezando por abajo; en soya revisar raíces: si hay menos de 15 nódulos rosados por planta en V4, indica falla de inoculación (Bradyrhizobium), acidez de suelo o anegamiento.
- Estrés por exceso de agua / anegamiento (encharcamiento en potreros y parcelas bajas): Hojas inferiores amarillas, marchitez al mediodía a pesar de haber suelo húmedo, raíces oscuras. Acción: abrir canales de desagüe superficial, evitar paso de maquinaria/ganado sobre suelo saturado y proteger estructura con cobertura de brachiaria o mucuna.
- Manejo agroecológico y biopreparados CIPCA: Uso de caldo sulfocálcico preventivo, extracto de neem para insectos chupadores, trampas cromáticas amarillas para mosca blanca/chicharrita, y rotación con leguminosas o abonos verdes.

[4] CIPCA — Guía Rápida de Arroz, Yuca y Ganadería Familiar (Yapacaní, Okinawa, San Carlos, Guarayos)
- Piricularia o quemado del arroz (Magnaporthe oryzae): Manchas alargadas en forma de rombo u ojo con borde marrón y centro gris blanquecino en hojas y cuello de panícula. Evitar exceso de urea y lámina de agua discontinua.
- Mosca blanca y ácaros en yuca/hortalizas: Encrespamiento de brotes nuevos, puntos amarillos y melaza pegajosa en el envés de las hojas.
- Potreros y ganadería en época húmeda: Si hay pisoteo intenso o agua estancada en brachiaria/brizantha, rotar animales a potreros altos para evitar pudrición radicular y pérdida de pastura.
`;

const DIAGNOSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    crop: {
      type: Type.STRING,
      description: 'Detected or confirmed crop/livestock activity (e.g., Soya, Maíz, Arroz, Yuca, Ganadería)',
    },
    municipality: {
      type: Type.STRING,
      description: 'Detected or confirmed municipality in Santa Cruz (e.g., San Julián, Montero, Cuatro Cañadas, Yapacaní)',
    },
    voiceTranscript: {
      type: Type.STRING,
      description: 'Faithful transcription or summary of what the farmer expressed in the audio recording or colloquial note.',
    },
    dialectNotes: {
      type: Type.STRING,
      description: 'Plain-language translation of the farmer’s everyday/colloquial expressions into clear agronomic symptoms (e.g. "bordes secos y amarillos" -> clorosis marginal y necrosis en hojas viejas).',
    },
    photoSummary: {
      type: Type.STRING,
      description: 'Objective description of the visual symptoms observed in the photo, or explicit statement if no photo was provided.',
    },
    diagnosisTitle: {
      type: Type.STRING,
      description: 'Clear, accessible title of the most likely preliminary diagnosis (e.g., "Posible deficiencia de potasio y estrés hídrico en soya" or "Sospecha de roya asiática en soya").',
    },
    confidenceLevel: {
      type: Type.STRING,
      description: 'alta | media | preliminar',
    },
    urgencyLevel: {
      type: Type.STRING,
      description: 'critica | precaucion | monitoreo',
    },
    simpleExplanation: {
      type: Type.STRING,
      description: 'Warm, plain-language explanation without intimidating jargon, explaining why these symptoms appear and what is happening in the plant.',
    },
    manualMatches: {
      type: Type.ARRAY,
      description: 'Direct contrasts against the provided ANAPO and CIPCA technical manuals.',
      items: {
        type: Type.OBJECT,
        properties: {
          institution: { type: Type.STRING, description: 'ANAPO or CIPCA' },
          manualTitle: { type: Type.STRING },
          sectionRef: { type: Type.STRING },
          excerpt: { type: Type.STRING, description: 'Key diagnostic criteria quoted/adapted faithfully from the provided ANAPO/CIPCA reference text' },
          relevance: { type: Type.STRING, description: 'Why this manual entry matches or helps rule out the farmer symptoms' },
        },
        required: ['institution', 'manualTitle', 'sectionRef', 'excerpt', 'relevance'],
      },
    },
    immediateActions: {
      type: Type.ARRAY,
      description: '3 to 5 simple, numbered practical steps the farmer can inspect or perform in the plot today.',
      items: { type: Type.STRING },
    },
    materialsNeeded: {
      type: Type.STRING,
      description: 'Simple tools or materials needed for inspection/prevention (e.g., lupa 20x, paño de golpeo, balde). Never invent unverified chemical doses.',
    },
    precautions: {
      type: Type.STRING,
      description: 'Safety precautions and reminder that this is a preliminary field guide.',
    },
    whenToCallTechnician: {
      type: Type.STRING,
      description: 'Clear threshold or sign indicating when to call a local agronomist from ANAPO, CIPCA, or municipality.',
    },
  },
  required: [
    'crop',
    'municipality',
    'voiceTranscript',
    'dialectNotes',
    'photoSummary',
    'diagnosisTitle',
    'confidenceLevel',
    'urgencyLevel',
    'simpleExplanation',
    'manualMatches',
    'immediateActions',
    'materialsNeeded',
    'precautions',
    'whenToCallTechnician',
  ],
};

app.post(
  '/api/diagnose',
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'audio', maxCount: 1 },
  ]),
  async (req, res) => {
    const filesMap = (req.files || {}) as Record<string, Express.Multer.File[]>;
    const photoFile = filesMap.photo?.[0];
    const audioFile = filesMap.audio?.[0];
    const reqLang = String(req.body?.lang || 'es');
    let activeAi: GoogleGenAI | null = null;

    try {
      activeAi = getGeminiClient();

      const spokenText =
        typeof req.body?.spokenText === 'string' ? req.body.spokenText.trim() : '';
      const municipality =
        typeof req.body?.municipality === 'string' ? req.body.municipality.trim() : '';
      const cropHint =
        typeof req.body?.cropHint === 'string' ? req.body.cropHint.trim() : '';

      if (!photoFile && !audioFile && !spokenText) {
        return res.status(400).json({
          error:
            reqLang === 'en'
              ? 'Please attach a leaf/crop photo, record a voice note, or describe what you see in your field.'
              : 'Sube o toma una foto de la hoja, graba una nota de voz o cuéntanos con tus palabras qué ves en el cultivo.',
        });
      }

      if (photoFile && isVideoUpload(photoFile)) {
        return res.status(400).json({
          error:
            reqLang === 'en'
              ? 'Please upload a photo (JPG, PNG, WEBP), not a video.'
              : 'Para el diagnóstico rápido sube una fotografía (JPG, PNG, WEBP), no un video.',
        });
      }

      const targetLanguage = reqLang === 'en' ? 'English' : 'Spanish';
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (photoFile) {
        const mimeType = resolveMimeType(photoFile);
        const buf = fs.readFileSync(photoFile.path);
        parts.push({
          inlineData: {
            mimeType: mimeType.startsWith('image/') ? mimeType : 'image/jpeg',
            data: buf.toString('base64'),
          },
        });
      }

      if (audioFile) {
        const rawMime = resolveMimeType(audioFile);
        const audioMime = rawMime.startsWith('audio/') ? rawMime : 'audio/webm';
        const buf = fs.readFileSync(audioFile.path);
        parts.push({
          inlineData: {
            mimeType: audioMime,
            data: buf.toString('base64'),
          },
        });
      }

      const systemInstruction = `You are Agro4Life's Multimodal Rural Field Diagnostician for Santa Cruz, Bolivia.
MISSION: Bridge the digital literacy gap in rural communities by understanding:
1. Photos of affected leaves, stems, pests, or paddocks.
2. Everyday, colloquial, or dialectal rural voice notes / speech (e.g., "tengo manchas amarillas y los bordes secos en mi soya en San Julián", "un bichito se está comiendo el cogollo", "polvillo café abajo", "hoja quemada en la orilla").

RULES (MANDATORY):
- Transcribe faithfully any spoken audio provided in \`voiceTranscript\`. If no audio was sent, reflect the farmer's text note.
- Translate everyday rural expressions into clear symptoms in \`dialectNotes\` without condescending language.
- Describe objectively what is seen in the photo in \`photoSummary\` (or clearly state "No se adjuntó fotografía; análisis basado en descripción de voz/texto" if no photo was provided).
- Contrast the visual + spoken symptoms strictly against the provided **ANAPO & CIPCA Reference Cartillas** below. Populate \`manualMatches\` with 1 to 3 relevant matches from ANAPO and/or CIPCA.
- Speak warmly, clearly, and practically in \`simpleExplanation\` and \`immediateActions\` so any farmer can follow the steps in the field without needing complex academic terms.
- NEVER invent unverified chemical brand names or unsafe pesticide dosages. Remind the farmer in \`precautions\` and \`whenToCallTechnician\` that this is a preliminary guide and when to consult a local technician.
- Output all fields in ${targetLanguage}.`;

      const promptText = `${ANAPO_CIPCA_REFERENCE_MANUALS}

=== CONSULTA DEL PRODUCTOR ===
- Municipio indicado (si aplica): ${municipality || 'Detectar desde audio/texto si se menciona, si no usar Santa Cruz'}
- Cultivo indicado (si aplica): ${cropHint && cropHint !== 'auto' ? cropHint : 'Detectar desde foto, audio o texto'}
- Nota de voz escrita / texto cotidiano del agricultor: ${spokenText || (audioFile ? '(Escuchar audio adjunto)' : '(Sin nota de texto; analizar fotografía adjunta)')}
- Fotografía adjunta: ${photoFile ? `Sí (${photoFile.originalname})` : 'No'}
- Audio adjunto: ${audioFile ? `Sí (${audioFile.originalname})` : 'No'}

Genera la Ficha de Diagnóstico Rápido en JSON estructurado contrastando contra las cartillas de ANAPO y CIPCA.`;

      parts.push({ text: promptText });

      const response = await callWithRetry(() =>
        activeAi!.models.generateContent({
          model: GEMINI_MODEL,
          contents: { parts },
          config: {
            systemInstruction,
            seed: 42,
            responseMimeType: 'application/json',
            responseSchema: DIAGNOSIS_RESPONSE_SCHEMA,
          },
        })
      );

      const parsed = parseJsonSafe<Record<string, unknown>>(response.text, {});
      return res.json({
        id: `DX-2026-${String(Math.floor(100 + Math.random() * 899))}`,
        createdAt: new Date().toISOString(),
        ...parsed,
        manualMatches: Array.isArray(parsed.manualMatches) ? parsed.manualMatches : [],
        immediateActions: Array.isArray(parsed.immediateActions) ? parsed.immediateActions : [],
        savedToPocket: false,
      });
    } catch (err: unknown) {
      return handleGeminiError(err, res, reqLang);
    } finally {
      if (photoFile && fs.existsSync(photoFile.path)) {
        fs.unlink(photoFile.path, () => {});
      }
      if (audioFile && fs.existsSync(audioFile.path)) {
        fs.unlink(audioFile.path, () => {});
      }
    }
  }
);

// ==================== USER AUTH, IMAGE UPLOADS (NO VIDEOS) & PUBLIC REDDIT-STYLE FORUM ====================

app.get('/api/uploads/:filename', (req, res) => {
  const rawName = path.basename(String(req.params.filename || ''));
  if (!/^[a-f0-9-]+\.(jpg|png|webp|gif)$/i.test(rawName)) {
    return res.status(404).json({ error: 'Imagen no encontrada.' });
  }
  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'Imagen no encontrada.' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.sendFile(resolved);
});

app.post('/api/uploads/image', imageUpload.single('image'), (req, res) => {
  const user = requireAuth(req, res);
  const file = req.file;
  try {
    if (!user) return;
    if (!file) {
      return res.status(400).json({ error: 'Selecciona una imagen para subir.' });
    }
    if (isVideoUpload(file)) {
      return res.status(400).json({
        error: 'No se permiten videos. Solo puedes publicar imágenes (JPG, PNG, WEBP o GIF).',
      });
    }
    const url = saveValidatedImageFile(file.path);
    return res.status(201).json({ url });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'INVALID_IMAGE_TYPE') {
      return res.status(400).json({
        error: 'Archivo inválido o no permitido. Solo se aceptan imágenes JPG, PNG, WEBP o GIF (sin videos).',
      });
    }
    return res.status(500).json({ error: 'No se pudo guardar la imagen.' });
  } finally {
    if (file && fs.existsSync(file.path)) {
      fs.unlink(file.path, () => {});
    }
  }
});

app.post('/api/auth/register', imageUpload.single('avatar'), (req, res) => {
  const avatarFile = req.file;
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const municipality =
      typeof req.body?.municipality === 'string' && req.body.municipality.trim()
        ? req.body.municipality.trim().slice(0, 80)
        : 'Montero';
    const cropsText =
      typeof req.body?.cropsText === 'string' && req.body.cropsText.trim()
        ? req.body.cropsText.trim().slice(0, 120)
        : 'Soya';

    if (rawName.length < 2 || rawName.length > 80) {
      return res.status(400).json({
        error: 'Ingresa tu nombre completo (entre 2 y 80 caracteres).',
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) || rawEmail.length > 150) {
      return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({
        error: 'La contraseña debe tener al menos 6 caracteres.',
      });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(rawEmail) as
      | { id: string }
      | undefined;
    if (existing) {
      return res.status(409).json({
        error: 'Ya existe una cuenta registrada con ese correo electrónico.',
      });
    }

    let avatarUrl = '';
    if (avatarFile) {
      if (isVideoUpload(avatarFile)) {
        return res.status(400).json({
          error: 'No se permiten videos como foto de perfil. Sube una imagen JPG, PNG, WEBP o GIF.',
        });
      }
      try {
        avatarUrl = saveValidatedImageFile(avatarFile.path);
      } catch {
        return res.status(400).json({
          error: 'La foto de perfil debe ser una imagen válida JPG, PNG, WEBP o GIF.',
        });
      }
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const passwordHash = hashPassword(rawPassword);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, avatar_url, municipality, activity, crops_text,
        area_ha, zone, irrigation_system, is_expert, notif_regional_alerts,
        notif_community_replies, notif_technical_guides, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'fam_grains', ?, '', '', 'no_till', 0, 1, 1, 1, ?)`
    ).run(userId, rawName, rawEmail, passwordHash, avatarUrl, municipality, cropsText, now);

    const createdUser = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(userId) as unknown as DbUserRow;
    const token = createSession(userId);

    return res.status(201).json({
      token,
      user: sanitizeUserProfile(createdUser),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'No se pudo completar el registro.' });
  } finally {
    if (avatarFile && fs.existsSync(avatarFile.path)) {
      fs.unlink(avatarFile.path, () => {});
    }
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
      return res.status(400).json({ error: 'Ingresa tu correo y contraseña.' });
    }
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | DbUserRow
      | undefined;
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }
    const token = createSession(userRow.id);
    return res.json({
      token,
      user: sanitizeUserProfile(userRow),
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'No se pudo iniciar sesión.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    deleteSessionByToken(token);
  }
  return res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  return res.json({ user: sanitizeUserProfile(user) });
});

app.put('/api/users/me', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  try {
    const body = req.body ?? {};
    const nextName =
      typeof body.name === 'string' && body.name.trim().length >= 2
        ? body.name.trim().slice(0, 80)
        : user.name;
    const nextMuni =
      typeof body.municipality === 'string' && body.municipality.trim()
        ? body.municipality.trim().slice(0, 80)
        : user.municipality;
    const nextActivity =
      typeof body.activity === 'string' && body.activity.trim()
        ? body.activity.trim().slice(0, 50)
        : user.activity;
    const nextCropsText =
      typeof body.cropsText === 'string' ? body.cropsText.trim().slice(0, 160) : user.crops_text;
    const nextArea =
      typeof body.areaHa === 'string' ? body.areaHa.trim().slice(0, 40) : user.area_ha;
    const nextZone = typeof body.zone === 'string' ? body.zone.trim().slice(0, 120) : user.zone;
    const nextIrrig =
      typeof body.irrigationSystem === 'string' && body.irrigationSystem.trim()
        ? body.irrigationSystem.trim().slice(0, 40)
        : user.irrigation_system;

    let nextAvatar = user.avatar_url;
    if (typeof body.avatarUrl === 'string') {
      if (!isValidSavedImageRef(body.avatarUrl)) {
        return res.status(400).json({ error: 'URL de foto de perfil no válida.' });
      }
      nextAvatar = body.avatarUrl;
    }

    const notifRegional =
      typeof body.notifications?.regionalAlerts === 'boolean'
        ? body.notifications.regionalAlerts
          ? 1
          : 0
        : user.notif_regional_alerts;
    const notifReplies =
      typeof body.notifications?.communityReplies === 'boolean'
        ? body.notifications.communityReplies
          ? 1
          : 0
        : user.notif_community_replies;
    const notifGuides =
      typeof body.notifications?.technicalGuides === 'boolean'
        ? body.notifications.technicalGuides
          ? 1
          : 0
        : user.notif_technical_guides;

    db.prepare(
      `UPDATE users SET
        name = ?, avatar_url = ?, municipality = ?, activity = ?, crops_text = ?,
        area_ha = ?, zone = ?, irrigation_system = ?,
        notif_regional_alerts = ?, notif_community_replies = ?, notif_technical_guides = ?
       WHERE id = ?`
    ).run(
      nextName,
      nextAvatar,
      nextMuni,
      nextActivity,
      nextCropsText,
      nextArea,
      nextZone,
      nextIrrig,
      notifRegional,
      notifReplies,
      notifGuides,
      user.id
    );

    const initials = computeInitials(nextName);
    db.prepare(
      'UPDATE forum_posts SET author_name = ?, author_avatar_url = ?, author_initials = ?, author_municipality = ? WHERE author_id = ?'
    ).run(nextName, nextAvatar, initials, nextMuni, user.id);
    db.prepare(
      'UPDATE forum_comments SET author_name = ?, author_avatar_url = ?, author_initials = ? WHERE author_id = ?'
    ).run(nextName, nextAvatar, initials, user.id);

    const updated = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(user.id) as unknown as DbUserRow;
    return res.json({ user: sanitizeUserProfile(updated) });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'No se pudo actualizar el perfil.' });
  }
});

app.get('/api/forum/posts', (req, res) => {
  const token = extractBearerToken(req);
  const currentUser = getUserBySessionToken(token);
  const posts = listForumPosts(currentUser?.id ?? null);
  return res.json({ posts });
});

app.post('/api/forum/posts', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  try {
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    const imageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
    const attachedAnalysisId =
      typeof req.body?.attachedAnalysisId === 'string'
        ? req.body.attachedAnalysisId.trim().slice(0, 60)
        : '';
    const attachedAnalysisTitle =
      typeof req.body?.attachedAnalysisTitle === 'string'
        ? req.body.attachedAnalysisTitle.trim().slice(0, 160)
        : '';

    if (!ALLOWED_FORUM_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Categoría de foro no válida.' });
    }
    if (title.length < 3 || title.length > 180) {
      return res.status(400).json({
        error: 'El título debe tener entre 3 y 180 caracteres.',
      });
    }
    if (body.length < 3 || body.length > 5000) {
      return res.status(400).json({
        error: 'El texto de la publicación debe tener entre 3 y 5000 caracteres.',
      });
    }
    if (imageUrl && !isValidSavedImageRef(imageUrl)) {
      return res.status(400).json({
        error: 'Solo se permiten imágenes subidas válidas (sin videos ni enlaces externos no permitidos).',
      });
    }

    const postId = `post-${crypto.randomUUID()}`;
    const initials = computeInitials(user.name);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO forum_posts (
        id, author_id, author_name, author_avatar_url, author_initials, author_municipality,
        category, title_es, title_en, body_es, body_en, image_url, image_alt_es, image_alt_en,
        attached_analysis_id, attached_analysis_title, seed_likes_count, shares_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`
    ).run(
      postId,
      user.id,
      user.name,
      user.avatar_url,
      initials,
      user.municipality,
      category,
      title,
      title,
      body,
      body,
      imageUrl || null,
      imageUrl ? title : null,
      imageUrl ? title : null,
      attachedAnalysisId || null,
      attachedAnalysisTitle || null,
      now
    );

    db.prepare(
      'INSERT OR IGNORE INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)'
    ).run(postId, user.id, now);

    const posts = listForumPosts(user.id);
    const created = posts.find((p) => p.id === postId);
    return res.status(201).json({ post: created });
  } catch (err) {
    console.error('Create post error:', err);
    return res.status(500).json({ error: 'No se pudo crear la publicación.' });
  }
});

app.delete('/api/forum/posts/:id', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const postId = String(req.params.id || '');
  const existing = db
    .prepare('SELECT id, author_id FROM forum_posts WHERE id = ?')
    .get(postId) as { id: string; author_id: string } | undefined;
  if (!existing) {
    return res.status(404).json({ error: 'Publicación no encontrada.' });
  }
  if (existing.author_id !== user.id) {
    return res.status(403).json({ error: 'Solo el autor puede eliminar esta publicación.' });
  }
  db.prepare('DELETE FROM forum_posts WHERE id = ?').run(postId);
  return res.json({ ok: true });
});

app.post('/api/forum/posts/:id/like', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const postId = String(req.params.id || '');
  const postRow = db
    .prepare('SELECT id, seed_likes_count FROM forum_posts WHERE id = ?')
    .get(postId) as { id: string; seed_likes_count: number } | undefined;
  if (!postRow) {
    return res.status(404).json({ error: 'Publicación no encontrada.' });
  }

  const existing = db
    .prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?')
    .get(postId, user.id);

  let liked: boolean;
  if (existing) {
    db.prepare('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?').run(postId, user.id);
    liked = false;
  } else {
    db.prepare('INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)').run(
      postId,
      user.id,
      new Date().toISOString()
    );
    liked = true;
  }

  const countRow = db
    .prepare('SELECT COUNT(*) as cnt FROM post_likes WHERE post_id = ?')
    .get(postId) as { cnt: number };

  return res.json({
    liked,
    upvotes: postRow.seed_likes_count + countRow.cnt,
  });
});

app.post('/api/forum/posts/:id/share', (req, res) => {
  const postId = String(req.params.id || '');
  const postRow = db
    .prepare('SELECT id, shares_count FROM forum_posts WHERE id = ?')
    .get(postId) as { id: string; shares_count: number } | undefined;
  if (!postRow) {
    return res.status(404).json({ error: 'Publicación no encontrada.' });
  }

  db.prepare('UPDATE forum_posts SET shares_count = shares_count + 1 WHERE id = ?').run(postId);
  const updated = db
    .prepare('SELECT shares_count FROM forum_posts WHERE id = ?')
    .get(postId) as { shares_count: number };

  return res.json({
    shares: updated.shares_count,
    shareHash: `#community?post=${encodeURIComponent(postId)}`,
  });
});

app.post('/api/forum/posts/:id/comments', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  try {
    const postId = String(req.params.id || '');
    const postRow = db.prepare('SELECT id FROM forum_posts WHERE id = ?').get(postId) as
      | { id: string }
      | undefined;
    if (!postRow) {
      return res.status(404).json({ error: 'Publicación no encontrada.' });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const parentCommentId =
      typeof req.body?.parentCommentId === 'string' && req.body.parentCommentId.trim()
        ? req.body.parentCommentId.trim()
        : null;

    if (text.length < 1 || text.length > 2000) {
      return res.status(400).json({
        error: 'El comentario debe tener entre 1 y 2000 caracteres.',
      });
    }

    if (parentCommentId) {
      const parentRow = db
        .prepare('SELECT id FROM forum_comments WHERE id = ? AND post_id = ?')
        .get(parentCommentId, postId);
      if (!parentRow) {
        return res.status(400).json({ error: 'Comentario padre no válido.' });
      }
    }

    const commentId = `rep-${crypto.randomUUID()}`;
    const initials = computeInitials(user.name);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO forum_comments (
        id, post_id, parent_comment_id, author_id, author_name, author_avatar_url, author_initials,
        is_expert, text_es, text_en, seed_likes_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
    ).run(
      commentId,
      postId,
      parentCommentId,
      user.id,
      user.name,
      user.avatar_url,
      initials,
      user.is_expert,
      text,
      text,
      now
    );

    const posts = listForumPosts(user.id);
    const updatedPost = posts.find((p) => p.id === postId);
    const createdComment = updatedPost?.replies.find((r) => r.id === commentId);
    return res.status(201).json({ comment: createdComment, post: updatedPost });
  } catch (err) {
    console.error('Create comment error:', err);
    return res.status(500).json({ error: 'No se pudo publicar el comentario.' });
  }
});

app.post('/api/forum/posts/:id/comments/:commentId/like', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const postId = String(req.params.id || '');
  const commentId = String(req.params.commentId || '');
  const commentRow = db
    .prepare('SELECT id, seed_likes_count FROM forum_comments WHERE id = ? AND post_id = ?')
    .get(commentId, postId) as { id: string; seed_likes_count: number } | undefined;
  if (!commentRow) {
    return res.status(404).json({ error: 'Comentario no encontrado.' });
  }

  const existing = db
    .prepare('SELECT 1 FROM comment_likes WHERE comment_id = ? AND user_id = ?')
    .get(commentId, user.id);

  let liked: boolean;
  if (existing) {
    db.prepare('DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?').run(
      commentId,
      user.id
    );
    liked = false;
  } else {
    db.prepare('INSERT INTO comment_likes (comment_id, user_id, created_at) VALUES (?, ?, ?)').run(
      commentId,
      user.id,
      new Date().toISOString()
    );
    liked = true;
  }

  const countRow = db
    .prepare('SELECT COUNT(*) as cnt FROM comment_likes WHERE comment_id = ?')
    .get(commentId) as { cnt: number };

  return res.json({
    liked,
    upvotes: commentRow.seed_likes_count + countRow.cnt,
  });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'El archivo excede el tamaño máximo permitido.',
        });
      }
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
);

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Agro4Life server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
