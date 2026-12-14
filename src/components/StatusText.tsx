import { AlertTriangle, CheckCircle2, Clock, FileEdit } from 'lucide-react';
import { EntryStatus, Language } from '../engine/types';
import { pickText, STATUS_LABELS } from '../i18n/translations';

interface StatusTextProps {
  status: EntryStatus;
  lang: Language;
  className?: string;
}

/**
 * Clean unboxed semantic status text paired with an icon (never color-only, never candy pill).
 */
export function StatusText({ status, lang, className = '' }: StatusTextProps) {
  const label = pickText(STATUS_LABELS[status], lang);

  if (status === 'COUNTERSIGNED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[#15613B] dark:text-[#4ADE80] whitespace-nowrap ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'AWAITING_COUNTERSIGN') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[#A15C07] dark:text-[#FBBF24] whitespace-nowrap ${className}`}
      >
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'CONTESTED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] whitespace-nowrap ${className}`}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap ${className}`}
    >
      <FileEdit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
