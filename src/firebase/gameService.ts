import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  CLASS_SECTIONS,
  type ClassSection,
  type GameSession,
  type LeaderboardEntry,
  type ParticipantMode,
  type SchoolSettings,
  type StageAnswerRecord,
  OperationType,
} from '../types/game';
import { generateOwnerToken, generateSessionId, normalizeArabicName } from '../utils/arabic';
import { CURRICULUM_STAGES, MAX_TOTAL_SCORE, TOTAL_QUESTIONS } from '../data/curriculum';
import { db, handleFirestoreError, PRIMARY_ADMIN_EMAIL } from './config';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: 'متوسطة ديجمة',
  teacherName: 'أسماء قيسي',
  subjectTitle: 'معلمة المهارات الرقمية',
};

const LOCAL_SESSIONS_KEY = 'digital_skills_student_sessions_v1';
const LOCAL_ANSWERS_PREFIX = 'digital_skills_answers_v1_';

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  if (typeof val === 'string') {
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function mapSession(id: string, data: Record<string, unknown>): GameSession {
  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    displayName: String(data.displayName ?? ''),
    normalizedName: String(data.normalizedName ?? ''),
    className: (data.className as ClassSection) ?? '2م / أ',
    mode: (data.mode as ParticipantMode) ?? 'student',
    status: data.status === 'completed' ? 'completed' : 'in_progress',
    currentStageIndex: Number(data.currentStageIndex ?? 0),
    completedStagesCount: Number(data.completedStagesCount ?? 0),
    correctCount: Number(data.correctCount ?? 0),
    answeredCount: Number(data.answeredCount ?? 0),
    totalQuestions: Number(data.totalQuestions ?? TOTAL_QUESTIONS),
    score: Number(data.score ?? 0),
    maxScore: Number(data.maxScore ?? MAX_TOTAL_SCORE),
    accuracy: Number(data.accuracy ?? 0),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    completedAt: toDate(data.completedAt),
  };
}

function mapLeaderboard(id: string, data: Record<string, unknown>): LeaderboardEntry {
  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    displayName: String(data.displayName ?? ''),
    className: (data.className as ClassSection) ?? '2م / أ',
    mode: (data.mode as ParticipantMode) ?? 'student',
    status: data.status === 'completed' ? 'completed' : 'in_progress',
    completedStagesCount: Number(data.completedStagesCount ?? 0),
    correctCount: Number(data.correctCount ?? 0),
    totalQuestions: Number(data.totalQuestions ?? TOTAL_QUESTIONS),
    score: Number(data.score ?? 0),
    maxScore: Number(data.maxScore ?? MAX_TOTAL_SCORE),
    accuracy: Number(data.accuracy ?? 0),
    updatedAt: toDate(data.updatedAt),
    completedAt: toDate(data.completedAt),
  };
}

// ---------------- Local Student Session Persistence ----------------
export function loadLocalSessions(): GameSession[] {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === 'string')
      .map((item) => mapSession(String(item.id), item))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch {
    return [];
  }
}

export function saveLocalSessions(sessions: GameSession[]): void {
  try {
    const serializable = sessions.slice(0, 20).map((s) => ({
      ...s,
      createdAt: s.createdAt ? s.createdAt.toISOString() : null,
      updatedAt: s.updatedAt ? s.updatedAt.toISOString() : null,
      completedAt: s.completedAt ? s.completedAt.toISOString() : null,
    }));
    localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalStageAnswers(sessionId: string): Record<string, StageAnswerRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_ANSWERS_PREFIX + sessionId);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Record<string, unknown>>;
    const result: Record<string, StageAnswerRecord> = {};
    for (const [key, val] of Object.entries(parsed)) {
      result[key] = {
        id: String(val.id ?? key),
        ownerUid: String(val.ownerUid ?? ''),
        stageId: String(val.stageId ?? key),
        stageNumber: Number(val.stageNumber ?? 1),
        correctCount: Number(val.correctCount ?? 0),
        totalCount: Number(val.totalCount ?? 0),
        score: Number(val.score ?? 0),
        maxScore: Number(val.maxScore ?? 0),
        responses: (val.responses as Record<string, string>) ?? {},
        submittedAt: toDate(val.submittedAt),
      };
    }
    return result;
  } catch {
    return {};
  }
}

