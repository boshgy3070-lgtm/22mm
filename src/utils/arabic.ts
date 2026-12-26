/**
 * Normalizes Arabic student/group names for accurate duplicate detection.
 * Handles Alef forms, Ta Marbuta, Ya/Alef Maqsura, diacritics, and spacing.
 */
export function normalizeArabicName(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getPerformanceTitle(accuracy: number): {
  title: string;
  description: string;
} {
  if (accuracy >= 95) {
    return {
      title: 'متميزة بدرجة التفوق',
      description: 'أداء استثنائي وإتقان كامل لجميع مهارات الوحدة الرقمية والبرمجية.',
    };
  }
  if (accuracy >= 85) {
    return {
      title: 'متفوقة ومبدعة',
      description: 'إتقان رائع للمفاهيم الرقمية وأساسيات البرمجة بلغة بايثون.',
    };
  }
  if (accuracy >= 70) {
    return {
      title: 'متميزة ومتقدمة',
      description: 'فهم جيد جداً لمعظم موضوعات المنهج مع فرصة لمزيد من الإتقان.',
    };
  }
  return {
    title: 'مجتهدة وطموحة',
    description: 'بداية مشجعة وإتمام موفق لجميع مراحل الرحلة التعليمية.',
  };
}

export function formatArabicDate(date: Date | null | undefined): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('ar-SA');
  }
}

export function formatArabicDateTime(date: Date | null | undefined): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString('ar-SA');
  }
}

function randomHex(bytes: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function generateSessionId(): string {
  return `sess_${Date.now().toString(36)}_${randomHex(10)}`;
}

export function generateOwnerToken(): string {
  return `stu_${randomHex(12)}`;
}
