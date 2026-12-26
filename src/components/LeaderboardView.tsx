import { useEffect, useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import {
  CLASS_SECTIONS,
  type ClassSection,
  type LeaderboardEntry,
  type SchoolSettings,
} from '../types/game';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { subscribeLeaderboard } from '../firebase/gameService';

interface LeaderboardViewProps {
  settings: SchoolSettings;
}

export function LeaderboardView({ settings }: LeaderboardViewProps) {
  const [classFilter, setClassFilter] = useState<ClassSection | 'all'>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsub = subscribeLeaderboard(
      classFilter,
      (data) => {
        setEntries(data);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [classFilter]);

  const topThree = entries.slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#0B6B53] mb-1">
            {settings.schoolName} · ترتيب الإنجاز والدقة
          </p>
          <h1 className="font-display text-3xl font-extrabold text-[#112420]">
            لوحة الصدارة
          </h1>
        </div>

        {/* Interactive filter tabs */}
        <div
          className="inline-flex items-center p-1 bg-white border border-[#DDE5E1] rounded-lg"
          role="group"
          aria-label="تصفية حسب الفصل"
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
            جميع الفصول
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

      {loading ? (
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-10 text-center text-sm text-[#4E6560]">
          جارٍ تحميل لوحة الصدارة...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800">
          تعذر تحميل البيانات: {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white border border-[#DDE5E1] rounded-xl p-10 text-center text-sm text-[#4E6560]">
          لا توجد مشاركات مسجّلة في {classFilter === 'all' ? 'أي فصل' : `فصل ${classFilter}`} حتى الآن.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top 3 Podium */}
          {topThree.length > 0 && (
            <div className="grid md:grid-cols-3 gap-4">
              {topThree.map((item, idx) => {
                const isFirst = idx === 0;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-6 border ${
                      isFirst
                        ? 'bg-[#0B6B53] text-white border-[#0B6B53]'
                        : 'bg-white text-[#112420] border-[#DDE5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`text-xs font-bold ${
                          isFirst ? 'text-[#F6D58E]' : 'text-[#B7831D]'
                        }`}
                      >
                        المركز {idx + 1}
                      </span>
                      <Award
                        className={`w-5 h-5 ${
                          isFirst ? 'text-[#F6D58E]' : 'text-[#B7831D]'
                        }`}
                      />
                    </div>
                    <h2 className="font-display text-xl font-extrabold truncate mb-1">
                      {item.displayName}
                    </h2>
                    <p
                      className={`text-xs mb-4 ${
                        isFirst ? 'text-white/80' : 'text-[#4E6560]'
                      }`}
                    >
                      {item.mode === 'group' ? 'مجموعة' : 'طالبة'} · {item.className}
                    </p>
                    <div
                      className={`pt-4 border-t flex items-center justify-between text-sm tabular-nums ${
                        isFirst ? 'border-white/15' : 'border-[#DDE5E1]'
                      }`}
                    >
                      <span className="font-bold">
                        {item.score} / {item.maxScore}
                      </span>
                      <span className={isFirst ? 'text-white/90' : 'text-[#4E6560]'}>
                        {item.accuracy}% · {item.completedStagesCount}/{CURRICULUM_STAGES.length}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Ranking Table */}
          <div className="bg-white border border-[#DDE5E1] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#F6F8F7] border-b border-[#DDE5E1] text-xs font-semibold text-[#4E6560]">
                  <tr>
                    <th className="py-3.5 px-4">الترتيب</th>
                    <th className="py-3.5 px-4">الاسم</th>
                    <th className="py-3.5 px-4">الفصل</th>
                    <th className="py-3.5 px-4">المراحل</th>
                    <th className="py-3.5 px-4">الإجابات الصحيحة</th>
                    <th className="py-3.5 px-4">النقاط</th>
                    <th className="py-3.5 px-4">الدقة</th>
                    <th className="py-3.5 px-4">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE5E1] tabular-nums">
                  {entries.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[#F6F8F7]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0B6B53]">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#112420]">{item.displayName}</div>
                        <div className="text-xs text-[#4E6560]">
                          {item.mode === 'group' ? 'مجموعة' : 'طالبة'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#4E6560] whitespace-nowrap">
                        {item.className}
                      </td>
                      <td className="py-3.5 px-4 text-[#112420] whitespace-nowrap">
                        {item.completedStagesCount} / {CURRICULUM_STAGES.length}
                      </td>
                      <td className="py-3.5 px-4 text-[#112420] whitespace-nowrap">
                        {item.correctCount} / {item.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#0B6B53] whitespace-nowrap">
                        {item.score}
                      </td>
                      <td className="py-3.5 px-4 text-[#112420] whitespace-nowrap">
                        {item.accuracy}%
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6B53]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            مكتملة
                          </span>
                        ) : (
                          <span className="text-xs text-[#B7831D] font-semibold">
                            قيد التقدم
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