export function saveLocalStageAnswers(
  sessionId: string,
  map: Record<string, StageAnswerRecord>
): void {
  try {
    const serializable: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(map)) {
      serializable[key] = {
        ...val,
        submittedAt: val.submittedAt ? val.submittedAt.toISOString() : null,
      };
    }
    localStorage.setItem(LOCAL_ANSWERS_PREFIX + sessionId, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota issues
  }
}

export function removeLocalSessionData(sessionId: string): void {
  try {
    localStorage.removeItem(LOCAL_ANSWERS_PREFIX + sessionId);
  } catch {
    // Ignore
  }
}

/**
 * Reconciles student's local session list with Firestore so teacher class transfers
 * and deletions are reflected automatically on the student's browser.
 */
export async function syncLocalSessionsWithServer(): Promise<GameSession[]> {
  const local = loadLocalSessions();
  if (local.length === 0) return [];
  const synced: GameSession[] = [];
  for (const s of local) {
    try {
      const snap = await getDoc(doc(db, 'sessions', s.id));
      if (snap.exists()) {
        synced.push(mapSession(snap.id, snap.data() as Record<string, unknown>));
      } else {
        removeLocalSessionData(s.id);
      }
    } catch {
      synced.push(s);
    }
  }
  const sorted = synced.sort(
    (a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0)
  );
  saveLocalSessions(sorted);
  return sorted;
}

export function isEmailAdmin(email: string | null | undefined, verified: boolean | undefined): boolean {
  return Boolean(email && verified && email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase());
}

export async function checkIsAdmin(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean | undefined
): Promise<boolean> {
  if (isEmailAdmin(email, emailVerified)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function loadSchoolSettings(): Promise<SchoolSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'school'));
    if (!snap.exists()) return DEFAULT_SCHOOL_SETTINGS;
    const data = snap.data();
    return {
      schoolName: String(data.schoolName ?? DEFAULT_SCHOOL_SETTINGS.schoolName),
      teacherName: String(data.teacherName ?? DEFAULT_SCHOOL_SETTINGS.teacherName),
      subjectTitle: String(data.subjectTitle ?? DEFAULT_SCHOOL_SETTINGS.subjectTitle),
      updatedAt: toDate(data.updatedAt),
      updatedByUid: String(data.updatedByUid ?? ''),
    };
  } catch {
    return DEFAULT_SCHOOL_SETTINGS;
  }
}

