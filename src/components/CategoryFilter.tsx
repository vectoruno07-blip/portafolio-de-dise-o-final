import React, { useRef, useState, useEffect, useCallback } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { AdvancedFilterPanel } from './AdvancedFilterPanel';
import { getCategoryIconComponent } from './CategoryManagerModal';
import { 
  Grid,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Rows3
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';

export const CategoryFilter: React.FC = () => {
  const { 
    data, 
    selectedCategory, 
    setSelectedCategory, 
    isAdvancedFilterOpen,
    toggleAdvancedFilter,
    activeAdvancedFiltersCount,
    selectedYear,
    selectedTool,
    themeMode,
    language,
    t 
  } = usePortfolio();
  
  const isDark = themeMode === 'dark';
  const scrollRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const getCategoryCount = (categoryId: string) => {
    return data.projects.filter(p => {
      const matchCat = categoryId === 'todos' || p.category === categoryId;
      const matchYear = selectedYear === 'todos' || p.year === selectedYear;
      const matchTool = selectedTool === 'todos' || p.tools?.some(tool => tool.toLowerCase() === selectedTool.toLowerCase() || tool.toLowerCase().includes(selectedTool.toLowerCase()));
      return matchCat && matchYear && matchTool;
    }).length;
  };

  const updateScrollIndicators = useCallback(() => {
    const el = scrollRef.current;
    if (!el || isExpanded) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
  }, [isExpanded]);

  useEffect(() => {
    updateScrollIndicators();
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener('scroll', updateScrollIndicators, { passive: true });
    window.addEventListener('resize', updateScrollIndicators);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollIndicators);
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', updateScrollIndicators);
      window.removeEventListener('resize', updateScrollIndicators);
      observer?.disconnect();
    };
  }, [updateScrollIndicators, data.categories.length, isExpanded]);

  useEffect(() => {
    if (isExpanded) return;
    const activeChip = chipRefs.current.get(selectedCategory);
    if (activeChip && scrollRef.current) {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [selectedCategory, isExpanded]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(200, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction === 'left' ? -distance : distance, behavior: 'smooth' });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isExpanded) return;
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
    }
  };

  const setChipRef = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      chipRefs.current.set(id, el);
    } else {
      chipRefs.current.delete(id);
    }
  };

  const totalTagsCount = data.categories.length + 1;
  const hasOverflow = canScrollLeft || canScrollRight;

  const labels = {
    categories: language === 'es' ? 'Categorías' : 'Categories',
    showAll: language === 'es' ? 'Ver todas' : 'Show all',
    collapse: language === 'es' ? 'En fila' : 'Single row',
    shortFilters: language === 'es' ? 'Filtros' : 'Filters',
    prev: language === 'es' ? 'Desplazar categorías a la izquierda' : 'Scroll categories left',
    next: language === 'es' ? 'Desplazar categorías a la derecha' : 'Scroll categories right',
  };

  const renderCategoryChips = () => (
    <>
      {/* "Todos" Chip */}
      <button
        ref={setChipRef('todos')}
        id="filter-category-todos"
        type="button"
        onClick={() => setSelectedCategory('todos')}
        className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0 cursor-pointer border ${
          selectedCategory === 'todos'
            ? 'bg-gradient-to-r from-pink-600 to-pink-500 text-white border-pink-400/50 shadow-md shadow-pink-600/25'
            : isDark
              ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border-white/10'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200'
        }`}
      >
        <Grid className="w-3.5 h-3.5 shrink-0" />
        <span>{t.categories.all}</span>
        <span className={`text-[10px] px-1.5 py-0.5 leading-none rounded-full font-bold ${
          selectedCategory === 'todos' 
            ? 'bg-pink-900/60 text-white' 
            : isDark 
              ? 'bg-white/10 text-neutral-400' 
              : 'bg-slate-200 text-slate-600'
        }`}>
          {getCategoryCount('todos')}
        </span>
      </button>

      {/* Dynamic Categories */}
      {data.categories.map((cat) => {
        const IconComp = getCategoryIconComponent(cat.iconName);
        const isSelected = selectedCategory === cat.id;
        const count = getCategoryCount(cat.id);
        const categoryTrans = (t.categories.items as Record<string, { shortName: string; name: string }>)[cat.id];
        const displayName = categoryTrans ? categoryTrans.shortName : cat.shortName;

        return (
          <button
            ref={setChipRef(cat.id)}
            key={cat.id}
            id={`filter-category-${cat.id}`}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors shrink-0 cursor-pointer border ${
              isSelected
                ? 'bg-gradient-to-r from-pink-600 to-pink-500 text-white font-semibold border-pink-400/50 shadow-md shadow-pink-600/25'
                : isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border-white/10 font-medium'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200 font-medium'
            }`}
          >
            <IconComp className="w-3.5 h-3.5 shrink-0" />
            <span>{cat.number}. {displayName}</span>
            <span className={`text-[10px] px-1.5 py-0.5 leading-none rounded-full font-bold ${
              isSelected 
                ? 'bg-pink-900/60 text-white' 
                : isDark 
                  ? 'bg-white/10 text-neutral-400' 
                  : 'bg-slate-200 text-slate-600'
            }`}>
              {count}
            </span>
          </button>
        );
      })}
    </>
  );

  const actionControls = (
    <div className="flex items-center gap-1.5 shrink-0">
      {/* Expand / Collapse All Categories Alternative */}
      <button
        id="toggle-expand-categories-btn"
        type="button"
        onClick={() => setIsExpanded(prev => !prev)}
        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0 cursor-pointer border ${
          isExpanded
            ? isDark
              ? 'bg-pink-500/15 text-pink-300 border-pink-500/40'
              : 'bg-pink-50 text-pink-700 border-pink-300'
            : isDark
              ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border-white/10'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200'
        }`}
        title={isExpanded ? labels.collapse : labels.showAll}
        aria-expanded={isExpanded}
      >
        {isExpanded ? (
          <Rows3 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{isExpanded ? labels.collapse : labels.showAll}</span>
        {!isExpanded && hasOverflow && (
          <span className={`text-[10px] px-1.5 py-0.5 leading-none rounded-full font-bold ${
            isDark ? 'bg-white/10 text-neutral-300' : 'bg-slate-200 text-slate-600'
          }`}>
            {totalTagsCount}
          </span>
        )}
      </button>

      {/* Advanced Filters Toggle Button */}
      <button
        id="toggle-advanced-filters-btn"
        type="button"
        onClick={toggleAdvancedFilter}
        className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors shrink-0 cursor-pointer border ${
          isAdvancedFilterOpen || activeAdvancedFiltersCount > 0
            ? 'bg-gradient-to-r from-pink-600/20 to-purple-600/20 text-pink-400 border-pink-500/50 shadow-sm shadow-pink-500/10'
            : isDark
              ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border-white/10'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200'
        }`}
        title={t.advancedFilters.buttonText}
        aria-expanded={isAdvancedFilterOpen}
      >
        <SlidersHorizontal className={`w-3.5 h-3.5 shrink-0 ${activeAdvancedFiltersCount > 0 ? 'text-pink-500 animate-pulse' : ''}`} />
        <span className="hidden md:inline">{t.advancedFilters.buttonText}</span>
        <span className="md:hidden">{labels.shortFilters}</span>

        {activeAdvancedFiltersCount > 0 && (
          <span className="px-1.5 py-0.5 leading-none rounded-full text-[10px] font-bold bg-pink-500 text-white">
            {activeAdvancedFiltersCount}
          </span>
        )}

        {isAdvancedFilterOpen ? (
          <ChevronUp className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
        )}
      </button>
    </div>
  );

  return (
    <div className={`w-full max-w-full backdrop-blur-xl border-b py-2.5 sm:py-3 px-3 sm:px-6 sticky top-[68px] sm:top-[78px] z-30 shadow-sm transition-colors duration-200 ${
      isDark 
        ? 'bg-[#08090f]/95 border-white/10 shadow-black/20' 
        : 'bg-white/95 border-slate-200 shadow-slate-200/50'
    }`}>
      <div className="max-w-7xl mx-auto w-full space-y-2 sm:space-y-0">
        {/* Mobile top action row (prevents tags & filter buttons from overlapping on narrow screens) */}
        <div className="flex sm:hidden items-center justify-between gap-2">
          <span className={`text-[11px] font-bold uppercase tracking-wider truncate ${
            isDark ? 'text-neutral-400' : 'text-slate-500'
          }`}>
            {labels.categories} ({totalTagsCount})
          </span>
          {actionControls}
        </div>

        {/* Main Row: Categories Area + Desktop Action Controls */}
        <div className={`flex ${isExpanded ? 'flex-col lg:flex-row lg:items-start' : 'items-center'} gap-2 sm:gap-3 min-w-0 w-full`}>
          {/* Category Chips Container */}
          <div className="relative flex-1 min-w-0 w-full">
            {isExpanded ? (
              <div
                id="category-chips-expanded-grid"
                className="flex flex-wrap items-center gap-2 py-0.5"
              >
                {renderCategoryChips()}
              </div>
            ) : (
              <div className="relative flex items-center min-w-0 w-full">
                {/* Left scroll arrow + fade */}
                {canScrollLeft && (
                  <div className={`absolute left-0 top-0 bottom-0 z-10 flex items-center pr-4 bg-gradient-to-r ${
                    isDark ? 'from-[#08090f] via-[#08090f]/90 to-transparent' : 'from-white via-white/90 to-transparent'
                  }`}>
                    <button
                      type="button"
                      onClick={() => scrollByAmount('left')}
                      aria-label={labels.prev}
                      className={`w-7 h-7 rounded-full border flex items-center justify-center shadow-md cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-[#141622] hover:bg-[#1e2133] text-white border-white/15'
                          : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Horizontally Scrollable Chips Rail */}
                <div
                  ref={scrollRef}
                  onWheel={handleWheel}
                  className={`flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 w-full min-w-0 scroll-px-10 ${
                    canScrollLeft ? 'pl-9' : ''
                  } ${canScrollRight ? 'pr-9' : ''}`}
                >
                  {renderCategoryChips()}
                </div>

                {/* Right scroll arrow + fade */}
                {canScrollRight && (
                  <div className={`absolute right-0 top-0 bottom-0 z-10 flex items-center pl-4 bg-gradient-to-l ${
                    isDark ? 'from-[#08090f] via-[#08090f]/90 to-transparent' : 'from-white via-white/90 to-transparent'
                  }`}>
                    <button
                      type="button"
                      onClick={() => scrollByAmount('right')}
                      aria-label={labels.next}
                      className={`w-7 h-7 rounded-full border flex items-center justify-center shadow-md cursor-pointer transition-colors ${
                        isDark
                          ? 'bg-[#141622] hover:bg-[#1e2133] text-white border-white/15'
                          : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Action Controls (single unified bar) */}
          <div className="hidden sm:flex shrink-0">
            {actionControls}
          </div>
        </div>

        {/* Collapsible Advanced Filters Dropdown */}
        <AnimatePresence>
          {isAdvancedFilterOpen && <AdvancedFilterPanel />}
        </AnimatePresence>
      </div>
    </div>
  );
};
