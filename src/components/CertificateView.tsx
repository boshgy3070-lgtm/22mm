import { ArrowRight, Printer } from 'lucide-react';
import { GameSession, SchoolSettings } from '../types/game';
import { formatArabicDate, getPerformanceTitle } from '../utils/arabic';

interface CertificateViewProps {
  session: GameSession;
  settings: SchoolSettings;
  onBack: () => void;
  backLabel?: string;
}

export function CertificateView({
  session,
  settings,
  onBack,
  backLabel = 'العودة',
}: CertificateViewProps) {
  const perf = getPerformanceTitle(session.accuracy);
  const participantLabel = session.mode === 'group' ? 'المجموعة' : 'الطالبة';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#112420] bg-white border border-[#DDE5E1] rounded-lg hover:bg-[#EBF4F1] transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          {backLabel}
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[#4E6560]">
            جاهزة للطباعة بمقاس A4 أفقي
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            طباعة الشهادة
          </button>
        </div>
      </div>

      {/* Printable Certificate Area */}
      <div
        id="certificate-print-area"
        className="bg-white rounded-xl border border-[#DDE5E1] p-4 sm:p-8 flex items-center justify-center"
      >
        <div
          className="relative w-full max-w-[1000px] aspect-[1.414/1] bg-[#FFFEFB] text-[#112420] p-8 sm:p-12 flex flex-col items-center justify-between text-center overflow-hidden"
          style={{
            boxShadow: 'inset 0 0 0 3px #0B6B53, inset 0 0 0 9px #FFFEFB, inset 0 0 0 11px #B7831D',
          }}
        >
          {/* Corner geometric ornaments */}
          <svg
            viewBox="0 0 80 80"
            className="absolute top-4 right-4 w-12 h-12 sm:w-16 sm:h-16 text-[#B7831D]/70 pointer-events-none"
          >
            <path d="M8 8 H72 M8 8 V72 M18 18 H56 M18 18 V56" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="18" cy="18" r="3" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="absolute top-4 left-4 w-12 h-12 sm:w-16 sm:h-16 text-[#B7831D]/70 -scale-x-100 pointer-events-none"
          >
            <path d="M8 8 H72 M8 8 V72 M18 18 H56 M18 18 V56" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="18" cy="18" r="3" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="absolute bottom-4 right-4 w-12 h-12 sm:w-16 sm:h-16 text-[#B7831D]/70 -scale-y-100 pointer-events-none"
          >
            <path d="M8 8 H72 M8 8 V72 M18 18 H56 M18 18 V56" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="18" cy="18" r="3" fill="currentColor" />
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="absolute bottom-4 left-4 w-12 h-12 sm:w-16 sm:h-16 text-[#B7831D]/70 -scale-100 pointer-events-none"
          >
            <path d="M8 8 H72 M8 8 V72 M18 18 H56 M18 18 V56" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="18" cy="18" r="3" fill="currentColor" />
          </svg>

          {/* Header */}
          <div className="space-y-1 z-10">
            <p className="text-xs sm:text-sm font-semibold text-[#4E6560]">
              المملكة العربية السعودية · وزارة التعليم · {settings.schoolName}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <span className="w-10 h-px bg-[#B7831D]" />
              <svg viewBox="0 0 36 36" className="w-8 h-8 text-[#0B6B53]">
                <polygon
                  points="18,2 22,12 33,12 24,19 27,30 18,23 9,30 12,19 3,12 14,12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="18" cy="17.5" r="3.5" fill="#B7831D" />
              </svg>
              <span className="w-10 h-px bg-[#B7831D]" />
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#0B6B53] pt-1">
              شهادة شكر وإنجاز
            </h1>
          </div>

          {/* Body */}
          <div className="space-y-4 max-w-2xl z-10">
            <p className="text-sm sm:text-base text-[#4E6560]">
              يسرّ إدارة <span className="font-semibold text-[#112420]">{settings.schoolName}</span> ومعلمة مادة المهارات الرقمية منح هذه الشهادة لـ
            </p>

            <div className="py-2">
              <p className="text-xs font-semibold text-[#B7831D] mb-1">
                {participantLabel} · الصف {session.className}
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#112420] border-b-2 border-[#B7831D]/50 inline-block px-8 pb-2">
                {session.displayName}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#4E6560] leading-relaxed">
              وذلك لإتمام جميع المراحل الست في رحلة{' '}
              <span className="font-semibold text-[#112420]">المهارات الرقمية (الصف الثاني متوسط)</span>{' '}
              بمستوى <span className="font-bold text-[#0B6B53]">{perf.title}</span>.
            </p>

            {/* Clean unboxed metrics row */}
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 pt-2 text-sm tabular-nums">
              <div>
                <div className="text-xs text-[#4E6560]">الدرجة الكلية</div>
                <div className="font-display text-lg sm:text-xl font-bold text-[#112420]">
                  {session.score} / {session.maxScore}
                </div>
              </div>
              <span className="w-px h-8 bg-[#DDE5E1]" aria-hidden="true" />
              <div>
                <div className="text-xs text-[#4E6560]">نسبة الدقة</div>
                <div className="font-display text-lg sm:text-xl font-bold text-[#0B6B53]">
                  {session.accuracy}%
                </div>
              </div>
              <span className="w-px h-8 bg-[#DDE5E1]" aria-hidden="true" />
              <div>
                <div className="text-xs text-[#4E6560]">الإجابات الصحيحة</div>
                <div className="font-display text-lg sm:text-xl font-bold text-[#112420]">
                  {session.correctCount} / {session.totalQuestions}
                </div>
              </div>
            </div>
          </div>

          {/* Footer signatures */}
          <div className="w-full flex items-end justify-between gap-6 pt-4 px-4 sm:px-8 border-t border-[#DDE5E1]/80 z-10 text-sm">
            <div className="text-right">
              <div className="text-xs text-[#4E6560]">تاريخ الإتمام</div>
              <div className="font-semibold text-[#112420] mt-1">
                {formatArabicDate(session.completedAt ?? session.updatedAt)}
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-center">
              <svg viewBox="0 0 64 64" className="w-12 h-12 text-[#B7831D]">
                <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle cx="32" cy="32" r="22" fill="#FBF5E8" stroke="currentColor" strokeWidth="1.5" />
                <path d="M22 32 L29 39 L42 25" fill="none" stroke="#0B6B53" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-[11px] font-semibold text-[#0B6B53] mt-0.5">إتمام معتمد</span>
            </div>

            <div className="text-left">
              <div className="text-xs text-[#4E6560]">{settings.subjectTitle}</div>
              <div className="font-display text-base sm:text-lg font-bold text-[#0B6B53] mt-1">
                {settings.teacherName}
              </div>
              <div className="text-[11px] text-[#4E6560]">{settings.schoolName}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
