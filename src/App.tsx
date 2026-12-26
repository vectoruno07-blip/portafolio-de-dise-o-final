import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { Header } from './components/Header';
import { PersonalLogo } from './components/PersonalLogo';
import { CurricularSummary } from './components/CurricularSummary';
import { CategoryFilter } from './components/CategoryFilter';
import { ProjectCard } from './components/ProjectCard';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { Footer } from './components/Footer';

const ProjectDetailModal = lazy(() => import('./components/ProjectDetailModal').then(m => ({ default: m.ProjectDetailModal })));
const ClientSummaryModal = lazy(() => import('./components/ClientSummaryModal').then(m => ({ default: m.ClientSummaryModal })));
const EditProjectModal = lazy(() => import('./components/EditProjectModal').then(m => ({ default: m.EditProjectModal })));
const EditProfileModal = lazy(() => import('./components/EditProfileModal').then(m => ({ default: m.EditProfileModal })));
const AdminAuthModal = lazy(() => import('./components/AdminAuthModal').then(m => ({ default: m.AdminAuthModal })));
const AutoResponseModal = lazy(() => import('./components/AutoResponseModal').then(m => ({ default: m.AutoResponseModal })));
const QuoteManagerModal = lazy(() => import('./components/QuoteManagerModal').then(m => ({ default: m.QuoteManagerModal })));
import { getCategoryIconComponent } from './components/CategoryManagerModal';
import {
  GalleryToolbar,
  GallerySortOption,
  GalleryViewMode,
  GALLERY_SORT_STORAGE_KEY,
  GALLERY_VIEW_STORAGE_KEY,
  parseProjectYear,
  compareProjectNumber,
} from './components/GalleryToolbar';
import { 
  Search, 
  Sparkles, 
  Plus, 
  FileText, 
  Layers, 
  HelpCircle,
  CheckCircle,
  Filter,
  Maximize2,
  Minimize2,
  Eye,
  X,
  Edit2,
  Check,
  ArrowUp
} from 'lucide-react';