export async function saveSchoolSettings(
  uid: string,
  settings: { schoolName: string; teacherName: string; subjectTitle: string }
): Promise<void> {
  const path = 'settings/school';
  try {
    const schoolName = settings.schoolName.trim().slice(0, 100);
    const teacherName = settings.teacherName.trim().slice(0, 100);
    const subjectTitle = settings.subjectTitle.trim().slice(0, 100);
    if (schoolName.length < 2 || teacherName.length < 2 || subjectTitle.length < 2) {
      throw new Error('يجب أن يحتوي كل حقل على حرفين على الأقل.');
    }
    await setDoc(doc(db, 'settings', 'school'), {
      schoolName,
      teacherName,
      subjectTitle,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createGameSession(params: {
  ownerUid?: string;
  displayName: string;
  className: ClassSection;
  mode: ParticipantMode;
}): Promise<GameSession> {
  const displayName = params.displayName.trim().slice(0, 80);
  const normalizedName = normalizeArabicName(displayName).slice(0, 80);
  if (displayName.length < 2 || normalizedName.length < 2) {
    throw new Error('يرجى إدخال اسم الطالبة أو المجموعة (حرفان على الأقل).');
  }
  const sessionId = generateSessionId();
  const ownerUid = params.ownerUid || generateOwnerToken();
  const path = `sessions/${sessionId}`;

  try {
    const batch = writeBatch(db);
    const sessionRef = doc(db, 'sessions', sessionId);
    const leaderboardRef = doc(db, 'leaderboard', sessionId);

    batch.set(sessionRef, {
      ownerUid,
      displayName,
      normalizedName,
      className: params.className,
      mode: params.mode,
      status: 'in_progress',
      currentStageIndex: 0,
      completedStagesCount: 0,
      correctCount: 0,
      answeredCount: 0,
      totalQuestions: TOTAL_QUESTIONS,
      score: 0,
      maxScore: MAX_TOTAL_SCORE,
      accuracy: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      completedAt: null,
    });

    batch.set(leaderboardRef, {
      ownerUid,
      displayName,
      className: params.className,
      mode: params.mode,
      status: 'in_progress',
      completedStagesCount: 0,
      correctCount: 0,
      totalQuestions: TOTAL_QUESTIONS,
      score: 0,
      maxScore: MAX_TOTAL_SCORE,
      accuracy: 0,
      updatedAt: serverTimestamp(),
      completedAt: null,
    });

    await batch.commit();

    const now = new Date();
    const created: GameSession = {
      id: sessionId,
      ownerUid,
      displayName,
      normalizedName,
      className: params.className,
      mode: params.mode,
      status: 'in_progress',
      currentStageIndex: 0,
      completedStagesCount: 0,
      correctCount: 0,
      answeredCount: 0,
      totalQuestions: TOTAL_QUESTIONS,
      score: 0,
      maxScore: MAX_TOTAL_SCORE,
      accuracy: 0,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };

    const existingLocal = loadLocalSessions();
    saveLocalSessions([created, ...existingLocal]);
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitStageAnswers(params: {
  session: GameSession;
  stageIndex: number;
  responses: Record<string, string>;
}): Promise<{
  updatedSession: GameSession;
  stageRecord: StageAnswerRecord;
}> {
  const { session, stageIndex, responses } = params;
  const stage = CURRICULUM_STAGES[stageIndex];
  if (!stage) throw new Error('المرحلة غير موجودة.');
  if (session.status === 'completed') {
    throw new Error('تم إكمال الرحلة وإغلاق التعديل على الإجابات.');
  }

  let stageCorrect = 0;
  let stageScore = 0;
  const stageMaxScore = stage.questions.reduce((s, q) => s + q.points, 0);
  const cleanResponses: Record<string, string> = {};

  for (const q of stage.questions) {
    const raw = (responses[q.id] ?? '').trim().slice(0, 200);
    cleanResponses[q.id] = raw;
    if (raw === q.correctAnswer) {
      stageCorrect += 1;
      stageScore += q.points;
    }
  }

  const nextCompletedStages = session.completedStagesCount + 1;
  const nextCorrect = session.correctCount + stageCorrect;
  const nextAnswered = session.answeredCount + stage.questions.length;
  const nextScore = session.score + stageScore;
  const nextAccuracy = nextAnswered > 0 ? Math.round((nextCorrect / nextAnswered) * 100) : 0;
  const isAllComplete = nextCompletedStages >= CURRICULUM_STAGES.length;
  const nextStatus = isAllComplete ? 'completed' : 'in_progress';
  const nextStageIndex = isAllComplete ? CURRICULUM_STAGES.length : stageIndex + 1;

  const path = `sessions/${session.id}/answers/${stage.id}`;

  try {
    const batch = writeBatch(db);
    const answerRef = doc(db, 'sessions', session.id, 'answers', stage.id);
    const sessionRef = doc(db, 'sessions', session.id);
    const leaderboardRef = doc(db, 'leaderboard', session.id);

    batch.set(answerRef, {
      ownerUid: session.ownerUid,
      stageId: stage.id,
      stageNumber: stage.number,
      correctCount: stageCorrect,
      totalCount: stage.questions.length,
      score: stageScore,
      maxScore: stageMaxScore,
      responses: cleanResponses,
      submittedAt: serverTimestamp(),
    });

    batch.update(sessionRef, {
      currentStageIndex: nextStageIndex,
      completedStagesCount: nextCompletedStages,
      correctCount: nextCorrect,
      answeredCount: nextAnswered,
      score: nextScore,
      accuracy: nextAccuracy,
      status: nextStatus,
      updatedAt: serverTimestamp(),
      completedAt: isAllComplete ? serverTimestamp() : null,
    });

    batch.update(leaderboardRef, {
      completedStagesCount: nextCompletedStages,
      correctCount: nextCorrect,
      score: nextScore,
      accuracy: nextAccuracy,
      status: nextStatus,
      updatedAt: serverTimestamp(),
      completedAt: isAllComplete ? serverTimestamp() : null,
    });

    await batch.commit();

    const now = new Date();
    const updatedSession: GameSession = {
      ...session,
      currentStageIndex: nextStageIndex,
      completedStagesCount: nextCompletedStages,
      correctCount: nextCorrect,
      answeredCount: nextAnswered,
      score: nextScore,
      accuracy: nextAccuracy,
      status: nextStatus,
      updatedAt: now,
      completedAt: isAllComplete ? now : null,
    };

    const stageRecord: StageAnswerRecord = {
      id: stage.id,
      ownerUid: session.ownerUid,
      stageId: stage.id,
      stageNumber: stage.number,
      correctCount: stageCorrect,
      totalCount: stage.questions.length,
      score: stageScore,
      maxScore: stageMaxScore,
      responses: cleanResponses,
      submittedAt: now,
    };

    // Update local mirrors
    const localList = loadLocalSessions().map((s) =>
      s.id === updatedSession.id ? updatedSession : s
    );
    saveLocalSessions(localList);
    const localAns = loadLocalStageAnswers(session.id);
    localAns[stage.id] = stageRecord;
    saveLocalStageAnswers(session.id, localAns);

    return { updatedSession, stageRecord };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchSessionAnswers(sessionId: string): Promise<StageAnswerRecord[]> {
  const path = `sessions/${sessionId}/answers`;
  try {
    const snap = await getDocs(collection(db, 'sessions', sessionId, 'answers'));
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          ownerUid: String(data.ownerUid ?? ''),
          stageId: String(data.stageId ?? d.id),
          stageNumber: Number(data.stageNumber ?? 1),
          correctCount: Number(data.correctCount ?? 0),
          totalCount: Number(data.totalCount ?? 0),
          score: Number(data.score ?? 0),
          maxScore: Number(data.maxScore ?? 0),
          responses: (data.responses as Record<string, string>) ?? {},
          submittedAt: toDate(data.submittedAt),
        };
      })
      .sort((a, b) => a.stageNumber - b.stageNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.completedStagesCount !== a.completedStagesCount) {
      return b.completedStagesCount - a.completedStagesCount;
    }
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (a.status !== b.status) return a.status === 'completed' ? -1 : 1;
    return (a.updatedAt?.getTime() ?? 0) - (b.updatedAt?.getTime() ?? 0);
  });
}

export function subscribeLeaderboard(
  classFilter: ClassSection | 'all',
  onData: (entries: LeaderboardEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'leaderboard';
  const q =
    classFilter === 'all'
      ? query(
          collection(db, path),
          where('className', 'in', [...CLASS_SECTIONS]),
          limit(150)
        )
      : query(collection(db, path), where('className', '==', classFilter), limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) =>
        mapLeaderboard(d.id, d.data() as Record<string, unknown>)
      );
      onData(sortLeaderboard(items));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAdminSessions(
  classFilter: ClassSection | 'all',
  onData: (sessions: GameSession[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'sessions';
  const q =
    classFilter === 'all'
      ? query(collection(db, path), limit(250))
      : query(collection(db, path), where('className', '==', classFilter), limit(150));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapSession(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (b.completedStagesCount !== a.completedStagesCount) {
            return b.completedStagesCount - a.completedStagesCount;
          }
          return (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0);
        });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function transferStudentClass(
  sessionId: string,
  newClassName: ClassSection
): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'sessions', sessionId), {
      className: newClassName,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'leaderboard', sessionId), {
      className: newClassName,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentWithAnswers(sessionId: string): Promise<void> {
  const path = `sessions/${sessionId}`;
  try {
    const answersSnap = await getDocs(collection(db, 'sessions', sessionId, 'answers'));
    const batch = writeBatch(db);
    for (const answerDoc of answersSnap.docs) {
      batch.delete(answerDoc.ref);
    }
    batch.delete(doc(db, 'sessions', sessionId));
    batch.delete(doc(db, 'leaderboard', sessionId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteMultipleSessions(sessionIds: string[]): Promise<void> {
  for (const id of sessionIds) {
    await deleteStudentWithAnswers(id);
  }
}
