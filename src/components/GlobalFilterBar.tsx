import { Calendar, Filter, RotateCcw } from 'lucide-react';
import {
  hasActiveGlobalFilter,
  MONTH_OPTIONS,
  WEEKDAY_ORDER,
  type GlobalFilters,
} from '../utils/dashboardFilters';
import { formatIdNumber } from '../utils/formatters';

interface GlobalFilterBarProps {
  filters: GlobalFilters;
  onChange: (next: GlobalFilters) => void;
  filteredCount: number;
  totalCount: number;
}

export function GlobalFilterBar({
  filters,
  onChange,
  filteredCount,
  totalCount,
}: GlobalFilterBarProps) {
  const isFiltered = hasActiveGlobalFilter(filters);

  return (
    <div className="sticky top-[64px] z-20 -mx-1 px-1 pb-4 pt-1 bg-[#F8FAFC]/95 dark:bg-[#12131c]/95 backdrop-blur-xs">
      <div className="celestial-card px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#001737] dark:text-white">
            <Filter className="w-3.5 h-3.5 text-[#392ccd]" />
            <span>Filter Interaktif:</span>
          </div>

          {/* Year Filter */}
          <div
            role="group"
            aria-label="Filter Tahun"
            className="inline-flex rounded-[3px] bg-[#f2f7f8] p-0.5 border border-[#e7eaed]"
          >
            {(
              [
                { id: 'all', label: 'Semua Tahun' },
                { id: '2024', label: '2024' },
                { id: '2025', label: '2025' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...filters, year: opt.id })}
                className={`px-3 py-1 rounded-[2px] text-xs font-semibold transition-colors cursor-pointer ${
                  filters.year === opt.id
                    ? 'bg-[#392ccd] text-white'
                    : 'text-[#76838f] hover:text-[#001737]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Month Filter */}
          <div className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#76838f]" />
            <select
              aria-label="Filter Bulan"
              value={filters.month === 'all' ? 'ALL' : String(filters.month)}
              onChange={(e) => {
                const val = e.target.value;
                onChange({
                  ...filters,
                  month: val === 'ALL' ? 'all' : Number(val),
                });
              }}
              className="px-2.5 py-1.5 rounded-[3px] border border-[#e7eaed] text-xs text-[#001737] bg-white cursor-pointer"
            >
              <option value="ALL">Semua Bulan (Jan–Des)</option>
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={String(m.value)}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Weekday Filter */}
          <select
            aria-label="Filter Hari"
            value={filters.weekday === 'all' ? 'ALL' : filters.weekday}
            onChange={(e) => {
              const val = e.target.value;
              onChange({
                ...filters,
                weekday: val === 'ALL' ? 'all' : val,
              });
            }}
            className="px-2.5 py-1.5 rounded-[3px] border border-[#e7eaed] text-xs text-[#001737] bg-white cursor-pointer"
          >
            <option value="ALL">Semua Hari (Sen–Min)</option>
            {WEEKDAY_ORDER.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>

          {isFiltered && (
            <button
              type="button"
              onClick={() => onChange({ year: 'all', month: 'all', weekday: 'all' })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] text-xs font-semibold text-[#001737] bg-[#e8eff9] hover:bg-[#dce6f5] dark:bg-[#2a2d42] dark:text-white dark:hover:bg-[#343852] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Filter
            </button>
          )}
        </div>

        <div className="text-xs text-[#76838f]">
          Menampilkan{' '}
          <strong className="text-[#001737] tabular-nums">
            {formatIdNumber(filteredCount, 0)}
          </strong>{' '}
          dari {formatIdNumber(totalCount, 0)} observasi harian utuh
        </div>
      </div>
    </div>
  );
}
