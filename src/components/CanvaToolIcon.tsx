import { CanvaIconKey } from '../types/game';

interface CanvaToolIconProps {
  icon: CanvaIconKey;
  className?: string;
}

export function CanvaToolIcon({ icon, className = 'w-12 h-12' }: CanvaToolIconProps) {
  switch (icon) {
    case 'background':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة الخلفية">
          <defs>
            <radialGradient id="canva-bg-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#1E293B" />
            </radialGradient>
          </defs>
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#0F172A" />
          <circle cx="24" cy="24" r="14" fill="url(#canva-bg-grad)" stroke="#E2E8F0" strokeWidth="1.5" />
        </svg>
      );
    case 'photos':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة الصور">
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#0F172A" />
          <rect x="11" y="13" width="26" height="22" rx="3" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="19" cy="20" r="2.6" fill="#FFFFFF" />
          <path d="M12 31 L20 23 L26 29 L31 24 L36 31" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'transparency':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة الشفافية">
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3].map((col) => {
              const filled = (row + col) % 2 === 0;
              const opacity = 1 - col * 0.22;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={10 + col * 7}
                  y={10 + row * 7}
                  width="7"
                  height="7"
                  fill={filled ? '#1E293B' : '#FFFFFF'}
                  fillOpacity={filled ? opacity : 0.85}
                />
              );
            })
          )}
        </svg>
      );
    case 'text':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة النص">
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#0F172A" />
          <path d="M14 15 H34 M24 15 V34 M20 34 H28" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'elements':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة العناصر والأشكال">
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#0F172A" />
          <path d="M17.5 14 C15.5 12 12 13.5 12 16 C12 18.8 17.5 22 17.5 22 C17.5 22 23 18.8 23 16 C23 13.5 19.5 12 17.5 14 Z" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="31,13 36,22 26,22" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
          <rect x="13" y="26" width="9" height="9" rx="1.2" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="31" cy="30.5" r="4.5" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    case 'download':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة التنزيل">
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M24 12 V29 M17 22 L24 29 L31 22 M14 34 H34" fill="none" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'print':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-label="أيقونة الطباعة">
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M16 18 V12 H32 V18" fill="none" stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="11" y="18" width="26" height="12" rx="3" fill="none" stroke="#0F172A" strokeWidth="2.3" />
          <rect x="16" y="26" width="16" height="10" rx="1" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.3" />
          <circle cx="31" cy="23" r="1.5" fill="#0F172A" />
        </svg>
      );
  }
}
