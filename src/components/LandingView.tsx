import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Lock,
  Play,
  Users,
  User as UserIcon,
} from 'lucide-react';
import {
  CLASS_SECTIONS,
  type ClassSection,
  type GameSession,
  type ParticipantMode,
  type SchoolSettings,
} from '../types/game';
import { CURRICULUM_STAGES, MAX_TOTAL_SCORE, TOTAL_QUESTIONS } from '../data/curriculum';

interface LandingViewProps {
  settings: SchoolSettings;
  mySessions: GameSession[];
  onStartSession: (params: {
    displayName: string;
    className: ClassSection;
    mode: ParticipantMode;
  }) => Promise<void>;
  onResumeSession: (session: GameSession) => void;
  onOpenCertificate: (session: GameSession) => void;
  onOpenLeaderboard: () => void;
  onOpenTeacher: () => void;
}

export function LandingView({
  settings,
  mySessions,
  onStartSession,
  onResumeSession,
  onOpenCertificate,
  onOpenLeaderboard,
  onOpenTeacher,
}: LandingViewProps) {
  const [mode, setMode] = useState<ParticipantMode>('student');
  const [displayName, setDisplayName] = useState('');
  const [className, setClassName] = useState<ClassSection>('2م / أ');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError(
        mode === 'group'
          ? 'يرجى كتابة اسم المجموعة (حرفان على الأقل).'
          : 'يرجى كتابة اسم الطالبة الثنائي أو الثلاثي.'
      );
      return;
    }

    try {
      setSubmitting(true);
      await onStartSession({ displayName: trimmed, className, mode });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء الرحلة، يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="arch-grid">
      {/* Split Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Intro & Direct Student Registration Form */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#0B6B53] mb-3">
              {settings.schoolName} · {settings.subjectTitle} {settings.teacherName}
            </p>
            <h1
              className="font-display text-4xl sm:text-5xl font-extrabold text-[#112420] leading-[1.2] mb-4"
              style={{ textWrap: 'balance' }}
            >
              تعلّمي المهارات الرقمية عبر رحلة تفاعلية من ست مراحل
            </h1>
            <p className="text-base sm:text-lg text-[#4E6560] leading-relaxed max-w-2xl mb-8">
              اكتبي اسمك أو اسم مجموعتك واختاري فصلك الدراسي فقط للبدء فوراً في تحديات الوسائط
              الرقمية وشوت كت وكانفا ولغة بايثون، لتصل إجاباتك مباشرةً إلى لوحة المعلمة وتحظي
              بشهادة إنجاز جاهزة للطباعة.
            </p>

            {/* Name + Class Entry Card */}
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#DDE5E1] rounded-xl p-6 sm:p-7 max-w-xl"
            >
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="font-display text-lg font-bold text-[#112420]">
                  دخول الطالبة أو المجموعة
                </h2>
                <div
                  className="inline-flex items-center p-1 bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg"
                  role="group"
                  aria-label="نوع المشاركة"
                >
                  <button
                    type="button"
                    onClick={() => setMode('student')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'student'
                        ? 'bg-white text-[#0B6B53] shadow-sm'
                        : 'text-[#4E6560] hover:text-[#112420]'
                    }`}
                  >
                    <UserIcon className="w-3.5 h-3.5" />
                    طالبة
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('group')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      mode === 'group'
                        ? 'bg-white text-[#0B6B53] shadow-sm'
                        : 'text-[#4E6560] hover:text-[#112420]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    مجموعة
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-5 gap-4 mb-4">
                <div className="sm:col-span-3">
                  <label
                    htmlFor="participant-name"
                    className="block text-xs font-semibold text-[#4E6560] mb-1.5"
                  >
                    {mode === 'group' ? 'اسم المجموعة' : 'اسم الطالبة'}
                  </label>
                  <input
                    id="participant-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    required
                    placeholder={
                      mode === 'group'
                        ? 'مثال: مجموعة النخبة الرقمية'
                        : 'مثال: سارة محمد العتيبي'
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53] focus:bg-white transition-colors"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="class-select"
                    className="block text-xs font-semibold text-[#4E6560] mb-1.5"
                  >
                    الفصل الدراسي
                  </label>
                  <select
                    id="class-select"
                    value={className}
                    onChange={(e) => setClassName(e.target.value as ClassSection)}
                    className="w-full px-3 py-2.5 text-sm font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B6B53] focus:bg-white cursor-pointer"
                  >
                    {CLASS_SECTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {submitting ? 'جارٍ الدخول للرحلة...' : 'ابدئي الرحلة التعليمية'}
              </button>
            </form>

            {/* Quick links row */}
            <div className="flex flex-wrap items-center gap-6 mt-5 text-sm font-semibold">
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center gap-1.5 text-[#4E6560] hover:text-[#0B6B53] transition-colors cursor-pointer"
              >
                استعراض لوحة الصدارة
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-[#DDE5E1]" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={onOpenTeacher}
                className="inline-flex items-center gap-1.5 text-[#4E6560] hover:text-[#0B6B53] transition-colors cursor-pointer"
              >
                دخول المعلمة {settings.teacherName}
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Geometric Curriculum Journey Illustration */}
          <div className="lg:col-span-5 flex">
            <div className="w-full bg-[#0B6B53] text-white rounded-xl p-7 sm:p-8 flex flex-col justify-between overflow-hidden relative">
              <div className="flex items-center justify-between text-xs text-white/80 mb-6">
                <span>مسار الثاني متوسط</span>
                <span className="tabular-nums">6 محطات</span>
              </div>

              <svg
                viewBox="0 0 360 320"
                className="w-full h-auto my-2"
                aria-label="خريطة مراحل رحلة المهارات الرقمية"
              >
                <path
                  d="M295 45 C190 45, 190 105, 85 105 C25 105, 25 165, 130 165 C250 165, 310 215, 235 235 C150 255, 85 245, 75 280"
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                />

                {[
                  { cx: 295, cy: 45, num: '1', label: 'الوسائط الرقمية', lx: 235, ly: 49, anchor: 'end' },
                  { cx: 85, cy: 105, num: '2', label: 'شوت كت Shotcut', lx: 112, ly: 109, anchor: 'start' },
                  { cx: 130, cy: 165, num: '3', label: 'تصميم كانفا', lx: 158, ly: 169, anchor: 'start' },
                  { cx: 235, cy: 235, num: '4', label: 'بايثون والشروط', lx: 205, ly: 239, anchor: 'end' },
                  { cx: 75, cy: 280, num: '5–6', label: 'الحلقات والدوال والشهادة', lx: 105, ly: 284, anchor: 'start' },
                ].map((node, i) => (
                  <g key={node.num}>
                    <circle
                      cx={node.cx}
                      cy={node.cy}
                      r={i === 4 ? 22 : 18}
                      fill={i === 4 ? '#B7831D' : '#FFFFFF'}
                      fillOpacity={i === 4 ? 1 : 0.96}
                    />
                    <text
                      x={node.cx}
                      y={node.cy + 5}
                      textAnchor="middle"
                      fill={i === 4 ? '#FFFFFF' : '#0B6B53'}
                      fontSize={i === 4 ? '12' : '14'}
                      fontWeight="700"
                      style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                    >
                      {node.num}
                    </text>
                    <text
                      x={node.lx}
                      y={node.ly}
                      textAnchor={node.anchor as 'start' | 'end'}
                      fill="#FFFFFF"
                      fontSize="14"
                      fontWeight="600"
                    >
                      {node.label}
                    </text>
                  </g>
                ))}
              </svg>

              <div className="pt-5 border-t border-white/15 flex items-center justify-between text-xs text-white/85">
                <span>عند إتمام المرحلة السادسة</span>
                <span className="font-semibold text-[#F6D58E]">تُقفل الإجابات وتصدر الشهادة</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 bg-white border border-[#DDE5E1] rounded-xl p-5 sm:p-6 tabular-nums">
          <div className="px-3">
            <div className="text-xs text-[#4E6560] mb-1">عدد المراحل</div>
            <div className="font-display text-2xl font-extrabold text-[#112420]">
              {CURRICULUM_STAGES.length} مراحل
            </div>
          </div>
          <div className="px-3 lg:border-r lg:border-[#DDE5E1]">
            <div className="text-xs text-[#4E6560] mb-1">إجمالي الأسئلة</div>
            <div className="font-display text-2xl font-extrabold text-[#112420]">
              {TOTAL_QUESTIONS} سؤالاً
            </div>
          </div>
          <div className="px-3 lg:border-r lg:border-[#DDE5E1]">
            <div className="text-xs text-[#4E6560] mb-1">الدرجة القصوى</div>
            <div className="font-display text-2xl font-extrabold text-[#0B6B53]">
              {MAX_TOTAL_SCORE} نقطة
            </div>
          </div>
          <div className="px-3 lg:border-r lg:border-[#DDE5E1]">
            <div className="text-xs text-[#4E6560] mb-1">الفصول المعتمدة</div>
            <div className="font-display text-2xl font-extrabold text-[#112420]">
              2م / أ · ب · ج
            </div>
          </div>
        </div>
      </section>

      {/* Saved local sessions (resume or print certificate) */}
      {mySessions.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-[#112420]">
              رحلاتي المسجّلة على هذا الجهاز
            </h2>
            <span className="text-xs text-[#4E6560] tabular-nums">
              {mySessions.length} رحلة
            </span>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mySessions.map((sess) => {
              const isCompleted = sess.status === 'completed';
              return (
                <div
                  key={sess.id}
                  className="bg-white border border-[#DDE5E1] rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#4E6560] mb-1.5">
                      <span>
                        {sess.mode === 'group' ? 'مجموعة' : 'طالبة'} · {sess.className}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isCompleted ? 'text-[#0B6B53]' : 'text-[#B7831D]'
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            مكتملة ومقفلة
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            قيد التقدم
                          </>
                        )}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#112420] truncate">
                      {sess.displayName}
                    </h3>
                    <div className="mt-3 text-xs text-[#4E6560] flex items-center gap-3 tabular-nums">
                      <span>
                        المراحل: {sess.completedStagesCount}/{CURRICULUM_STAGES.length}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        الدرجة: {sess.score}/{sess.maxScore}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>الدقة: {sess.accuracy}%</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onResumeSession(sess)}
                      className="flex-1 px-4 py-2 text-xs font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg hover:bg-[#EBF4F1] transition-colors cursor-pointer"
                    >
                      {isCompleted ? 'استعراض الإجابات' : 'متابعة الرحلة'}
                    </button>
                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => onOpenCertificate(sess)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B7831D] rounded-lg hover:bg-[#996B14] transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        الشهادة
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6-Stage Syllabus Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-[#112420]">
            محتوى المراحل التعليمية
          </h2>
          <p className="text-sm text-[#4E6560] mt-1">
            جميع التدريبات مأخوذة مباشرةً من أوراق عمل مادة المهارات الرقمية للصف الثاني متوسط.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CURRICULUM_STAGES.map((stage) => (
            <article
              key={stage.id}
              className="bg-white border border-[#DDE5E1] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#4E6560] mb-3 tabular-nums">
                  <span className="font-mono font-semibold text-[#0B6B53]">
                    0{stage.number}. {stage.unitLabel}
                  </span>
                  <span>{stage.pagesRef}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#112420] mb-1.5">
                  {stage.title}
                </h3>
                <p className="text-sm text-[#4E6560] leading-relaxed">{stage.subtitle}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-[#DDE5E1] flex items-center justify-between text-xs text-[#4E6560] tabular-nums">
                <span>{stage.questions.length} أسئلة تفاعلية</span>
                <span>{stage.questions.length * 10} نقطة</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
