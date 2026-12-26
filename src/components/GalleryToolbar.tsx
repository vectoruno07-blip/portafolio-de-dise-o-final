import React from 'react';
import {
  ArrowUpDown,
  LayoutGrid,
  FolderKanban,
  CalendarClock,
  ChevronDown
} from 'lucide-react';
import { Language } from '../types';

export type GallerySortOption = 'curated' | 'area' | 'year-desc' | 'year-asc' | 'featured';
export type GalleryViewMode = 'grid' | 'by-area' | 'by-year';

export const GALLERY_SORT_STORAGE_KEY = 'vhg_gallery_sort_v1';
export const GALLERY_VIEW_STORAGE_KEY = 'vhg_gallery_view_v1';

/** Extract the latest 4-digit year from a string like "2023" or "2021-2023". */
export const parseProjectYear = (yearStr?: string): number => {
  if (!yearStr) return 0;
  const matches = yearStr.match(/\d{4}/g);
  if (!matches || matches.length === 0) return 0;
  return Math.max(...matches.map(Number));
};

/** Parse numeric project order strings like "01.2" -> [1, 2]. */
export const compareProjectNumber = (aNum?: string, bNum?: string): number => {
  const parse = (val?: string) =>
    (val || '')
      .split('.')
      .map((part) => parseInt(part.replace(/[^0-9]/g, ''), 10))
      .filter((n) => !Number.isNaN(n));
  const aParts = parse(aNum);
  const bParts = parse(bNum);
  const len = Math.max(aParts.length, bParts.length);
  for (let i = 0; i < len; i++) {
    const diff = (aParts[i] ?? 0) - (bParts[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

interface GalleryToolbarProps {
  sortBy: GallerySortOption;
  onSortChange: (sort: GallerySortOption) => void;
  viewMode: GalleryViewMode;
  onViewModeChange: (mode: GalleryViewMode) => void;
  isDark: boolean;
  language: Language;
  resultCount: number;
  showGroupingModes: boolean;
}

export const GalleryToolbar: React.FC<GalleryToolbarProps> = ({
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  isDark,
  language,
  resultCount,
  showGroupingModes,
}) => {
  const isEs = language === 'es';

  const sortOptions: { value: GallerySortOption; label: string }[] = [
    { value: 'curated', label: isEs ? 'Orden del portafolio' : 'Portfolio order' },
    { value: 'area', label: isEs ? 'Área (01 → 08)' : 'Area (01 → 08)' },
    { value: 'year-desc', label: isEs ? 'Fecha (Más reciente)' : 'Date (Newest first)' },
    { value: 'year-asc', label: isEs ? 'Fecha (Más antiguo)' : 'Date (Oldest first)' },
    { value: 'featured', label: isEs ? 'Destacados primero' : 'Featured first' },
  ];

  const viewModes: { id: GalleryViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'grid', label: isEs ? 'Cuadrícula' : 'Grid', icon: LayoutGrid },
    { id: 'by-area', label: isEs ? 'Por área' : 'By area', icon: FolderKanban },
    { id: 'by-year', label: isEs ? 'Por año' : 'Timeline', icon: CalendarClock },
  ];

  const handleViewChange = (mode: GalleryViewMode) => {
    onViewModeChange(mode);
    // Keep sort option coherent when switching into a grouped view
    if (mode === 'by-area' && sortBy !== 'area' && sortBy !== 'year-desc' && sortBy !== 'year-asc') {
      onSortChange('area');
    } else if (mode === 'by-year' && sortBy !== 'year-desc' && sortBy !== 'year-asc') {
      onSortChange('year-desc');
    }
  };

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl border transition-colors ${
      isDark
        ? 'bg-[#0e1018]/80 border-white/10'
        : 'bg-white/90 border-slate-200 shadow-2xs'
    }`}>
      {/* Left: View Mode Switch (Cuadrícula / Por área / Por año) */}
      <div className="flex items-center gap-2 flex-wrap min-w-0">
        {showGroupingModes && (
          <div
            role="tablist"
            aria-label={isEs ? 'Modo de visualización' : 'View mode'}
            className={`inline-flex items-center p-0.5 rounded-xl border ${
              isDark ? 'bg-black/30 border-white/10' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {viewModes.map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  id={`gallery-view-${id}-btn`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleViewChange(id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-pink-600 text-white shadow-sm'
                        : 'bg-white text-pink-600 shadow-xs border border-slate-200/80'
                      : isDark
                        ? 'text-neutral-400 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        <span className={`text-[11px] font-medium hidden md:inline ${
          isDark ? 'text-neutral-400' : 'text-slate-500'
        }`}>
          {resultCount} {isEs ? (resultCount === 1 ? 'proyecto' : 'proyectos') : (resultCount === 1 ? 'project' : 'projects')}
        </span>
      </div>

      {/* Right: Sort Selector */}
      <div className="flex items-center gap-2 shrink-0">
        <label
          htmlFor="gallery-sort-select"
          className={`flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap ${
            isDark ? 'text-neutral-400' : 'text-slate-600'
          }`}
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-pink-500 shrink-0" />
          <span>{isEs ? 'Ordenar:' : 'Sort:'}</span>
        </label>

        <div className="relative flex-1 sm:flex-none">
          <select
            id="gallery-sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as GallerySortOption)}
            className={`w-full sm:w-auto appearance-none pl-3 pr-8 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-colors ${
              isDark
                ? 'bg-[#141724] border-white/15 text-white hover:border-pink-500/40'
                : 'bg-slate-50 border-slate-300 text-slate-900 hover:border-pink-400'
            }`}
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className={`w-3.5 h-3.5 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${
            isDark ? 'text-neutral-400' : 'text-slate-500'
          }`} />
        </div>
      </div>
    </div>
  );
};
