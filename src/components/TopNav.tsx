import { GraduationCap, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';

export type AppView = 'home' | 'game' | 'leaderboard' | 'teacher' | 'certificate';

interface TopNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  onSignOut: () => void;
  hasActiveSession: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'game', label: 'المراحل' },
  { id: 'leaderboard', label: 'لوحة الصدارة' },
  { id: 'teacher', label: 'بوابة المعلمة' },
];

export function TopNav({
  currentView,
  onNavigate,
  user,
  onSignOut,
  hasActiveSession,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#DDE5E1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg font-extrabold tracking-tight text-[#0B6B53] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B53] rounded"
        >
          رحلة المهارات الرقمية
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#4E6560]">
          {NAV_ITEMS.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'game' && currentView === 'certificate');
            const disabled = item.id === 'game' && !hasActiveSession;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(disabled ? 'home' : item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B53] rounded ${
                  active
                    ? 'text-[#0B6B53]'
                    : 'text-[#4E6560] hover:text-[#112420]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#0B6B53]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (teacher sign-out or teacher entry) */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg hover:bg-[#EBF4F1] hover:border-[#0B6B53]/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              خروج المعلمة
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('teacher')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B6B53] rounded-lg hover:bg-[#074C3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              دخول المعلمة
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 text-[#112420] hover:bg-[#F6F8F7] rounded-lg cursor-pointer"
          aria-label="القائمة"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#DDE5E1] px-4 py-3 space-y-2">
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.id;
            const disabled = item.id === 'game' && !hasActiveSession;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(disabled ? 'home' : item.id)}
                className={`block w-full text-right px-3 py-2.5 text-sm font-semibold rounded-lg cursor-pointer ${
                  active
                    ? 'bg-[#EBF4F1] text-[#0B6B53]'
                    : 'text-[#4E6560] hover:bg-[#F6F8F7]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {user && (
            <div className="pt-2 border-t border-[#DDE5E1]">
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#112420] bg-[#F6F8F7] border border-[#DDE5E1] rounded-lg cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                خروج المعلمة
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
