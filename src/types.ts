export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'diagnosis'
  | 'analysis'
  | 'community'
  | 'agropocket'
  | 'alerts'
  | 'profile';

export type Lang = 'es' | 'en';
export type ConnectivityState = 'connected' | 'offline' | 'syncing';
export type Tone = 'primary' | 'secondary' | 'info' | 'warning' | 'danger';

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  municipality: string;
  activity: string;
  cropsText: string;
  cropsList: string[];
  areaHa: string;
  zone: string;
  irrigationSystem: string;
  avatarUrl: string;
  notifications: {
    regionalAlerts: boolean;
    communityReplies: boolean;
    technicalGuides: boolean;
  };
}

export interface SourceCitation {
  id: string;
  claim: string;
  verbatimQuote: string;
  sourceLocation: string;
  sourceLabel?: string;
}

export interface AnalysisFinding {
  metric: string;
  text: string;
  tone: Tone;
  verbatimQuote?: string;
  sourceLocation?: string;
}

export interface AnalysisRecommendation {
  tag: string;
  title: string;
  description: string;
  tone: 'primary' | 'info';
  verbatimQuote?: string;
  sourceLocation?: string;
}

export interface AnalysisSource {
  title: string;
  badge: string;
  tone: 'info' | 'primary';
}

export interface ActionSheetData {
  title: string;
  problem: string;
  action: string;
  materials: string;
  precautions: string;
  citations?: SourceCitation[];
}

export interface AdaptedCard {
  id: string;
  cardType: string;
  title: string;
  summary: string;
  steps: string[];
  materials: string;
  precautions: string;
  tone: 'primary' | 'info' | 'warning' | 'danger';
  citations?: SourceCitation[];
  verifiedByHuman?: boolean;
}

export interface AnalysisQaItem {
  id: string;
  question: string;
  answer: string;
  citations?: SourceCitation[];
}

export interface AnalysisResult {
  id: string;
  createdAt: string;
  crop: string;
  analysisType: string;
  municipality: string;
  fileName: string | null;
  fileSizeLabel?: string;
  inputKind?: 'file' | 'text' | 'audio' | 'context';
  groundingMode?: 'notebook_strict';
  title: string;
  tags: Array<{ label: string; tone: Tone }>;
  executiveSummary: string;
  summaryCitations?: SourceCitation[];
  findings: AnalysisFinding[];
  riskLevel: string;
  riskTone: Tone;
  preliminaryDiagnosis: string;
  recommendations: AnalysisRecommendation[];
  sources: AnalysisSource[];
  actionSheet: ActionSheetData;
  cards?: AdaptedCard[];
  qaHistory?: AnalysisQaItem[];
}

export interface CommunityReply {
  id: string;
  parentId?: string | null;
  authorId?: string;
  author: string;
  avatarUrl?: string;
  initials?: string;
  isExpert: boolean;
  text_es: string;
  text_en: string;
  date_es: string;
  date_en: string;
  createdAt?: string;
  upvotes?: number;
  upvotedByMe?: boolean;
}

export interface CommunityPost {
  id: string;
  authorId?: string;
  category: 'soya' | 'maiz' | 'cana' | 'ganaderia' | 'arroz' | 'suelos' | 'plagas';
  author: string;
  avatarUrl?: string;
  initials: string;
  municipality: string;
  date_es: string;
  date_en: string;
  createdAt?: string;
  title_es: string;
  title_en: string;
  body_es: string;
  body_en: string;
  imageUrl?: string;
  imageAlt_es?: string;
  imageAlt_en?: string;
  attachedAnalysisId?: string;
  attachedAnalysisTitle?: string;
  upvotes: number;
  upvotedByMe?: boolean;
  shares?: number;
  savedToPocket?: boolean;
  replies: CommunityReply[];
}

export interface RegionalAlert {
  id: string;
  severity: 'crit' | 'caut' | 'info';
  municipality: string;
  muniIdx?: number;
  date_es: string;
  date_en: string;
  title_es: string;
  title_en: string;
  desc_es: string;
  desc_en: string;
  confirmations: number;
  confirmedByMe?: boolean;
  category_es: string;
  category_en: string;
  author?: string;
  authorRole_es?: string;
  authorRole_en?: string;
  source_es?: string;
  source_en?: string;
  verificationMethod_es?: string;
  verificationMethod_en?: string;
  verificationStatus?: 'verified_field' | 'community_corroborated' | 'preliminary';
  affectedCrop_es?: string;
  affectedCrop_en?: string;
  createdAt?: string;
}

export interface AgroPocketGuide {
  id: string;
  categoryLabel_es: string;
  categoryLabel_en: string;
  tone: 'primary' | 'warning' | 'info';
  title_es: string;
  title_en: string;
  updated_es: string;
  updated_en: string;
  sizeMb: number;
  syncStatus: 'ready' | 'pending';
  content_es: string;
  content_en: string;
  sections?: Array<{ heading_es: string; heading_en: string; body_es: string; body_en: string }>;
}

export interface AgroPocketQuery {
  id: string;
  title_es: string;
  title_en: string;
  detail_es: string;
  detail_en: string;
  tone: 'info' | 'primary';
}

export interface AgroPocketDiag {
  id: string;
  code: string;
  title_es: string;
  title_en: string;
  detail_es: string;
  detail_en: string;
  tone: 'warning' | 'primary';
}

export interface OfflineAnalysisArchive {
  id: string;
  analysisId: string;
  savedAt: string;
  sizeMb: number;
  syncStatus: 'ready' | 'pending';
  analysis: AnalysisResult;
}

export interface AppNotification {
  id: string;
  text_es: string;
  text_en: string;
  time_es: string;
  time_en: string;
  targetRoute: AppRoute;
  unread: boolean;
  category?: 'alert' | 'system' | 'analysis' | 'community' | 'sync';
  severity?: 'crit' | 'caut' | 'info' | 'ok';
  title_es?: string;
  title_en?: string;
  author?: string;
  source_es?: string;
  source_en?: string;
  verification_es?: string;
  verification_en?: string;
  municipality?: string;
  alertId?: string;
  createdAt?: string;
}

export interface ManualReferenceMatch {
  institution: 'ANAPO' | 'CIPCA';
  manualTitle: string;
  sectionRef: string;
  excerpt: string;
  relevance: string;
}

export interface QuickDiagnosisResult {
  id: string;
  createdAt: string;
  crop: string;
  municipality: string;
  voiceTranscript: string;
  dialectNotes: string;
  photoSummary: string;
  diagnosisTitle: string;
  confidenceLevel: 'alta' | 'media' | 'preliminar';
  urgencyLevel: 'critica' | 'precaucion' | 'monitoreo';
  simpleExplanation: string;
  manualMatches: ManualReferenceMatch[];
  immediateActions: string[];
  materialsNeeded: string;
  precautions: string;
  whenToCallTechnician: string;
  savedToPocket?: boolean;
}
