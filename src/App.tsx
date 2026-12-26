import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from './firebase/config';
import {
  checkIsAdmin,
  createGameSession,
  DEFAULT_SCHOOL_SETTINGS,
  loadLocalSessions,
  loadLocalStageAnswers,
  loadSchoolSettings,
  submitStageAnswers,
  syncLocalSessionsWithServer,
} from './firebase/gameService';
import type {
  ClassSection,
  GameSession,
  ParticipantMode,
  SchoolSettings,
  StageAnswerRecord,
} from './types/game';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav, type AppView } from './components/TopNav';
import { LandingView } from './components/LandingView';
import { GamePlayView } from './components/GamePlayView';
import { LeaderboardView } from './components/LeaderboardView';
import { TeacherDashboardView } from './components/TeacherDashboardView';
import { CertificateView } from './components/CertificateView';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [view, setView] = useState<AppView>('home');
  const [certificateOrigin, setCertificateOrigin] = useState<AppView>('game');

  const [mySessions, setMySessions] = useState<GameSession[]>(() => loadLocalSessions());
  const [activeSession, setActiveSession] = useState<GameSession | null>(null);
  const [activeStageAnswers, setActiveStageAnswers] = useState<
    Record<string, StageAnswerRecord>
  >({});
  const [certificateSession, setCertificateSession] = useState<GameSession | null>(null);

  useEffect(() => {
    void testConnection();
    void loadSchoolSettings().then(setSettings);
    void syncLocalSessionsWithServer().then(setMySessions);

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminStatus = await checkIsAdmin(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const handleTeacherSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('home');
  };

  const handleStartSession = async (params: {
    displayName: string;
    className: ClassSection;
    mode: ParticipantMode;
  }) => {
    const session = await createGameSession({
      ownerUid: user?.uid,
      displayName: params.displayName,
      className: params.className,
      mode: params.mode,
    });
    setMySessions((prev) => [session, ...prev]);
    setActiveSession(session);
    setActiveStageAnswers({});
    setView('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResumeSession = (session: GameSession) => {
    setActiveSession(session);
    setActiveStageAnswers(loadLocalStageAnswers(session.id));
    setView('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitStage = async (stageIndex: number, responses: Record<string, string>) => {
    if (!activeSession) return;
    const { updatedSession, stageRecord } = await submitStageAnswers({
      session: activeSession,
      stageIndex,
      responses,
    });
    setActiveSession(updatedSession);
    setActiveStageAnswers((prev) => ({ ...prev, [stageRecord.stageId]: stageRecord }));
    setMySessions((prev) =>
      prev.map((s) => (s.id === updatedSession.id ? updatedSession : s))
    );
  };

  const handleOpenCertificate = (session: GameSession, origin: AppView) => {
    setCertificateSession(session);
    setCertificateOrigin(origin);
    setView('certificate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8F7] text-[#4E6560] text-sm font-semibold">
        جارٍ تهيئة رحلة المهارات الرقمية...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-[#112420]" dir="rtl">
      <TopNav
        currentView={view}
        onNavigate={(next) => {
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onSignOut={handleSignOut}
        hasActiveSession={Boolean(activeSession)}
      />

      <main className="flex-1">
        {view === 'home' && (
          <LandingView
            settings={settings}
            mySessions={mySessions}
            onStartSession={handleStartSession}
            onResumeSession={handleResumeSession}
            onOpenCertificate={(sess) => handleOpenCertificate(sess, 'home')}
            onOpenLeaderboard={() => setView('leaderboard')}
            onOpenTeacher={() => setView('teacher')}
          />
        )}

        {view === 'game' && activeSession && (
          <GamePlayView
            session={activeSession}
            stageAnswers={activeStageAnswers}
            onSubmitStage={handleSubmitStage}
            onOpenCertificate={() => handleOpenCertificate(activeSession, 'game')}
            onExitHome={() => setView('home')}
          />
        )}

        {view === 'leaderboard' && <LeaderboardView settings={settings} />}

        {view === 'teacher' && (
          <TeacherDashboardView
            user={user}
            isAdmin={isAdmin}
            settings={settings}
            onSettingsUpdated={setSettings}
            onSignIn={handleTeacherSignIn}
            onOpenCertificate={(sess) => handleOpenCertificate(sess, 'teacher')}
          />
        )}

        {view === 'certificate' && certificateSession && (
          <CertificateView
            session={certificateSession}
            settings={settings}
            onBack={() => setView(certificateOrigin)}
            backLabel={
              certificateOrigin === 'teacher'
                ? 'العودة إلى لوحة المعلمة'
                : certificateOrigin === 'game'
                  ? 'العودة إلى مراجعة الإجابات'
                  : 'العودة إلى الرئيسية'
            }
          />
        )}
      </main>

      <footer className="no-print border-t border-[#DDE5E1] bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4E6560]">
          <span>
            {settings.schoolName} · مادة المهارات الرقمية · الصف الثاني متوسط
          </span>
          <span className="font-semibold text-[#0B6B53]">
            إعداد {settings.subjectTitle}: {settings.teacherName}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
