export interface CategoryVisualTheme {
  label: string;
  image: string;
  pillClass: string;
  accentDot: string;
}

const CATEGORY_THEMES: Record<string, CategoryVisualTheme> = {
  concert: {
    label: 'Concert',
    image: '/images/cat-concert.jpg',
    pillClass:
      'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    accentDot: 'bg-blue-600',
  },
  conference: {
    label: 'Conference',
    image: '/images/cat-conference.jpg',
    pillClass:
      'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    accentDot: 'bg-sky-600',
  },
  sports: {
    label: 'Sports',
    image: '/images/cat-sports.jpg',
    pillClass:
      'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    accentDot: 'bg-emerald-600',
  },
  theatre: {
    label: 'Theatre',
    image: '/images/cat-theatre.jpg',
    pillClass:
      'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    accentDot: 'bg-rose-600',
  },
  comedy: {
    label: 'Comedy',
    image: '/images/cat-comedy.jpg',
    pillClass:
      'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    accentDot: 'bg-amber-600',
  },
  workshop: {
    label: 'Workshop',
    image: '/images/cat-workshop.jpg',
    pillClass:
      'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
    accentDot: 'bg-teal-600',
  },
};

const DEFAULT_THEME: CategoryVisualTheme = {
  label: 'Live Event',
  image: '/images/hero-events.jpg',
  pillClass:
    'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
  accentDot: 'bg-blue-600',
};

export const HERO_BANNER_IMAGE = '/images/hero-events.jpg';

/**
 * Returns curated photography and subtle category metadata styling for an event category.
 */
export function getCategoryTheme(category: string): CategoryVisualTheme {
  const key = category.trim().toLowerCase();
  return CATEGORY_THEMES[key] ?? DEFAULT_THEME;
}

export const EVENT_CATEGORIES = [
  { value: '', label: 'All Events' },
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
  { value: 'comedy', label: 'Comedy' },
  { value: 'workshop', label: 'Workshop' },
] as const;
