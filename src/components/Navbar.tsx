import { useEffect, useRef, useState } from "react";
import {
  Moon,
  Sun,
  Compass,
  BookOpen,
  Rocket,
  Menu,
  X,
  ChevronDown,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
} from "lucide-react";
import type { CameraMode } from "../engine/cosmicEngine.ts";
import { cosmicAudio, type AudioSettings } from "../engine/cosmicAudio.ts";
import { PROFILE, type SectorId } from "../data/profile.ts";
import { LANGUAGES, TRANSLATIONS, type LangCode } from "../data/i18n.ts";
import { FlagIcon } from "./FlagIcon.tsx";

interface NavbarProps {
  mode: CameraMode;
  theme: "dark" | "light";
  lang: LangCode;
  audioSettings: AudioSettings;
  battleLocked?: boolean;
  battleSectorName?: string;
  onLangChange: (lang: LangCode) => void;
  onModeChange: (mode: CameraMode) => void;
  onToggleTheme: () => void;
  onJumpToSection: (target: SectorId | "dossier" | "contact") => void;
}

export function Navbar({
  mode,
  theme,
  lang,
  audioSettings,
  battleLocked = false,
  battleSectorName,
  onLangChange,
  onModeChange,
  onToggleTheme,
  onJumpToSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const langWrapRef = useRef<HTMLDivElement>(null);
  const audioWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    onFsChange();
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  };

  const t = TRANSLATIONS[lang];
  const currentLangMeta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[1];

  useEffect(() => {
    if (!langOpen && !audioOpen) return;
    const onDown = (e: MouseEvent) => {
      if (langWrapRef.current && !langWrapRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
      if (audioWrapRef.current && !audioWrapRef.current.contains(e.target as Node)) {
        setAudioOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLangOpen(false);
        setAudioOpen(false);
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [langOpen, audioOpen]);

  const modeItems: Array<{
    id: CameraMode;
    label: string;
    shortLabel: string;
    icon: typeof BookOpen;
  }> = [
    { id: "story", label: t.nav.story, shortLabel: t.nav.story, icon: BookOpen },
    { id: "orbit", label: t.nav.orbitFull, shortLabel: t.nav.orbitShort, icon: Compass },
    { id: "pilot", label: t.nav.pilot, shortLabel: t.nav.pilot, icon: Rocket },
  ];

  const navLinks: Array<{ id: SectorId | "dossier" | "contact"; label: string }> = [
    { id: "projects", label: t.nav.projects },
    { id: "security", label: t.nav.aiSecurity },
    { id: "dossier", label: t.nav.dossier },
    { id: "contact", label: t.nav.contact },
  ];

  return (
    <header className="fixed top-2.5 sm:top-4 left-0 right-0 z-40 px-2 sm:px-6 pointer-events-none">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-1 sm:gap-2">
        {/* Brand — icon-only pill on mobile so zero overflow */}
        <button
          type="button"
          aria-label="thecosmic.dev home"
          disabled={battleLocked}
          onClick={() => {
            if (battleLocked) return;
            setMobileOpen(false);
            setLangOpen(false);
            onModeChange("story");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`pointer-events-auto glass-panel w-8 h-8 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-full flex items-center justify-center sm:gap-2 transition-colors shrink-0 ${
            battleLocked ? "opacity-65 cursor-default" : "hover:border-cyan-500/60 cursor-pointer"
          }`}
        >
          <span className="w-2.5 h-2.5 sm:w-2 sm:h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          <span className="font-mono text-xs font-semibold tracking-wider hidden md:inline">
            {PROFILE.brand}
            <span className="text-cyan-500 dark:text-cyan-400">_</span>
          </span>
        </button>

        {/* Center 3-way camera mode switcher — locked during active combat */}
        {battleLocked ? (
          <div className="pointer-events-auto glass-panel-strong px-3 sm:px-4 py-1.5 rounded-full flex items-center gap-2 border border-rose-500/60 shadow-[0_0_20px_rgba(244,63,94,0.35)] text-[10px] sm:text-xs font-mono font-semibold text-rose-300 tracking-wider whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
            <span>COMBAT LOCK{battleSectorName ? ` · ${battleSectorName}` : ""}</span>
          </div>
        ) : (
        <nav
          aria-label="3D Experience Mode"
          className="pointer-events-auto glass-panel p-0.5 sm:p-1 rounded-full flex items-center gap-0.5 sm:gap-1 min-w-0"
        >
          {modeItems.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                title={item.label}
                onClick={() => onModeChange(item.id)}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-medium transition-all cursor-pointer min-h-[28px] sm:min-h-[32px] whitespace-nowrap ${
                  active
                    ? "bg-cyan-500 dark:bg-cyan-400 text-white dark:text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.4)]"
                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/10"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{item.label}</span>
                <span className="hidden min-[440px]:inline sm:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
        )}

        {/* Right controls: desktop nav, language flag toggle, theme toggle, mobile menu */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
          {!battleLocked && (
          <div className="hidden xl:flex glass-panel p-1 rounded-full items-center gap-0.5 text-xs">
            {navLinks.map((lnk) => (
              <button
                key={lnk.id}
                type="button"
                onClick={() => onJumpToSection(lnk.id)}
                className="px-2.5 py-1.5 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                {lnk.label}
              </button>
            ))}
          </div>
          )}

          {/* Fullscreen Toggle Button */}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="glass-panel w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:border-cyan-500/60 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            {isFullscreen ? (
              <Minimize className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500 dark:text-cyan-300" />
            ) : (
              <Maximize className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700 dark:text-slate-200" />
            )}
          </button>

          {/* Language Toggle Button with Nation Flag */}
          <div ref={langWrapRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setAudioOpen(false);
                setLangOpen((o) => !o);
              }}
              aria-label="Select language"
              aria-expanded={langOpen}
              className="glass-panel h-8 sm:h-9 px-1.5 sm:px-2.5 rounded-full flex items-center gap-1 sm:gap-1.5 hover:border-cyan-500/60 transition-colors cursor-pointer shrink-0"
            >
              <FlagIcon code={lang} className="w-[16px] h-[11px] sm:w-[18px] sm:h-[12px]" />
              <span className="font-mono text-[10px] sm:text-[11px] font-semibold hidden min-[440px]:inline">
                {currentLangMeta.shortLabel}
              </span>
              <ChevronDown
                className={`w-3 h-3 opacity-70 transition-transform hidden sm:block ${
                  langOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {langOpen && (
              <div
                role="menu"
                aria-label="Language options"
                className="absolute top-10 sm:top-11 right-0 w-56 sm:w-64 glass-panel-strong rounded-2xl p-2 shadow-2xl grid grid-cols-2 gap-1 z-50"
              >
                {LANGUAGES.map((item) => {
                  const active = item.code === lang;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onLangChange(item.code);
                        setLangOpen(false);
                      }}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40 font-semibold"
                          : "hover:bg-slate-900/10 dark:hover:bg-white/10"
                      }`}
                    >
                      <FlagIcon code={item.code} />
                      <div className="min-w-0 leading-tight">
                        <div className="font-mono text-[11px] font-semibold">
                          {item.shortLabel}
                        </div>
                        <div className="text-[10px] opacity-70 truncate">
                          {item.nativeName}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Audio Settings Popover (BGM / SFX / UI Sounds) */}
          <div ref={audioWrapRef} className="relative">
            <button
              type="button"
              onClick={() => {
                cosmicAudio.unlock();
                setLangOpen(false);
                setMobileOpen(false);
                setAudioOpen((o) => !o);
              }}
              aria-label="Audio settings"
              aria-expanded={audioOpen}
              className="glass-panel w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:border-cyan-500/60 transition-colors cursor-pointer flex items-center justify-center shrink-0"
            >
              {audioSettings.muted ? (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500 dark:text-cyan-300" />
              )}
            </button>

            {audioOpen && (
              <div
                role="dialog"
                aria-label="Audio controls"
                className="absolute top-10 sm:top-11 right-0 w-56 glass-panel-strong rounded-2xl p-3 shadow-2xl space-y-2.5 z-50 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-70">
                    Space Audio
                  </span>
                  <button
                    type="button"
                    onClick={() => cosmicAudio.setMuted(!audioSettings.muted)}
                    className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold cursor-pointer ${
                      audioSettings.muted
                        ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                        : "bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40"
                    }`}
                  >
                    {audioSettings.muted ? "MUTED" : "ON"}
                  </button>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between font-mono text-[10px] opacity-80">
                    <span>Master Vol</span>
                    <span>{Math.round(audioSettings.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioSettings.volume}
                    onChange={(e) => cosmicAudio.setVolume(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>

                <div className="space-y-1 pt-1 border-t border-slate-900/10 dark:border-white/10">
                  {[
                    {
                      label: "Space BGM",
                      active: audioSettings.bgmEnabled,
                      toggle: () => cosmicAudio.setBgmEnabled(!audioSettings.bgmEnabled),
                    },
                    {
                      label: "Combat & Engine SFX",
                      active: audioSettings.sfxEnabled,
                      toggle: () => cosmicAudio.setSfxEnabled(!audioSettings.sfxEnabled),
                    },
                    {
                      label: "UX / UI Sounds",
                      active: audioSettings.uiEnabled,
                      toggle: () => cosmicAudio.setUiEnabled(!audioSettings.uiEnabled),
                    },
                  ].map((row) => (
                    <button
                      key={row.label}
                      type="button"
                      onClick={row.toggle}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-900/10 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <span className="text-[11px]">{row.label}</span>
                      <span
                        className={`font-mono text-[10px] font-semibold ${
                          row.active ? "text-emerald-500 dark:text-emerald-400" : "opacity-50"
                        }`}
                      >
                        {row.active ? "ON" : "OFF"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="glass-panel w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:border-cyan-500/60 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
            ) : (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-800" />
            )}
          </button>

          {/* Mobile/Tablet Quick Menu (hidden during combat lock) */}
          {!battleLocked && (
          <button
            type="button"
            onClick={() => {
              setLangOpen(false);
              setAudioOpen(false);
              setMobileOpen((o) => !o);
            }}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="xl:hidden glass-panel w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:border-cyan-500/60 transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            {mobileOpen ? (
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>
          )}

          {!battleLocked && mobileOpen && (
            <div className="xl:hidden absolute top-10 sm:top-11 right-0 w-44 glass-panel-strong rounded-2xl p-1.5 shadow-2xl space-y-0.5 z-50">
              {navLinks.map((lnk) => (
                <button
                  key={lnk.id}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onJumpToSection(lnk.id);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-900/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {lnk.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
