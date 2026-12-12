import { ReactNode } from 'react';
import { X } from 'lucide-react';

export interface ModalShellProps {
  titleId: string;
  title: ReactNode;
  subtitle?: string;
  maxWidthClass?: string;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Shared accessible modal dialog shell with clean light/dark theme styling.
 */
export function ModalShell({
  titleId,
  title,
  subtitle,
  maxWidthClass = 'max-w-md',
  closeLabel = 'Close dialog',
  onClose,
  children,
}: ModalShellProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        className={`w-full ${maxWidthClass} rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-[#14171F]`}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id={titleId}
              className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