const MainContent: React.FC = () => {
  const { 
    data, 
    updateProfile,
    selectedCategory, 
    setSelectedCategory,
    searchQuery, 
    setSearchQuery, 
    selectedYear,
    setSelectedYear,
    selectedTool,
    setSelectedTool,
    resetAdvancedFilters,
    activeAdvancedFiltersCount,
    isEditMode, 
    viewingProject,
    editingProject,
    setEditingProject,
    isSummaryModalOpen,
    setIsSummaryModalOpen,
    isAutoResponseModalOpen,
    isQuoteManagerOpen,
    isProfileModalOpen,
    isAdminAuthModalOpen,
    themeMode,
    isFocusMode,
    setIsFocusMode,
    resetToDefaults,
    language,
    t
  } = usePortfolio();

  const [isEditingSectionTitle, setIsEditingSectionTitle] = useState(false);
  const [sectionTitleDraft, setSectionTitleDraft] = useState('');
  const [sortBy, setSortBy] = useState<GallerySortOption>(() => {
    try {
      const saved = localStorage.getItem(GALLERY_SORT_STORAGE_KEY) as GallerySortOption | null;
      if (saved && ['curated', 'area', 'year-desc', 'year-asc', 'featured'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'curated';
  });
  const [viewMode, setViewMode] = useState<GalleryViewMode>(() => {
    try {
      const saved = localStorage.getItem(GALLERY_VIEW_STORAGE_KEY) as GalleryViewMode | null;
      if (saved && ['grid', 'by-area', 'by-year'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'grid';
  });

  useEffect(() => {
    try {
      localStorage.setItem(GALLERY_SORT_STORAGE_KEY, sortBy);
    } catch {
      // ignore storage errors
    }
  }, [sortBy]);

  useEffect(() => {
    try {
      localStorage.setItem(GALLERY_VIEW_STORAGE_KEY, viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  const isDark = themeMode === 'dark';
  const isEs = language === 'es';

  const currentSectionTitle = data.profile.portfolioSectionTitle || t.gallery.mainTitle;

  const handleStartEditingTitle = () => {
    setSectionTitleDraft(currentSectionTitle);
    setIsEditingSectionTitle(true);
  };

  const handleSaveSectionTitle = () => {
    const nextTitle = sectionTitleDraft.trim() || 'Portafolio';
    updateProfile({
      ...data.profile,
      portfolioSectionTitle: nextTitle
    });
    setIsEditingSectionTitle(false);
  };

  const handleCancelEditingTitle = () => {
    setIsEditingSectionTitle(false);
  };

  // Listen for Escape key to exit focus mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFocusMode) {
        setIsFocusMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFocusMode, setIsFocusMode]);

  // Filter projects based on category, year, tools, and search query
  const filteredProjects = useMemo(() => {
    return data.projects.filter(project => {
      const matchesCategory = 
        selectedCategory === 'todos' || project.category === selectedCategory;
      
      if (!matchesCategory) return false;

      const matchesYear = 
        selectedYear === 'todos' || !selectedYear || project.year === selectedYear;
      
      if (!matchesYear) return false;

      const matchesTool = 
        selectedTool === 'todos' || !selectedTool || 
        project.tools?.some(t => t.toLowerCase() === selectedTool.toLowerCase() || t.toLowerCase().includes(selectedTool.toLowerCase()));

      if (!matchesTool) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const matchTitle = project.title.toLowerCase().includes(q);
      const matchClient = project.client.toLowerCase().includes(q);
      const matchDesc = project.description.toLowerCase().includes(q);
      const matchTools = project.tools?.some(t => t.toLowerCase().includes(q));
      const matchCategory = project.category.toLowerCase().includes(q);
      const matchYear = project.year?.toLowerCase().includes(q);

      return matchTitle || matchClient || matchDesc || matchTools || matchCategory || matchYear;
    });
  }, [data.projects, selectedCategory, selectedYear, selectedTool, searchQuery]);

  const categoryOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    data.categories.forEach((cat, idx) => {
      const numeric = parseInt(cat.number, 10);
      map.set(cat.id, Number.isNaN(numeric) ? idx + 1 : numeric);
    });
    return map;
  }, [data.categories]);

  const sortedProjects = useMemo(() => {
    const indexed = filteredProjects.map((project, idx) => ({ project, idx }));
    indexed.sort((a, b) => {
      switch (sortBy) {
        case 'area': {
          const aOrder = categoryOrderMap.get(a.project.category) ?? Number.MAX_SAFE_INTEGER;
          const bOrder = categoryOrderMap.get(b.project.category) ?? Number.MAX_SAFE_INTEGER;
          if (aOrder !== bOrder) return aOrder - bOrder;
          const numDiff = compareProjectNumber(a.project.number, b.project.number);
          if (numDiff !== 0) return numDiff;
          return a.idx - b.idx;
        }
        case 'year-desc': {
          const yearDiff = parseProjectYear(b.project.year) - parseProjectYear(a.project.year);
          if (yearDiff !== 0) return yearDiff;
          const numDiff = compareProjectNumber(a.project.number, b.project.number);
          if (numDiff !== 0) return numDiff;
          return a.idx - b.idx;
        }
        case 'year-asc': {
          const aYear = parseProjectYear(a.project.year) || Number.MAX_SAFE_INTEGER;
          const bYear = parseProjectYear(b.project.year) || Number.MAX_SAFE_INTEGER;
          if (aYear !== bYear) return aYear - bYear;
          const numDiff = compareProjectNumber(a.project.number, b.project.number);
          if (numDiff !== 0) return numDiff;
          return a.idx - b.idx;
        }
        case 'featured': {
          const aFeat = a.project.featured ? 1 : 0;
          const bFeat = b.project.featured ? 1 : 0;
          if (aFeat !== bFeat) return bFeat - aFeat;
          const yearDiff = parseProjectYear(b.project.year) - parseProjectYear(a.project.year);
          if (yearDiff !== 0) return yearDiff;
          return a.idx - b.idx;
        }
        case 'curated':
        default:
          return a.idx - b.idx;
      }
    });
    return indexed.map((entry) => entry.project);
  }, [filteredProjects, sortBy, categoryOrderMap]);

  const effectiveViewMode: GalleryViewMode =
    viewMode === 'by-area' && selectedCategory !== 'todos' ? 'grid' : viewMode;

  const groupedSections = useMemo(() => {
    if (effectiveViewMode === 'by-area') {
      const buckets = new Map<string, typeof sortedProjects>();
      sortedProjects.forEach((project) => {
        const list = buckets.get(project.category) || [];
        list.push(project);
        buckets.set(project.category, list);
      });

      const sections = data.categories
        .filter((cat) => buckets.has(cat.id))
        .map((cat) => {
          const categoryTrans = (t.categories.items as Record<string, { shortName: string; name: string; description: string }>)[cat.id];
          const items = [...(buckets.get(cat.id) || [])];
          return {
            key: `area-${cat.id}`,
            badge: cat.number,
            title: categoryTrans ? categoryTrans.name : cat.name,
            shortLabel: `${cat.number}. ${categoryTrans ? categoryTrans.shortName : cat.shortName}`,
            subtitle: categoryTrans ? categoryTrans.description : cat.description,
            iconName: cat.iconName,
            projects: items,
          };
        });

      // Append any projects whose category ID is no longer in data.categories
      buckets.forEach((items, catId) => {
        if (!data.categories.some((c) => c.id === catId)) {
          sections.push({
            key: `area-${catId}`,
            badge: '•',
            title: catId,
            shortLabel: catId,
            subtitle: '',
            iconName: 'Shapes',
            projects: items,
          });
        }
      });

      return sections;
    }

    if (effectiveViewMode === 'by-year') {
      const buckets = new Map<string, typeof sortedProjects>();
      sortedProjects.forEach((project) => {
        const yearNum = parseProjectYear(project.year);
        const yearKey = yearNum > 0 ? String(yearNum) : (isEs ? 'Sin fecha' : 'Undated');
        const list = buckets.get(yearKey) || [];
        list.push(project);
        buckets.set(yearKey, list);
      });

      const ascending = sortBy === 'year-asc';
      const sortedKeys = Array.from(buckets.keys()).sort((a, b) => {
        const aNum = parseInt(a, 10);
        const bNum = parseInt(b, 10);
        const aValid = !Number.isNaN(aNum);
        const bValid = !Number.isNaN(bNum);
        if (!aValid && !bValid) return a.localeCompare(b);
        if (!aValid) return 1;
        if (!bValid) return -1;
        return ascending ? aNum - bNum : bNum - aNum;
      });

      return sortedKeys.map((yearKey) => ({
        key: `year-${yearKey}`,
        badge: yearKey,
        title: yearKey,
        shortLabel: yearKey,
        subtitle: '',
        iconName: '',
        projects: buckets.get(yearKey) || [],
      }));
    }

    return [];
  }, [effectiveViewMode, sortedProjects, data.categories, sortBy, t, isEs]);

  const scrollToSection = (sectionKey: string) => {
    const el = document.getElementById(`gallery-section-${sectionKey}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeCategoryInfo = useMemo(() => {
    if (selectedCategory === 'todos') return null;
    const cat = data.categories.find(c => c.id === selectedCategory);
    if (!cat) return null;
    const categoryTrans = (t.categories.items as Record<string, { shortName: string; name: string; description: string }>)[cat.id];
    return {
      ...cat,
      name: categoryTrans ? categoryTrans.name : cat.name,
      description: categoryTrans ? categoryTrans.description : cat.description
    };
  }, [data.categories, selectedCategory, t]);

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-hidden relative font-sans flex flex-col selection:bg-pink-500 selection:text-white transition-colors duration-200 ${
      isDark 
        ? 'bg-[#07080c] text-neutral-100 bento-dot-bg' 
        : 'bg-[#f8f9fc] text-slate-900 bento-dot-bg-light'
    }`}>
      {/* Normal Header & Hero (Hidden in Focus Mode) */}
      {!isFocusMode ? (
        <>
          <Header />
          <CurricularSummary />
        </>
      ) : (
        /* Focus Mode Top Floating Navigation Bar */
        <div className={`sticky top-0 z-40 w-full border-b backdrop-blur-xl transition-all shadow-lg ${
          isDark ? 'bg-[#07080c]/90 border-white/10 shadow-black/60' : 'bg-white/90 border-slate-200 shadow-slate-200/50'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PersonalLogo size="sm" variant="color" />
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500"></span>
                </span>
                <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-pink-400' : 'text-pink-600'}`}>
                  {t.header.focusModeActive}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className={`hidden md:inline-block text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                isDark ? 'bg-white/5 border-white/10 text-neutral-400' : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}>
                {t.header.focusModeHint}
              </span>

              <button
                id="exit-focus-mode-btn"
                onClick={() => setIsFocusMode(false)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-pink-600 to-purple-600 hover:brightness-110 text-white rounded-xl text-xs font-bold shadow-md shadow-pink-600/30 transition-all active:scale-98 cursor-pointer"
                title={t.header.exitFocusMode}
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{t.header.exitFocusMode}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Category Filter Bar */}
      <CategoryFilter />

      {/* Main Gallery Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Category Header or Search Title Bento Banner */}
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b transition-colors ${
          isDark ? 'border-white/10' : 'border-slate-200'
        }`}>
          <div>
            <div className="flex items-center gap-2.5">
              {activeCategoryInfo ? (
                <>
                  <span className="px-2.5 py-0.5 bg-gradient-to-r from-pink-600 to-pink-500 text-white text-xs font-bold rounded-lg shadow-xs shadow-pink-500/20">
                    {activeCategoryInfo.number}
                  </span>
                  <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {activeCategoryInfo.name}
                  </h2>
                </>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  {isEditingSectionTitle ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={sectionTitleDraft}
                        onChange={(e) => setSectionTitleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveSectionTitle();
                          if (e.key === 'Escape') handleCancelEditingTitle();
                        }}
                        autoFocus
                        placeholder="Ej. Portafolio / Trabajos Emblemáticos"
                        className={`px-3 py-1 text-base sm:text-lg font-bold border rounded-xl focus:ring-2 focus:ring-pink-500 focus:outline-none ${
                          isDark ? 'bg-[#090a0f] border-pink-500/50 text-white' : 'bg-white border-pink-500 text-slate-900 shadow-sm'
                        }`}
                      />
                      <button
                        onClick={handleSaveSectionTitle}
                        className="p-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl transition-all shadow-sm cursor-pointer"
                        title="Guardar título"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleCancelEditingTitle}
                        className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                          isDark ? 'border-white/10 text-neutral-400 hover:text-white' : 'border-slate-300 text-slate-500 hover:text-slate-900'
                        }`}
                        title="Cancelar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <h2 className={`text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      <span>{currentSectionTitle}</span>
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        isDark 
                          ? 'bg-white/10 text-neutral-300 border-white/10' 
                          : 'bg-slate-200/70 text-slate-700 border-slate-300'
                      }`}>
                        {filteredProjects.length} {t.categories.works}
                      </span>
                      {isEditMode && (
                        <button
                          onClick={handleStartEditingTitle}
                          className={`p-1 rounded-lg border text-xs flex items-center gap-1 transition-all cursor-pointer ${
                            isDark 
                              ? 'bg-pink-500/15 hover:bg-pink-500/25 border-pink-500/30 text-pink-300' 
                              : 'bg-pink-50 hover:bg-pink-100 border-pink-200 text-pink-700'
                          }`}
                          title="Cambiar título de la sección"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span className="text-[11px] font-bold">Cambiar Título</span>
                        </button>
                      )}
                    </h2>
                  )}
                </div>
              )}
            </div>
            
            {activeCategoryInfo && (
              <p className={`text-xs sm:text-sm mt-1 max-w-2xl ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                {activeCategoryInfo.description}
              </p>
            )}

            {searchQuery && (
              <p className={`text-xs mt-1.5 flex items-center gap-1.5 ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                <Search className="w-3.5 h-3.5 text-pink-500" />
                <span>{t.gallery.searchResultsFor} "{searchQuery}"</span>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-pink-600 font-bold hover:underline ml-1 cursor-pointer"
                >
                  ({t.gallery.clearSearch})
                </button>
              </p>
            )}

            {/* Active Filter Badges */}
            {(selectedYear !== 'todos' || selectedTool !== 'todos' || selectedCategory !== 'todos' || searchQuery) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                <span className={`text-[11px] font-semibold ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  {t.advancedFilters.activeFiltersTitle}
                </span>

                {selectedCategory !== 'todos' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pink-500/10 text-pink-500 border border-pink-500/30">
                    <span>{t.advancedFilters.activeCategory}: {activeCategoryInfo?.shortName || selectedCategory}</span>
                    <button 
                      onClick={() => setSelectedCategory('todos')}
                      className="hover:text-pink-300 ml-0.5 cursor-pointer"
                      title="Eliminar filtro"
                    >
                      ×
                    </button>
                  </span>
                )}

                {selectedYear !== 'todos' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/30">
                    <span>{t.advancedFilters.activeYear}: {selectedYear}</span>
                    <button 
                      onClick={() => setSelectedYear('todos')}
                      className="hover:text-purple-200 ml-0.5 cursor-pointer"
                      title="Eliminar filtro"
                    >
                      ×
                    </button>
                  </span>
                )}

                {selectedTool !== 'todos' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                    <span>{t.advancedFilters.activeTool}: {selectedTool}</span>
                    <button 
                      onClick={() => setSelectedTool('todos')}
                      className="hover:text-blue-200 ml-0.5 cursor-pointer"
                      title="Eliminar filtro"
                    >
                      ×
                    </button>
                  </span>
                )}

                <button
                  onClick={() => {
                    resetAdvancedFilters();
                    setSelectedCategory('todos');
                    setSearchQuery('');
                  }}
                  className={`text-[11px] font-bold underline ml-1 cursor-pointer ${
                    isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.advancedFilters.clearAll}
                </button>
              </div>
            )}
          </div>

          {/* Quick interactive action for designer/client */}
          <div className="flex items-center gap-2 shrink-0">
            {isEditMode ? (
              <button
                id="add-new-project-main-btn"
                onClick={() => setEditingProject({
                  id: '',
                  number: `${data.projects.length + 1}`,
                  title: '',
                  category: selectedCategory === 'todos' ? 'logos' : selectedCategory,
                  client: '',
                  year: new Date().getFullYear().toString(),
                  description: '',
                  tools: ['Illustrator', 'Photoshop'],
                  features: [],
                  imageUrl: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?w=800&auto=format&fit=crop&q=80',
                  featured: true
                })}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-neutral-950 rounded-xl text-xs font-bold shadow-md shadow-amber-400/20 transition-all active:scale-98 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Añadir Trabajo a esta Sección</span>
              </button>
            ) : (
              <button
                id="main-quote-builder-btn"
                onClick={() => setIsSummaryModalOpen(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold backdrop-blur-md transition-all active:scale-98 shadow-xs border cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 text-neutral-200 hover:text-white border-white/10'
                    : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-300 shadow-2xs'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-pink-500" />
                <span>{t.hero.ctaQuote}</span>
              </button>
            )}
          </div>
        </div>

        {/* Works Sort & View Mode Toolbar */}
        {sortedProjects.length > 0 && (
          <div className="space-y-3" id="gallery-works-top">
            <GalleryToolbar
              sortBy={sortBy}
              onSortChange={setSortBy}
              viewMode={effectiveViewMode}
              onViewModeChange={setViewMode}
              isDark={isDark}
              language={language}
              resultCount={sortedProjects.length}
              showGroupingModes={sortedProjects.length > 1}
            />

            {/* Quick-jump index when viewing grouped sections */}
            {groupedSections.length > 1 && (
              <div className={`flex items-center gap-1.5 flex-wrap text-[11px] px-1`}>
                <span className={`font-semibold mr-1 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  {isEs ? 'Ir a:' : 'Jump to:'}
                </span>
                {groupedSections.map((sec) => (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => scrollToSection(sec.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-white/5 hover:bg-pink-500/15 border-white/10 hover:border-pink-500/40 text-neutral-300 hover:text-pink-300'
                        : 'bg-white hover:bg-pink-50 border-slate-200 hover:border-pink-300 text-slate-700 hover:text-pink-700'
                    }`}
                  >
                    <span>{sec.shortLabel}</span>
                    <span className={`text-[10px] opacity-75`}>({sec.projects.length})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Gallery Grid in Bento Arrangement */}
        {sortedProjects.length === 0 ? (
          <div className={`backdrop-blur-md rounded-3xl p-12 text-center border max-w-lg mx-auto space-y-4 my-8 ${
            isDark 
              ? 'bg-[#12131a]/80 border-white/10' 
              : 'bg-white border-slate-200 shadow-lg shadow-slate-200/50'
          }`}>
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto ${
              isDark ? 'bg-white/5 border-white/10 text-neutral-400' : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}>
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.gallery.noResultsTitle}</h3>
              <p className={`text-xs mt-1 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                {t.gallery.noResultsDesc}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('todos');
                  resetAdvancedFilters();
                }}
                className="px-4 py-2 bg-gradient-to-r from-pink-600 to-pink-500 text-white rounded-xl text-xs font-bold hover:brightness-110 shadow-md shadow-pink-600/20 cursor-pointer"
              >
                {t.advancedFilters.resetFilters}
              </button>
              {data.projects.length === 0 && (
                <button
                  onClick={resetToDefaults}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-neutral-950 rounded-xl text-xs font-bold shadow-md shadow-amber-400/20 cursor-pointer"
                >
                  Restaurar Portafolio Completo
                </button>
              )}
            </div>
          </div>
        ) : effectiveViewMode === 'grid' ? (
          <motion.div 
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
          >
            <AnimatePresence mode="popLayout">
              {sortedProjects.map((project, index) => (
                <ProjectCard key={project.id} project={project} index={index} />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="space-y-10">
            {groupedSections.map((section) => {
              const IconComp = section.iconName ? getCategoryIconComponent(section.iconName) : null;
              return (
                <section
                  key={section.key}
                  id={`gallery-section-${section.key}`}
                  className="scroll-mt-44 space-y-4"
                >
                  <div className={`flex flex-wrap items-end justify-between gap-2 pb-2.5 border-b ${
                    isDark ? 'border-white/10' : 'border-slate-200'
                  }`}>
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="px-2.5 py-1 bg-gradient-to-r from-pink-600 to-purple-600 text-white text-xs font-black rounded-lg shadow-sm shrink-0">
                        {section.badge}
                      </span>
                      <div className="min-w-0">
                        <h3 className={`text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2 ${
                          isDark ? 'text-white' : 'text-slate-900'
                        }`}>
                          {IconComp && <IconComp className="w-4 h-4 text-pink-500 shrink-0" />}
                          <span className="truncate">{section.title}</span>
                        </h3>
                        {section.subtitle && (
                          <p className={`text-xs mt-0.5 line-clamp-1 ${
                            isDark ? 'text-neutral-400' : 'text-slate-500'
                          }`}>
                            {section.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-neutral-300'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}>
                      {section.projects.length} {section.projects.length === 1 ? (isEs ? 'trabajo' : 'work') : t.categories.works}
                    </span>
                  </div>

                  <motion.div
                    layout
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
                  >
                    <AnimatePresence mode="popLayout">
                      {section.projects.map((project, index) => (
                        <ProjectCard key={project.id} project={project} index={index} />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </section>
              );
            })}
          </div>
        )}

        {/* Quick Back to Top link after long galleries */}
        {sortedProjects.length > 6 && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                const top = document.getElementById('gallery-works-top');
                if (top) {
                  top.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } else {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border-white/10'
                  : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200 shadow-2xs'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5 text-pink-500" />
              <span>{isEs ? 'Volver al inicio de trabajos' : 'Back to top of works'}</span>
            </button>
          </div>
        )}

        {/* Bento Interactive Instructions Banner for Clients / Visitors */}
        <div className={`rounded-2xl p-5 border backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-8 shadow-lg ${
          isDark 
            ? 'bg-gradient-to-r from-[#141522]/90 via-[#171626]/80 to-[#141724]/90 border-white/10' 
            : 'bg-gradient-to-r from-slate-50 via-pink-50/30 to-purple-50/40 border-slate-200 shadow-slate-200/50'
        }`}>
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 bg-pink-500/10 border border-pink-500/30 text-pink-500 rounded-xl shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {t.gallery.instructionsTitle}
              </h4>
              <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-neutral-300' : 'text-slate-600'}`}>
                {t.gallery.instructionsDesc}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsSummaryModalOpen(true)}
            className="shrink-0 px-4 py-2.5 bg-gradient-to-r from-pink-600 to-blue-600 hover:brightness-110 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-pink-600/20 active:scale-98 cursor-pointer"
          >
            {t.gallery.openQuoter}
          </button>
        </div>
      </main>

      {/* Footer (Hidden in Focus Mode) */}
      {!isFocusMode && <Footer />}

      {/* Floating Exit Focus Mode Quick Pill (Bottom Center) */}
      {isFocusMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-bounce-subtle">
          <button
            id="floating-exit-focus-btn"
            onClick={() => setIsFocusMode(false)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 text-white rounded-full text-xs font-bold shadow-xl shadow-pink-600/40 hover:brightness-110 active:scale-95 transition-all cursor-pointer border border-white/20"
            title={t.header.exitFocusMode}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>{t.header.exitFocusMode}</span>
            <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded-full font-mono">ESC</span>
          </button>
        </div>
      )}

      {/* Lazy-loaded Modals */}
      <Suspense fallback={null}>
        {viewingProject && <ProjectDetailModal />}
        {isSummaryModalOpen && <ClientSummaryModal />}
        {isAutoResponseModalOpen && <AutoResponseModal />}
        {isQuoteManagerOpen && <QuoteManagerModal />}
        {editingProject && <EditProjectModal />}
        {isProfileModalOpen && <EditProfileModal />}
        {isAdminAuthModalOpen && <AdminAuthModal />}
      </Suspense>

      {/* Floating WhatsApp Action Widget */}
      <FloatingWhatsAppButton />
    </div>
  );
};

export default function App() {
  return (
    <PortfolioProvider>
      <MainContent />
    </PortfolioProvider>
  );
}
