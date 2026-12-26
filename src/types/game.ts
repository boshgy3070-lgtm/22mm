export const CLASS_SECTIONS = ['2م / أ', '2م / ب', '2م / ج'] as const;
export type ClassSection = (typeof CLASS_SECTIONS)[number];

export type ParticipantMode = 'student' | 'group';
export type SessionStatus = 'in_progress' | 'completed';

export type QuestionKind = 'boolean' | 'mcq' | 'fill_blank' | 'matching' | 'operator_group';

export type CanvaIconKey =
  | 'background'
  | 'photos'
  | 'transparency'
  | 'text'
  | 'elements'
  | 'download'
  | 'print';

export interface QuestionOption {
  value: string;
  label: string;
  isCode?: boolean;
}

export interface QuestionItem {
  id: string;
  kind: QuestionKind;
  prompt: string;
  hint?: string;
  codeSnippet?: string;
  canvaIcon?: CanvaIconKey;
  options: QuestionOption[];
  correctAnswer: string;
  explanation: string;
  sourcePage: string;
  points: number;
}

export interface StageDefinition {
  id: string; // 'stage_1' .. 'stage_6'
  number: number; // 1 .. 6
  title: string;
  subtitle: string;
  unitLabel: string;
  pagesRef: string;
  description: string;
  wordBank?: string[];
  questions: QuestionItem[];
}

export interface SchoolSettings {
  schoolName: string;
  teacherName: string;
  subjectTitle: string;
  updatedAt?: Date | null;
  updatedByUid?: string;
}

export interface GameSession {
  id: string;
  ownerUid: string;
  displayName: string;
  normalizedName: string;
  className: ClassSection;
  mode: ParticipantMode;
  status: SessionStatus;
  currentStageIndex: number;
  completedStagesCount: number;
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  score: number;
  maxScore: number;
  accuracy: number;
  createdAt: Date | null;
  updatedAt: Date | null;
  completedAt: Date | null;
}

export interface StageAnswerRecord {
  id: string;
  ownerUid: string;
  stageId: string;
  stageNumber: number;
  correctCount: number;
  totalCount: number;
  score: number;
  maxScore: number;
  responses: Record<string, string>;
  submittedAt: Date | null;
}

export interface LeaderboardEntry {
  id: string;
  ownerUid: string;
  displayName: string;
  className: ClassSection;
  mode: ParticipantMode;
  status: SessionStatus;
  completedStagesCount: number;
  correctCount: number;
  totalQuestions: number;
  score: number;
  maxScore: number;
  accuracy: number;
  updatedAt: Date | null;
  completedAt: Date | null;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
