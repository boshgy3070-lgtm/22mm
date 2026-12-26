import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  CopyX,
  Eye,
  Lock,
  LogIn,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  CLASS_SECTIONS,
  type ClassSection,
  type GameSession,
  type SchoolSettings,
  type StageAnswerRecord,
} from '../types/game';
import { CURRICULUM_STAGES } from '../data/curriculum';
import {
  deleteMultipleSessions,
  deleteStudentWithAnswers,
  fetchSessionAnswers,
  saveSchoolSettings,
  subscribeAdminSessions,
  transferStudentClass,
} from '../firebase/gameService';
import { formatArabicDateTime, normalizeArabicName } from '../utils/arabic';

type TeacherTab = 'progress' | 'leaderboard' | 'duplicates' | 'settings';

interface TeacherDashboardViewProps {
  user: User | null;
  isAdmin: boolean;
  settings: SchoolSettings;
  onSettingsUpdated: (next: SchoolSettings) => void;
  onSignIn: () => Promise<void>;
  onOpenCertificate: (session: GameSession) => void;
}

export function TeacherDashboardView({
  user,
  isAdmin,
  settings,
  onSettingsUpdated,
  onSignIn,
  onOpenCertificate,
}: TeacherDashboardViewProps) {
  const [entryTeacherName, setEntryTeacherName] = useState(settings.teacherName);
  const [classFilter, setClassFilter] = useState<ClassSection | 'all'>('all');
  const [activeTab, setActiveTab] = useState<TeacherTab>('progress');
  const [searchQuery, setSearchQuery] = useState('');

  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Answers inspector drawer
  const [selectedSession, setSelectedSession] = useState<GameSession | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<StageAnswerRecord[]>([]);
  const [loadingAnswers, setLoadingAnswers] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<GameSession | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // School settings form
  const [schoolNameDraft, setSchoolNameDraft] = useState(settings.schoolName);
  const [teacherNameDraft, setTeacherNameDraft] = useState(settings.teacherName);
  const [subjectTitleDraft, setSubjectTitleDraft] = useState(settings.subjectTitle);

  useEffect(() => {
    setSchoolNameDraft(settings.schoolName);
    setTeacherNameDraft(settings.teacherName);
    setSubjectTitleDraft(settings.subjectTitle);
    setEntryTeacherName(settings.teacherName);
  }, [settings]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    setLoading(true);
    setError(null);
    const unsub = subscribeAdminSessions(
      classFilter,
      (data) => {
        setSessions(data);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user, isAdmin, classFilter]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filteredSessions = useMemo(() => {
    const q = normalizeArabicName(searchQuery);
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.normalizedName.includes(q) ||
        normalizeArabicName(s.displayName).includes(q) ||
        s.className.includes(searchQuery.trim())
    );
  }, [sessions, searchQuery]);

  // Duplicate group detection (handles Arabic spelling normalization)
  const duplicateGroups = useMemo(() => {
    const map = new Map<string, GameSession[]>();
    for (const s of sessions) {
      const key = `${s.className}::${s.normalizedName || normalizeArabicName(s.displayName)}`;
      const existing = map.get(key) ?? [];
      existing.push(s);
      map.set(key, existing);
    }
    return Array.from(map.entries())
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => {
        const sorted = [...list].sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (b.completedStagesCount !== a.completedStagesCount) {
            return b.completedStagesCount - a.completedStagesCount;
          }
          return (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0);
        });
        return {
          key,
          className: sorted[0].className,
          displayName: sorted[0].displayName,
          bestSession: sorted[0],
          duplicatesToRemove: sorted.slice(1),
          all: sorted,
        };
      });
  }, [sessions]);

  const totalDuplicatesCount = duplicateGroups.reduce(
    (sum, g) => sum + g.duplicatesToRemove.length,
    0
  );

  // KPI metrics
  const completedCount = sessions.filter((s) => s.status === 'completed').length;
  const inProgressCount = sessions.length - completedCount;
  const avgAccuracy =
    sessions.length > 0
      ? Math.round(sessions.reduce((s, x) => s + x.accuracy, 0) / sessions.length)
      : 0;

  const handleOpenAnswers = async (sess: GameSession) => {
    setSelectedSession(sess);
    setSelectedAnswers([]);
    setLoadingAnswers(true);
    try {
      const records = await fetchSessionAnswers(sess.id);
      setSelectedAnswers(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل إجابات الطالبة.');
    } finally {
      setLoadingAnswers(false);
    }
  };

  const handleTransferClass = async (sess: GameSession, nextClass: ClassSection) => {
    if (sess.className === nextClass) return;
    try {
      setBusyAction(`transfer_${sess.id}`);
      await transferStudentClass(sess.id, nextClass);
      showToast(`تم نقل «${sess.displayName}» إلى فصل ${nextClass}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر نقل الطالبة.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setBusyAction(`delete_${deleteTarget.id}`);
      await deleteStudentWithAnswers(deleteTarget.id);
      if (selectedSession?.id === deleteTarget.id) {
        setSelectedSession(null);
      }
      showToast(`تم حذف «${deleteTarget.displayName}» مع جميع إجاباتها.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف السجل.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCleanupAllDuplicates = async () => {
    const ids = duplicateGroups.flatMap((g) => g.duplicatesToRemove.map((d) => d.id));
    if (ids.length === 0) return;
    try {
      setBusyAction('cleanup_dups');
      await deleteMultipleSessions(ids);
      showToast(`تم حذف ${ids.length} من الأسماء المكررة والإبقاء على أفضل محاولة لكل طالبة.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف المكررات.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      setBusyAction('save_settings');
      await saveSchoolSettings(user.uid, {
        schoolName: schoolNameDraft,
        teacherName: teacherNameDraft,
        subjectTitle: subjectTitleDraft,
      });
      onSettingsUpdated({
        schoolName: schoolNameDraft.trim(),
        teacherName: teacherNameDraft.trim(),
        subjectTitle: subjectTitleDraft.trim(),
        updatedAt: new Date(),
        updatedByUid: user.uid,
      });
      showToast('تم حفظ إعدادات المدرسة والمعلمة بنجاح وتحديث الشهادات.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setBusyAction(null);
    }
  };

  // Unauthenticated Teacher Entry Gate
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-8">
          <p className="text-xs font-semibold text-[#0B6B53] mb-1">
            {settings.schoolName} · {settings.subjectTitle}
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#112420] mb-2">
            دخول بوابة المعلمة
          </h1>
          <p className="text-sm text-[#4E6560] mb-6 leading-relaxed">
            أدخلي اسمك واختاري الفصل الدراسي ثم سجّلي الدخول بحساب Google المعتمد لعرض تقدم الطالبات،
            لوحة الصدارة، حذف المكررات، ونقل الطالبات بين الفصول.
          </p>

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-semibold text-[#4E6560] mb-1.5">
                اسم المعلمة
              </label>
              <input
                type="text"
                value={entryTeacherName}
                onChange={(e) => setEntryTeacherName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4E6560] mb-1.5">
                اختيار الفصل الافتراضي
              </label>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value as ClassSection | 'all')}
                className="w-full px-3.5 py-2.5 text-sm font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53]"
              >
                <option value="all">جميع الفصول (2م / أ - ب - ج)</option>
                {CLASS_SECTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSignIn()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            تسجيل دخول المعلمة بحساب Google
          </button>
        </div>
      </div>
    );
  }

  // Signed in but not Admin
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-[#B7831D] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#112420] mb-2">
            هذه الصفحة مخصصة للمعلمة فقط
          </h2>
          <p className="text-sm text-[#4E6560] leading-relaxed">
            الحساب المسجّل حالياً (<span className="font-mono text-xs">{user.email}</span>) لا يملك
            صلاحيات الإدارة. يرجى تسجيل الدخول بحساب معلمة المهارات الرقمية المعتمد.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 bg-[#0B6B53] text-white text-sm font-semibold px-5 py-3 rounded-lg shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Teacher Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-[#0B6B53] mb-1">
            {settings.schoolName} · {settings.subjectTitle}
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#112420]">
            لوحة المعلمة {settings.teacherName}
          </h1>
        </div>

        {/* Class filter selector */}
        <div
          className="inline-flex items-center p-1 bg-white border border-[#DDE5E1] rounded-lg"
          role="group"
          aria-label="تصفية الفصول"
        >
          <button
            type="button"
            onClick={() => setClassFilter('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              classFilter === 'all'
                ? 'bg-[#0B6B53] text-white'
                : 'text-[#4E6560] hover:text-[#112420]'
            }`}
          >
            الكل
          </button>
          {CLASS_SECTIONS.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setClassFilter(cls)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                classFilter === cls
                  ? 'bg-[#0B6B53] text-white'
                  : 'text-[#4E6560] hover:text-[#112420]'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 tabular-nums">
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-5">
          <div className="text-xs text-[#4E6560] mb-1">إجمالي الطالبات والمجموعات</div>
          <div className="font-display text-2xl font-extrabold text-[#112420]">
            {sessions.length}
          </div>
        </div>
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-5">
          <div className="text-xs text-[#4E6560] mb-1">أتمّت الرحلة (مقفلة)</div>
          <div className="font-display text-2xl font-extrabold text-[#0B6B53]">
            {completedCount}
          </div>
        </div>
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-5">
          <div className="text-xs text-[#4E6560] mb-1">قيد التقدم</div>
          <div className="font-display text-2xl font-extrabold text-[#B7831D]">
            {inProgressCount}
          </div>
        </div>
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-5">
          <div className="text-xs text-[#4E6560] mb-1">متوسط الدقة</div>
          <div className="font-display text-2xl font-extrabold text-[#112420]">
            {avgAccuracy}%
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DDE5E1] mb-6">
        {(
          [
            { id: 'progress', label: 'تقدم الطالبات والإجابات', icon: Users },
            { id: 'leaderboard', label: 'لوحة الصدارة', icon: Trophy },
            {
              id: 'duplicates',
              label: `الأسماء المكررة (${totalDuplicatesCount})`,
              icon: CopyX,
            },
            { id: 'settings', label: 'إعدادات المعلمة والمدرسة', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#0B6B53] text-[#0B6B53]'
                  : 'border-transparent text-[#4E6560] hover:text-[#112420]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl p-4 mb-6 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* TAB 1: Progress & Answers */}
      {activeTab === 'progress' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#4E6560] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحثي باسم الطالبة أو المجموعة..."
                className="w-full pr-10 pl-4 py-2.5 text-sm bg-white border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53]"
              />
            </div>
            <div className="text-xs text-[#4E6560] tabular-nums">
              المعروض: {filteredSessions.length} سجل
            </div>
          </div>

          <div className="bg-white border border-[#DDE5E1] rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-sm text-[#4E6560]">
                جارٍ تحميل بيانات الطالبات...
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#4E6560]">
                لا توجد بيانات مطابقة حالياً.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#F6F8F7] border-b border-[#DDE5E1] text-xs font-semibold text-[#4E6560]">
                    <tr>
                      <th className="py-3.5 px-4">الاسم</th>
                      <th className="py-3.5 px-4">الفصل (نقل سريع)</th>
                      <th className="py-3.5 px-4">المراحل</th>
                      <th className="py-3.5 px-4">الدرجة</th>
                      <th className="py-3.5 px-4">الدقة</th>
                      <th className="py-3.5 px-4">الحالة</th>
                      <th className="py-3.5 px-4 text-left">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE5E1] tabular-nums">
                    {filteredSessions.map((sess) => {
                      const pct = Math.round(
                        (sess.completedStagesCount / CURRICULUM_STAGES.length) * 100
                      );
                      return (
                        <tr
                          key={sess.id}
                          className="hover:bg-[#F6F8F7]/50 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-[#112420]">
                              {sess.displayName}
                            </div>
                            <div className="text-xs text-[#4E6560]">
                              {sess.mode === 'group' ? 'مجموعة' : 'طالبة'} ·{' '}
                              {formatArabicDateTime(sess.updatedAt)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <select
                              aria-label={`نقل ${sess.displayName} إلى فصل آخر`}
                              value={sess.className}
                              disabled={busyAction === `transfer_${sess.id}`}
                              onChange={(e) =>
                                handleTransferClass(sess, e.target.value as ClassSection)
                              }
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B6B53] cursor-pointer"
                            >
                              {CLASS_SECTIONS.map((cls) => (
                                <option key={cls} value={cls}>
                                  {cls}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="text-xs font-semibold text-[#112420] mb-1">
                              {sess.completedStagesCount} / {CURRICULUM_STAGES.length}
                            </div>
                            <div className="w-20 h-1.5 bg-[#F6F8F7] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#0B6B53]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#0B6B53] whitespace-nowrap">
                            {sess.score} / {sess.maxScore}
                          </td>
                          <td className="py-3.5 px-4 text-[#112420] whitespace-nowrap">
                            {sess.accuracy}%
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {sess.status === 'completed' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6B53]">
                                <Lock className="w-3.5 h-3.5" />
                                مكتملة ومقفلة
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-[#B7831D]">
                                قيد التقدم
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenAnswers(sess)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-md hover:bg-[#EBF4F1] cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                الإجابات
                              </button>
                              {sess.status === 'completed' && (
                                <button
                                  type="button"
                                  onClick={() => onOpenCertificate(sess)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#B7831D] bg-[#FBF5E8] border border-[#B7831D]/30 rounded-md hover:bg-[#F7EBCB] cursor-pointer"
                                >
                                  <Award className="w-3.5 h-3.5" />
                                  الشهادة
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(sess)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                حذف
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Teacher Leaderboard */}
      {activeTab === 'leaderboard' && (
        <div className="bg-white border border-[#DDE5E1] rounded-xl overflow-hidden">
          {sessions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#4E6560]">
              لا توجد مشاركات بعد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#F6F8F7] border-b border-[#DDE5E1] text-xs font-semibold text-[#4E6560]">
                  <tr>
                    <th className="py-3.5 px-4">الترتيب</th>
                    <th className="py-3.5 px-4">الاسم</th>
                    <th className="py-3.5 px-4">الفصل</th>
                    <th className="py-3.5 px-4">المراحل المكتملة</th>
                    <th className="py-3.5 px-4">الإجابات الصحيحة</th>
                    <th className="py-3.5 px-4">النقاط</th>
                    <th className="py-3.5 px-4">الدقة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE5E1] tabular-nums">
                  {[...sessions]
                    .sort((a, b) => {
                      if (b.score !== a.score) return b.score - a.score;
                      if (b.completedStagesCount !== a.completedStagesCount) {
                        return b.completedStagesCount - a.completedStagesCount;
                      }
                      return b.accuracy - a.accuracy;
                    })
                    .map((s, i) => (
                      <tr key={s.id} className="hover:bg-[#F6F8F7]/60">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#0B6B53]">
                          {i + 1}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#112420]">
                          {s.displayName}
                        </td>
                        <td className="py-3.5 px-4 text-[#4E6560]">{s.className}</td>
                        <td className="py-3.5 px-4">
                          {s.completedStagesCount} / {CURRICULUM_STAGES.length}
                        </td>
                        <td className="py-3.5 px-4">
                          {s.correctCount} / {s.totalQuestions}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#0B6B53]">{s.score}</td>
                        <td className="py-3.5 px-4">{s.accuracy}%</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Duplicate Cleanup */}
      {activeTab === 'duplicates' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DDE5E1] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#112420]">
                كشف أسماء الطالبات والمجموعات المكررة
              </h2>
              <p className="text-sm text-[#4E6560] mt-0.5">
                يتعرف النظام تلقائياً على الأسماء المتطابقة في نفس الفصل حتى مع اختلاف الهمزات أو التاء المربوطة أو المسافات.
              </p>
            </div>
            {totalDuplicatesCount > 0 && (
              <button
                type="button"
                disabled={busyAction === 'cleanup_dups'}
                onClick={handleCleanupAllDuplicates}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                {busyAction === 'cleanup_dups'
                  ? 'جارٍ الحذف...'
                  : `حذف جميع المكررات (${totalDuplicatesCount})`}
              </button>
            )}
          </div>

          {duplicateGroups.length === 0 ? (
            <div className="bg-white border border-[#DDE5E1] rounded-xl p-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#0B6B53] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#112420]">
                ممتاز! لا توجد أسماء مجموعات أو طالبات مكررة حالياً.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {duplicateGroups.map((group) => (
                <div
                  key={group.key}
                  className="bg-white border border-[#DDE5E1] rounded-xl p-5"
                >
                  <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#DDE5E1]">
                    <div className="font-display text-base font-bold text-[#112420]">
                      {group.displayName} · {group.className}
                    </div>
                    <span className="text-xs font-semibold text-[#B7831D]">
                      {group.all.length} سجلات متشابهة
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.all.map((sess, idx) => {
                      const isBest = idx === 0;
                      return (
                        <div
                          key={sess.id}
                          className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border ${
                            isBest
                              ? 'bg-[#EBF4F1] border-[#0B6B53]/30'
                              : 'bg-[#F6F8F7] border-[#DDE5E1]'
                          }`}
                        >
                          <div className="text-sm">
                            <span className="font-bold text-[#112420]">
                              {sess.displayName}
                            </span>
                            <span className="mx-2 text-[#4E6560]">·</span>
                            <span className="text-xs text-[#4E6560] tabular-nums">
                              {sess.score} نقطة · {sess.completedStagesCount}/{CURRICULUM_STAGES.length} مراحل · {sess.accuracy}%
                            </span>
                            {isBest && (
                              <span className="mr-3 text-xs font-bold text-[#0B6B53]">
                                (يُنصح بالإبقاء عليه)
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(sess)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            حذف هذا السجل
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: School & Teacher Settings */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl bg-white border border-[#DDE5E1] rounded-xl p-6 sm:p-8 space-y-5"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-[#112420]">
              إعدادات المعلمة والمدرسة
            </h2>
            <p className="text-sm text-[#4E6560] mt-1">
              تظهر هذه البيانات مباشرةً في واجهة الموقع وعلى شهادات الإنجاز المطبوعة للطالبات.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E6560] mb-1.5">
              اسم المدرسة
            </label>
            <input
              type="text"
              value={schoolNameDraft}
              onChange={(e) => setSchoolNameDraft(e.target.value)}
              maxLength={100}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E6560] mb-1.5">
              المسمى الوظيفي / المادة
            </label>
            <input
              type="text"
              value={subjectTitleDraft}
              onChange={(e) => setSubjectTitleDraft(e.target.value)}
              maxLength={100}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4E6560] mb-1.5">
              اسم المعلمة
            </label>
            <input
              type="text"
              value={teacherNameDraft}
              onChange={(e) => setTeacherNameDraft(e.target.value)}
              maxLength={100}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53]"
            />
          </div>

          <button
            type="submit"
            disabled={busyAction === 'save_settings'}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {busyAction === 'save_settings' ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
          </button>
        </form>
      )}

      {/* Student Answers Inspector Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-[#DDE5E1]">
            <div className="px-6 py-4 border-b border-[#DDE5E1] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#4E6560]">
                  {selectedSession.mode === 'group' ? 'مجموعة' : 'طالبة'} ·{' '}
                  {selectedSession.className} · {selectedSession.score}/{selectedSession.maxScore} نقطة
                </div>
                <h2 className="font-display text-xl font-bold text-[#112420]">
                  إجابات: {selectedSession.displayName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="p-2 text-[#4E6560] hover:bg-[#F6F8F7] rounded-lg cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {loadingAnswers ? (
                <div className="text-center py-8 text-sm text-[#4E6560]">
                  جارٍ تحميل الإجابات التفصيلية...
                </div>
              ) : selectedAnswers.length === 0 ? (
                <div className="text-center py-8 text-sm text-[#4E6560]">
                  لم تُرسل الطالبة أي مرحلة بعد.
                </div>
              ) : (
                selectedAnswers.map((rec) => {
                  const stageDef = CURRICULUM_STAGES.find((s) => s.id === rec.stageId);
                  if (!stageDef) return null;
                  return (
                    <div key={rec.id} className="space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-[#DDE5E1]">
                        <h3 className="font-display text-base font-bold text-[#0B6B53]">
                          {stageDef.unitLabel}: {stageDef.title}
                        </h3>
                        <span className="text-xs font-semibold text-[#4E6560] tabular-nums">
                          {rec.correctCount}/{rec.totalCount} صحيحة · {rec.score} نقطة
                        </span>
                      </div>
                      <div className="space-y-2">
                        {stageDef.questions.map((q, idx) => {
                          const ans = rec.responses[q.id] ?? '—';
                          const ok = ans === q.correctAnswer;
                          return (
                            <div
                              key={q.id}
                              className={`p-3 rounded-lg border text-xs sm:text-sm ${
                                ok
                                  ? 'bg-[#EBF4F1]/60 border-[#0B6B53]/25'
                                  : 'bg-red-50/70 border-red-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <span className="font-semibold text-[#112420]">
                                  {idx + 1}. {q.prompt}
                                </span>
                                {ok ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#0B6B53] shrink-0 mt-0.5" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                                )}
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                                <span className={ok ? 'text-[#0B6B53] font-semibold' : 'text-red-700 font-semibold'}>
                                  إجابة الطالبة: {ans}
                                </span>
                                {!ok && (
                                  <span className="text-[#0B6B53] font-semibold">
                                    الإجابة الصحيحة: {q.correctAnswer}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-[#DDE5E1]">
            <h3 className="font-display text-lg font-bold text-[#112420] mb-2">
              تأكيد حذف السجل بالكامل
            </h3>
            <p className="text-sm text-[#4E6560] leading-relaxed mb-6">
              سيتم حذف <span className="font-bold text-[#112420]">«{deleteTarget.displayName}»</span>{' '}
              ({deleteTarget.className}) مع جميع إجاباتها المسجّلة في كل المراحل وإزالتها من لوحة الصدارة
              نهائياً.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-semibold text-[#4E6560] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg hover:bg-[#EBF4F1] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busyAction === `delete_${deleteTarget.id}`}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-bold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                {busyAction === `delete_${deleteTarget.id}` ? 'جارٍ الحذف...' : 'نعم، احذف نهائياً'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
