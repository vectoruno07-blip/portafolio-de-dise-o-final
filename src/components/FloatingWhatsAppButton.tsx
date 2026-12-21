import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageCircle, 
  X, 
  Send, 
  Sparkles, 
  FileText, 
  CheckCheck, 
  Layers, 
  ArrowUpRight,
  Palette,
  BookOpen,
  Globe,
  Camera,
  Upload,
  Check,
  RotateCcw,
  User
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { optimizeImage } from '../utils/imageOptimizer';
import { INITIAL_PORTFOLIO_DATA } from '../data/initialPortfolioData';

export const FloatingWhatsAppButton: React.FC = () => {
  const { 
    data, 
    themeMode, 
    clientSelection, 
    setIsSummaryModalOpen,
    isEditMode,
    updateProfile
  } = usePortfolio();

  const isDark = themeMode === 'dark';
  const [isOpen, setIsOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [selectedTemplateIndex, setSelectedTemplateIndex] = useState<number | null>(null);
  const [isEditingAvatar, setIsEditingAvatar] = useState(true);
  const [avatarUrlInput, setAvatarUrlInput] = useState('');
  const [isOptimizingAvatar, setIsOptimizingAvatar] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [avatarSavedFeedback, setAvatarSavedFeedback] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditMode) {
      setIsEditingAvatar(true);
    }
  }, [isEditMode]);

  useEffect(() => {
    setAvatarLoadError(false);
    if (isEditingAvatar) {
      const current = data.profile.avatarUrl || '';
      setAvatarUrlInput(current.startsWith('data:') ? '' : current);
      if (bodyScrollRef.current) {
        bodyScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [data.profile.avatarUrl, isEditingAvatar]);

  const selectedCount = clientSelection.selectedProjects.length;
  const rawPhone = data.profile.phone.replace(/[^0-9]/g, '');

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsOptimizingAvatar(true);
    try {
      const optimized = await optimizeImage(file, {
        maxWidth: 400,
        maxHeight: 400,
        quality: 0.88
      });
      updateProfile({
        ...data.profile,
        avatarUrl: optimized.dataUrl
      });
      setAvatarUrlInput('');
      setAvatarLoadError(false);
      setAvatarSavedFeedback(true);
      setTimeout(() => setAvatarSavedFeedback(false), 2500);
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateProfile({
            ...data.profile,
            avatarUrl: result
          });
          setAvatarUrlInput('');
          setAvatarLoadError(false);
          setAvatarSavedFeedback(true);
          setTimeout(() => setAvatarSavedFeedback(false), 2500);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsOptimizingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSaveAvatarUrl = () => {
    updateProfile({
      ...data.profile,
      avatarUrl: avatarUrlInput.trim()
    });
    setAvatarLoadError(false);
    setAvatarSavedFeedback(true);
    setTimeout(() => setAvatarSavedFeedback(false), 2500);
  };

  const handleRestoreDefaultAvatar = () => {
    const defaultAvatar = INITIAL_PORTFOLIO_DATA.profile.avatarUrl || '';
    updateProfile({
      ...data.profile,
      avatarUrl: defaultAvatar
    });
    setAvatarUrlInput(defaultAvatar);
    setAvatarLoadError(false);
    setAvatarSavedFeedback(true);
    setTimeout(() => setAvatarSavedFeedback(false), 2500);
  };

  const predefinedTemplates = [
    {
      id: 'general',
      icon: Sparkles,
      label: 'Consulta General',
      preview: 'Disponibilidad para nuevo proyecto',
      text: `¡Hola ${data.profile.name}! Estuve revisando tu portafolio digital y me gustaría consultar tu disponibilidad para un nuevo proyecto de diseño gráfico.`
    },
    {
      id: 'branding',
      icon: Palette,
      label: 'Logotipo & Branding',
      preview: 'Identidad visual y manual de marca',
      text: `¡Hola Víctor! Me interesa cotizar el diseño de un logotipo e identidad corporativa para mi emprendimiento/empresa. ¿Podrías darme información sobre el proceso y costos?`
    },
    {
      id: 'editorial',
      icon: BookOpen,
      label: 'Editorial & Cartelería',
      preview: 'Revistas, catálogos o afiches',
      text: `¡Hola Víctor! Vi tus trabajos editoriales y carteles en el portafolio. Me gustaría cotizar la maquetación y diseño de una publicación / cartel cultural.`
    },
    {
      id: 'web',
      icon: Globe,
      label: 'Diseño Web & Digital',
      preview: 'Páginas web y piezas para redes',
      text: `¡Hola Víctor! Deseo cotizar el diseño de una interfaz web responsiva y piezas gráficas para canales digitales.`
    }
  ];

  // Set default message when template is selected
  const handleSelectTemplate = (index: number) => {
    setSelectedTemplateIndex(index);
    setCustomMessage(predefinedTemplates[index].text);
  };

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSend = () => {
    const textToSend = customMessage.trim() || predefinedTemplates[0].text;
    const encodedText = encodeURIComponent(textToSend);
    const waUrl = `https://wa.me/${rawPhone}?text=${encodedText}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed bottom-16 right-4 sm:bottom-6 sm:right-6 z-[45] max-w-[calc(100vw-2rem)]" ref={popoverRef}>
      {/* WhatsApp Dialog Popover */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute bottom-14 sm:bottom-16 right-0 w-[calc(100vw-2rem)] sm:w-96 max-w-[380px] max-h-[calc(100dvh-8.5rem)] sm:max-h-[min(650px,calc(100dvh-7rem))] rounded-3xl overflow-hidden shadow-2xl border flex flex-col backdrop-blur-xl ${
              isDark 
                ? 'bg-[#10111a]/95 text-white border-white/15 shadow-black/60 ring-1 ring-white/10' 
                : 'bg-white/98 text-slate-900 border-slate-200 shadow-slate-900/20 ring-1 ring-slate-900/5'
            }`}
          >
            {/* Header: WhatsApp Brand styling */}
            <div className="shrink-0 bg-gradient-to-r from-[#128C7E] to-[#25D366] p-3.5 sm:p-4 text-white flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-11 h-11 rounded-2xl overflow-hidden border-2 border-white/40 shadow-inner bg-black/20 flex items-center justify-center">
                    {data.profile.avatarUrl && !avatarLoadError ? (
                      <img
                        src={data.profile.avatarUrl}
                        alt={data.profile.name}
                        onError={() => setAvatarLoadError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-white/80" />
                    )}
                  </div>
                  {isEditMode ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingAvatar(!isEditingAvatar)}
                      className="absolute -bottom-1 -right-1 w-5 h-5 bg-amber-400 hover:bg-amber-300 text-neutral-950 border-2 border-emerald-700 rounded-full flex items-center justify-center shadow-md transition-transform hover:scale-110 cursor-pointer"
                      title="Cambiar fotografía de contacto"
                      aria-label="Cambiar fotografía de contacto"
                    >
                      <Camera className="w-2.5 h-2.5" />
                    </button>
                  ) : (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-300 border-2 border-emerald-700 rounded-full" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold leading-tight truncate flex items-center gap-1.5">
                    {data.profile.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] text-white/90">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse shrink-0" />
                    <span className="truncate">Disponible para proyectos</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => setIsEditingAvatar(!isEditingAvatar)}
                    className={`px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                      isEditingAvatar
                        ? 'bg-amber-400 text-neutral-950'
                        : 'bg-white/20 hover:bg-white/30 text-white'
                    }`}
                    title="Cambiar foto de perfil"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Foto</span>
                  </button>
                )}
                <button
                  id="close-whatsapp-popover-btn"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-white/80 hover:text-white hover:bg-white/15 rounded-full transition-colors cursor-pointer"
                  aria-label="Cerrar ventana de WhatsApp"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body (includes inline photo editor + content) */}
            <div ref={bodyScrollRef} className="flex-1 min-h-0 overflow-y-auto">
              {/* Inline Photo Editor in Edit Mode */}
              {isEditMode && isEditingAvatar && (
                <div className={`p-3.5 border-b space-y-2.5 ${
                  isDark 
                    ? 'bg-[#090a10] border-white/10 text-white' 
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      isDark ? 'text-amber-400' : 'text-amber-700'
                    }`}>
                      <Camera className="w-3.5 h-3.5" />
                      <span>Personalizar Fotografía</span>
                      {avatarSavedFeedback && (
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] normal-case font-semibold">
                          ¡Actualizada!
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditingAvatar(false)}
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg cursor-pointer ${
                        isDark ? 'text-neutral-400 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      Ocultar
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      isDark 
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/30 text-emerald-300' 
                        : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                    }`}>
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isOptimizingAvatar ? 'Procesando...' : 'Subir Foto'}</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        disabled={isOptimizingAvatar}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleRestoreDefaultAvatar}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border flex items-center gap-1 transition-colors cursor-pointer ${
                        isDark 
                          ? 'bg-white/5 hover:bg-white/10 border-white/10 text-neutral-300' 
                          : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                      title="Restaurar fotografía predeterminada"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Predeterminada</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={avatarUrlInput}
                      onChange={(e) => setAvatarUrlInput(e.target.value)}
                      placeholder={
                        data.profile.avatarUrl?.startsWith('data:')
                          ? 'Foto local cargada (o pega nueva URL https://...)'
                          : 'O pega URL de tu foto (https://...)'
                      }
                      className={`flex-1 px-2.5 py-1.5 text-[11px] border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                        isDark 
                          ? 'bg-white/5 border-white/15 text-white placeholder:text-neutral-400' 
                          : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleSaveAvatarUrl}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      title="Aplicar URL"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Content Body */}
              <div className="p-4 space-y-3.5">
              
              {/* Selected Projects Notification if client picked styles */}
              {selectedCount > 0 && (
                <div className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs transition-colors ${
                  isDark 
                    ? 'bg-pink-500/10 border-pink-500/30 text-pink-200' 
                    : 'bg-pink-50 border-pink-200 text-pink-800'
                }`}>
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-pink-500 shrink-0" />
                    <span>Tienes <strong>{selectedCount}</strong> trabajo(s) en tu lista</span>
                  </div>
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      setIsSummaryModalOpen(true);
                    }}
                    className="underline font-bold hover:opacity-80 shrink-0 text-[11px]"
                  >
                    Ver cotizador
                  </button>
                </div>
              )}

              {/* Quick Template Selector */}
              <div>
                <span className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${
                  isDark ? 'text-neutral-400' : 'text-slate-500'
                }`}>
                  Mensajes Predefinidos Rápidos
                </span>

                <div className="grid grid-cols-2 gap-2">
                  {predefinedTemplates.map((template, idx) => {
                    const IconComp = template.icon;
                    const isSelected = selectedTemplateIndex === idx;

                    return (
                      <button
                        key={template.id}
                        onClick={() => handleSelectTemplate(idx)}
                        className={`p-2.5 rounded-2xl text-left border transition-all flex flex-col gap-1.5 ${
                          isSelected
                            ? isDark
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 ring-1 ring-emerald-500/30'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-800 ring-1 ring-emerald-300'
                            : isDark
                              ? 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10 hover:border-white/20'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <IconComp className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-400' : isDark ? 'text-neutral-400' : 'text-slate-500'}`} />
                          {isSelected && <CheckCheck className="w-3 h-3 text-emerald-400" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-tight line-clamp-1">{template.label}</p>
                          <p className={`text-[10px] leading-tight line-clamp-1 mt-0.5 ${
                            isDark ? 'text-neutral-400' : 'text-slate-500'
                          }`}>
                            {template.preview}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message Box */}
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
                  isDark ? 'text-neutral-400' : 'text-slate-500'
                }`}>
                  Mensaje a Enviar
                </label>
                <textarea
                  id="whatsapp-custom-message-input"
                  value={customMessage}
                  onChange={(e) => {
                    setCustomMessage(e.target.value);
                    setSelectedTemplateIndex(null);
                  }}
                  placeholder="Escribe tu mensaje o selecciona una plantilla..."
                  rows={3}
                  className={`w-full px-3.5 py-2.5 text-xs rounded-2xl border resize-none focus:outline-none focus:ring-2 focus:ring-[#25D366] transition-all leading-relaxed ${
                    isDark 
                      ? 'bg-[#090a10] border-white/15 text-neutral-100 placeholder:text-neutral-500' 
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  id="send-whatsapp-direct-btn"
                  onClick={handleSend}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-[#25D366] to-[#1ebe5d] hover:brightness-105 active:scale-[0.98] text-white rounded-2xl text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Abrir Chat en WhatsApp</span>
                  <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-75" />
                </button>

                <button
                  onClick={() => {
                    setIsOpen(false);
                    setIsSummaryModalOpen(true);
                  }}
                  className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-[11px] font-semibold transition-colors ${
                    isDark 
                      ? 'text-neutral-400 hover:text-white hover:bg-white/5' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Generar cotización detallada previa</span>
                </button>
              </div>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button Trigger */}
      <motion.button
        id="floating-whatsapp-trigger-btn"
        onClick={() => {
          if (!isOpen && !customMessage) {
            handleSelectTemplate(0);
          }
          setIsOpen(!isOpen);
        }}
        whileTap={{ scale: 0.94 }}
        className="group relative flex items-center justify-center h-11 sm:h-12 px-3 hover:px-4 focus-visible:px-4 bg-gradient-to-tr from-[#1ebe5d] via-[#25D366] to-[#34e77b] text-white rounded-full shadow-xl shadow-emerald-500/30 hover:shadow-2xl hover:shadow-emerald-500/45 transition-all duration-300 ease-out border border-emerald-300/40 cursor-pointer"
        aria-label={isOpen ? 'Cerrar WhatsApp' : 'Contactar por WhatsApp'}
        title={isOpen ? 'Cerrar' : 'Contactar por WhatsApp'}
      >
        {/* Animated pulse ring */}
        {!isOpen && (
          <span className="absolute -inset-0.5 rounded-full bg-[#25D366] opacity-25 group-hover:opacity-50 animate-ping pointer-events-none" />
        )}
        
        {/* Icon */}
        <div className="relative z-10 flex items-center justify-center shrink-0">
          {isOpen ? (
            <X className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:rotate-90 duration-200" />
          ) : (
            <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6 fill-white/20" />
          )}
        </div>

        {/* Text Label (hidden at rest, revealed on hover/focus) */}
        <span className="relative z-10 overflow-hidden whitespace-nowrap text-xs sm:text-sm font-bold tracking-tight drop-shadow-xs max-w-0 opacity-0 ml-0 group-hover:max-w-[200px] group-hover:opacity-100 group-hover:ml-2 group-focus-visible:max-w-[200px] group-focus-visible:opacity-100 group-focus-visible:ml-2 transition-all duration-300 ease-out">
          {isOpen ? 'Cerrar' : (
            <>
              <span className="inline sm:hidden">WhatsApp</span>
              <span className="hidden sm:inline">Contactar por WhatsApp</span>
            </>
          )}
        </span>

        {/* Selected Counter Badge at corner so button stays compact at rest */}
        {selectedCount > 0 && !isOpen && (
          <span className="absolute -top-1 -right-1 z-20 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-white text-emerald-800 text-[10px] font-black rounded-full shadow-md border border-emerald-200">
            {selectedCount}
          </span>
        )}
      </motion.button>
    </div>
  );
};
