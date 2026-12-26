import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Lock,
  Send,
  XCircle,
} from 'lucide-react';
import { GameSession, StageAnswerRecord } from '../types/game';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { CanvaToolIcon } from './CanvaToolIcon';

interface GamePlayViewProps {
  session: GameSession;
  stageAnswers: Record<string, StageAnswerRecord>;
  onSubmitStage: (stageIndex: number, responses: Record<string, string>) => Promise<void>;
  onOpenCertificate: () => void;
  onExitHome: () => void;
}

export function GamePlayView({
  session,
  stageAnswers,
  onSubmitStage,
  onOpenCertificate,
  onExitHome,
}: GamePlayViewProps) {
  const isJourneyCompleted = session.status === 'completed';

  const initialIndex = isJourneyCompleted
    ? 0
    : Math.min(session.currentStageIndex, CURRICULUM_STAGES.length - 1);

  const [viewingIndex, setViewingIndex] = useState(initialIndex);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justCompletedStage, setJustCompletedStage] = useState<number | null>(null);

  useEffect(() => {
    setError(null);
    setDrafts({});
    setJustCompletedStage(null);
  }, [viewingIndex, session.id]);

  // Move to next unlocked stage automatically when user clicks Next
  const stage = CURRICULUM_STAGES[viewingIndex];
  const submittedRecord = stageAnswers[stage.id];
  const isStageLocked = Boolean(submittedRecord) || isJourneyCompleted;

  const canAccessStage = (idx: number) => {
    if (isJourneyCompleted) return true;
    const s = CURRICULUM_STAGES[idx];
    return Boolean(stageAnswers[s.id]) || idx === session.completedStagesCount;
  };

  const answeredInDraft = stage.questions.filter((q) => Boolean(drafts[q.id])).length;
  const allAnsweredInDraft = answeredInDraft === stage.questions.length;

  const handleSelectOption = (questionId: string, value: string) => {
    if (isStageLocked) return;
    setDrafts((prev) => ({ ...prev, [questionId]: value }));
    setError(null);
  };

  const handleSubmit = async () => {
    if (isStageLocked) return;
    if (!allAnsweredInDraft) {
      const remaining = stage.questions.length - answeredInDraft;
      setError(`يرجى الإجابة عن جميع الأسئلة قبل الإرسال (متبقٍ ${remaining} سؤال).`);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmitStage(viewingIndex, drafts);
      setJustCompletedStage(viewingIndex);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال إجابات المرحلة.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoNextStage = () => {
    if (viewingIndex + 1 < CURRICULUM_STAGES.length) {
      setViewingIndex(viewingIndex + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onOpenCertificate();
    }
  };

  const progressPct = Math.round(
    (session.completedStagesCount / CURRICULUM_STAGES.length) * 100
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Locked completion banner */}
      {isJourneyCompleted && (
        <div className="bg-[#EBF4F1] border border-[#0B6B53]/30 rounded-xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-[#0B6B53] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0B6B53]">
                تم إكمال الرحلة وإغلاق التعديل على الإجابات
              </h2>
              <p className="text-sm text-[#4E6560] mt-0.5">
                أتممتِ جميع المراحل الست وحُفظت نتيجتك النهائية ({session.score} / {session.maxScore} نقطة · {session.accuracy}%). يمكنكِ مراجعة الإجابات أدناه وطباعة شهادتك.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenCertificate}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#B7831D] rounded-lg hover:bg-[#996B14] transition-colors shrink-0 cursor-pointer"
          >
            <Award className="w-4 h-4" />
            عرض وطباعة الشهادة
          </button>
        </div>
      )}

      {/* Participant summary header */}
      <div className="bg-white border border-[#DDE5E1] rounded-xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6560] mb-0.5">
            {session.mode === 'group' ? 'مجموعة' : 'طالبة'} · {session.className}
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#112420]">
            {session.displayName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm tabular-nums">
          <div>
            <div className="text-xs text-[#4E6560]">المراحل المكتملة</div>
            <div className="font-bold text-[#112420]">
              {session.completedStagesCount} / {CURRICULUM_STAGES.length}
            </div>
          </div>
          <span className="w-px h-7 bg-[#DDE5E1]" aria-hidden="true" />
          <div>
            <div className="text-xs text-[#4E6560]">النقاط</div>
            <div className="font-bold text-[#0B6B53]">
              {session.score} / {session.maxScore}
            </div>
          </div>
          <span className="w-px h-7 bg-[#DDE5E1]" aria-hidden="true" />
          <div>
            <div className="text-xs text-[#4E6560]">نسبة الإتقان</div>
            <div className="font-bold text-[#112420]">{session.accuracy}%</div>
          </div>
          <button
            type="button"
            onClick={onExitHome}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4E6560] hover:text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            الرئيسية
          </button>
        </div>
      </div>

      {/* Two-Zone Layout */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Stage Progress Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-[#DDE5E1] rounded-xl p-4 lg:sticky lg:top-20">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4E6560] mb-2">
            <span>تقدّم الرحلة</span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2 bg-[#F6F8F7] rounded-full overflow-hidden mb-5">
            <div
              className="h-full bg-[#0B6B53] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="space-y-2">
            {CURRICULUM_STAGES.map((st, idx) => {
              const rec = stageAnswers[st.id];
              const accessible = canAccessStage(idx);
              const active = idx === viewingIndex;
              return (
                <button
                  key={st.id}
                  type="button"
                  disabled={!accessible}
                  onClick={() => accessible && setViewingIndex(idx)}
                  className={`w-full text-right p-3 rounded-lg border transition-colors flex items-start justify-between gap-2 ${
                    active
                      ? 'bg-[#EBF4F1] border-[#0B6B53]/40 text-[#0B6B53]'
                      : rec
                        ? 'bg-[#F6F8F7] border-[#DDE5E1] text-[#112420] hover:bg-[#EBF4F1]/60'
                        : accessible
                          ? 'bg-white border-[#DDE5E1] text-[#112420] hover:bg-[#F6F8F7]'
                          : 'bg-[#F6F8F7]/60 border-transparent text-[#4E6560]/60 cursor-not-allowed'
                  } ${accessible ? 'cursor-pointer' : ''}`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold opacity-80">
                      {st.unitLabel}
                    </div>
                    <div className="text-sm font-bold truncate">{st.title}</div>
                    {rec && (
                      <div className="text-[11px] text-[#0B6B53] font-semibold mt-0.5 tabular-nums">
                        {rec.correctCount}/{rec.totalCount} صحيحة · {rec.score} نقطة
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 mt-0.5">
                    {rec ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0B6B53]" />
                    ) : accessible ? (
                      <span className="font-mono text-xs font-bold">{st.number}</span>
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Interactive Stage */}
        <section className="lg:col-span-9 space-y-5">
          {/* Stage header */}
          <div className="bg-white border border-[#DDE5E1] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E6560] mb-2">
              <span className="font-semibold text-[#0B6B53]">
                {stage.unitLabel} · {stage.pagesRef}
              </span>
              <span className="tabular-nums">
                {isStageLocked
                  ? 'إجابات مُرسلة ومقفلة'
                  : `تمت الإجابة: ${answeredInDraft} / ${stage.questions.length}`}
              </span>
            </div>
            <h2 className="font-display text-2xl font-extrabold text-[#112420] mb-1.5">
              {stage.title}
            </h2>
            <p className="text-sm text-[#4E6560] leading-relaxed">{stage.description}</p>

            {/* Word bank for fill in the blank */}
            {stage.wordBank && (
              <div className="mt-4 pt-4 border-t border-[#DDE5E1]">
                <div className="text-xs font-semibold text-[#4E6560] mb-2">
                  بنك الكلمات لأسئلة إكمال الفراغات (ص 22):
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#0B6B53]">
                  {stage.wordBank.map((word) => (
                    <span
                      key={word}
                      className="px-2.5 py-1 bg-[#EBF4F1] rounded-md"
                    >
                      {word}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Stage submission result summary banner */}
          {submittedRecord && justCompletedStage === viewingIndex && (
            <div className="bg-[#EBF4F1] border border-[#0B6B53]/30 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B6B53]">
                  أحسنتِ! تم إرسال إجابات {stage.unitLabel} بنجاح
                </h3>
                <p className="text-sm text-[#4E6560] mt-0.5 tabular-nums">
                  النتيجة: {submittedRecord.correctCount} من {submittedRecord.totalCount} صحيحة ·{' '}
                  {submittedRecord.score} / {submittedRecord.maxScore} نقطة
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoNextStage}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] transition-colors cursor-pointer"
              >
                {viewingIndex + 1 < CURRICULUM_STAGES.length ? (
                  <>
                    الانتقال للمرحلة التالية
                    <ArrowLeft className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4" />
                    الحصول على شهادة الإنجاز
                  </>
                )}
              </button>
            </div>
          )}

          {/* Question Cards */}
          <div className="space-y-4">
            {stage.questions.map((q, qIdx) => {
              const selectedValue = submittedRecord
                ? submittedRecord.responses[q.id] ?? ''
                : drafts[q.id] ?? '';
              const isCorrect =
                Boolean(submittedRecord) && selectedValue === q.correctAnswer;

              return (
                <article
                  key={q.id}
                  className="bg-white border border-[#DDE5E1] rounded-xl p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-2 text-xs text-[#4E6560] tabular-nums">
                      <span className="font-mono font-bold text-[#0B6B53]">
                        {String(qIdx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.sourcePage}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.points} نقاط</span>
                    </div>

                    {submittedRecord && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${
                          isCorrect ? 'text-[#0B6B53]' : 'text-red-700'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            إجابة صحيحة
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            إجابة غير صحيحة
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
                    {q.canvaIcon && (
                      <div className="shrink-0">
                        <CanvaToolIcon icon={q.canvaIcon} className="w-14 h-14" />
                      </div>
                    )}
                    <h3 className="text-base font-bold text-[#112420] leading-relaxed">
                      {q.prompt}
                    </h3>
                  </div>

                  {q.codeSnippet && (
                    <pre className="code-ltr bg-[#0F1E1B] text-[#E6F4F0] text-sm leading-relaxed p-4 rounded-lg overflow-x-auto mb-4 text-left">
                      <code>{q.codeSnippet}</code>
                    </pre>
                  )}

                  {/* Options */}
                  <div
                    className={`grid gap-2.5 ${
                      q.kind === 'boolean' || q.options.length === 2
                        ? 'grid-cols-2'
                        : q.kind === 'matching'
                          ? 'grid-cols-1 sm:grid-cols-2'
                          : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    {q.options.map((opt) => {
                      const isSelected = selectedValue === opt.value;
                      const isOptionCorrect =
                        Boolean(submittedRecord) && opt.value === q.correctAnswer;
                      const isWrongSelected =
                        Boolean(submittedRecord) && isSelected && !isOptionCorrect;

                      let styleClass =
                        'bg-[#F6F8F7] border-[#DDE5E1] text-[#112420] hover:border-[#0B6B53]/50 hover:bg-[#EBF4F1]/40';
                      if (submittedRecord) {
                        if (isOptionCorrect) {
                          styleClass =
                            'bg-[#EBF4F1] border-[#0B6B53] text-[#0B6B53] font-bold';
                        } else if (isWrongSelected) {
                          styleClass =
                            'bg-red-50 border-red-400 text-red-800 font-semibold';
                        } else {
                          styleClass =
                            'bg-[#F6F8F7]/60 border-[#DDE5E1] text-[#4E6560] opacity-75';
                        }
                      } else if (isSelected) {
                        styleClass =
                          'bg-[#EBF4F1] border-[#0B6B53] text-[#0B6B53] font-bold ring-1 ring-[#0B6B53]';
                      }

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={isStageLocked}
                          onClick={() => handleSelectOption(q.id, opt.value)}
                          className={`min-h-[44px] px-4 py-2.5 text-sm text-right rounded-lg border transition-all flex items-center justify-between gap-2 ${styleClass} ${
                            isStageLocked ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span
                            className={`leading-snug ${
                              opt.isCode ? 'code-ltr text-left w-full' : ''
                            }`}
                          >
                            {opt.label}
                          </span>
                          {submittedRecord && isOptionCorrect && (
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0B6B53]" />
                          )}
                          {submittedRecord && isWrongSelected && (
                            <XCircle className="w-4 h-4 shrink-0 text-red-700" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation after submission */}
                  {submittedRecord && (
                    <div className="mt-4 pt-3 border-t border-[#DDE5E1] text-xs sm:text-sm text-[#4E6560] leading-relaxed">
                      <span className="font-bold text-[#112420]">التوضيح: </span>
                      {q.explanation}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Bottom Action Bar */}
          <div className="bg-white border border-[#DDE5E1] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            {!isStageLocked ? (
              <>
                <div className="text-sm text-[#4E6560]">
                  {error ? (
                    <span className="font-semibold text-red-700">{error}</span>
                  ) : (
                    <span>
                      بعد الإرسال تُحفظ إجاباتك فوراً لدى المعلمة ولا يمكن تعديل هذه المرحلة.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting
                    ? 'جارٍ الإرسال...'
                    : viewingIndex + 1 === CURRICULUM_STAGES.length
                      ? 'إرسال المرحلة الختامية وإصدار الشهادة'
                      : 'تأكيد وإرسال إجابات المرحلة'}
                </button>
              </>
            ) : (
              <>
                <div className="text-sm text-[#4E6560] inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#0B6B53]" />
                  <span>تم حفظ وإغلاق إجابات هذه المرحلة.</span>
                </div>
                <button
                  type="button"
                  onClick={handleGoNextStage}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] transition-colors cursor-pointer"
                >
                  {viewingIndex + 1 < CURRICULUM_STAGES.length ? (
                    <>
                      المرحلة التالية
                      <ArrowLeft className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Award className="w-4 h-4" />
                      عرض شهادة الإنجاز
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
