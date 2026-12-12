import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../theme/eventTheme';

export interface AuthCardProps {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

/**
 * Clean split-screen card layout for authentication screens.
 */
export function AuthCard({ title, subtitle, footer, children }: AuthCardProps) {
  return (
    <section className="animate-page-enter mx-auto flex min-h-[calc(100vh-4rem)] max-w-4xl items-center px-4 py-10 sm:px-6">
      <div className="grid w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-12 dark:border-white/10 dark:bg-[#14171F]">
        {/* Editorial Photo Panel */}
        <div className="relative hidden min-h-[420px] flex-col justify-end overflow-hidden bg-slate-900 p-8 text-white md:col-span-5 md:flex">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Live concert stage"
            className="absolute inset-0 h-full w-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/20" />
          <div className="relative z-10 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              EventHub
            </p>
            <h2 className="text-xl font-bold leading-snug text-white">
              Discover live events and reserve seats in seconds.
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              Real-time seat inventory, instant ticket confirmation, and
              hassle-free booking management.
            </p>
          </div>
        </div>

        {/* Form Panel */}
        <div className="p-6 sm:p-8 md:col-span-7 md:p-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {subtitle}
            </p>
          </div>
          {children}
          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            {footer}
          </p>
        </div>
      </div>
    </section>
  );
}

export interface AuthFieldProps {
  id: string;
  label: string;
  type: 'text' | 'email' | 'password';
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon: LucideIcon;
  required?: boolean;
}

/**
 * Shared labeled icon input field for auth forms.
 */
export function AuthField({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  icon: Icon,
  required = true,
}: AuthFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-white/10 dark:bg-[#0B0D11] dark:text-white"
        />
      </div>
    </div>
  );
}
