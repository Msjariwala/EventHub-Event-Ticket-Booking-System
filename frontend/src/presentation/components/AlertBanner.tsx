export interface AlertBannerProps {
  message: string;
  variant?: 'error' | 'success';
}

const VARIANT_STYLES: Record<'error' | 'success', string> = {
  error:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
};

/**
 * Accessible status/error alert banner styled for light and dark themes.
 */
export function AlertBanner({ message, variant = 'error' }: AlertBannerProps) {
  return (
    <div
      role="alert"
      className={`rounded-lg border px-3.5 py-2.5 text-sm ${VARIANT_STYLES[variant]}`}
    >
      {message}
    </div>
  );
}
