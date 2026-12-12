import { FormEvent, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { EventSearchFilters } from '../../domain/types/event';

export interface SearchFilterBarProps {
  onSearch: (filters: EventSearchFilters) => void;
  onReset?: () => void;
}

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

const LABEL_CLASS =
  'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400';

interface FilterInputProps {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date';
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

function FilterInput({
  id,
  label,
  type,
  value,
  placeholder,
  onChange,
}: FilterInputProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        min={type === 'number' ? '0' : undefined}
        step={type === 'number' ? '0.01' : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  );
}

/**
 * Responsive multi-criteria filter bar for searching events.
 */
export function SearchFilterBar({ onSearch, onReset }: SearchFilterBarProps) {
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);

  const updateField = (field: keyof EventSearchFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    onReset?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FilterInput
          id="filter-name"
          label="Event Name"
          type="text"
          value={filters.name || ''}
          placeholder="Search by title..."
          onChange={(v) => updateField('name', v)}
        />
        <FilterInput
          id="filter-venue"
          label="Venue"
          type="text"
          value={filters.venue || ''}
          placeholder="Search by venue..."
          onChange={(v) => updateField('venue', v)}
        />

        <div>
          <label htmlFor="filter-category" className={LABEL_CLASS}>
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category || ''}
            onChange={(e) => updateField('category', e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="comedy">Comedy</option>
            <option value="workshop">Workshop</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <FilterInput
            id="filter-min-price"
            label="Min Price ($)"
            type="number"
            value={filters.minPrice || ''}
            placeholder="0"
            onChange={(v) => updateField('minPrice', v)}
          />
          <FilterInput
            id="filter-max-price"
            label="Max Price ($)"
            type="number"
            value={filters.maxPrice || ''}
            placeholder="500"
            onChange={(v) => updateField('maxPrice', v)}
          />
        </div>

        <FilterInput
          id="filter-start-date"
          label="Start Date"
          type="date"
          value={filters.startDate || ''}
          onChange={(v) => updateField('startDate', v)}
        />
        <FilterInput
          id="filter-end-date"
          label="End Date"
          type="date"
          value={filters.endDate || ''}
          onChange={(v) => updateField('endDate', v)}
        />

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Search className="h-4 w-4" />
            Search Events
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            Clear
          </button>
        </div>
      </div>
    </form>
  );
}
