import { useState } from "react";
import {
  ArrowUp,
  ChevronUp,
  FastForward,
  Crosshair,
  Menu,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsUp,
  ChevronsDown,
  Play,
  Square,
  Trophy,
} from "lucide-react";
import type {
  CameraMode,
  PilotTelemetry,
  VirtualFlightInput,
} from "../engine/cosmicEngine.ts";
import { COSMIC_BODIES, type SectorId } from "../data/profile.ts";
import { TRANSLATIONS, type LangCode } from "../data/i18n.ts";

interface BottomHudProps {
  mode: CameraMode;
  lang: LangCode;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
  activeChapter: SectorId;
  telemetry: PilotTelemetry | null;
  onJumpChapter: (id: SectorId) => void;
  onSkipToDossier: () => void;
  onFocusBody: (id: SectorId | "center") => void;
  onSelectSector: (id: SectorId) => void;
  onVirtualInput: (patch: Partial<VirtualFlightInput>) => void;
  onOpenScoreboard?: () => void;
  onQuickBattle?: (planetId: Exclude<SectorId, "core">) => void;
}

export function BottomHud({
  mode,
  lang,
  autoPlay,
  onToggleAutoPlay,
  activeChapter,
  telemetry,
  onJumpChapter,
  onSkipToDossier,
  onFocusBody,
  onSelectSector,
  onVirtualInput,
  onOpenScoreboard,
  onQuickBattle,
}: BottomHudProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = TRANSLATIONS[lang];
  const current = COSMIC_BODIES.find((b) => b.id === activeChapter) ?? COSMIC_BODIES[0];

  const bindHold = (field: keyof VirtualFlightInput, value: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualInput({ [field]: value });
    },
    onPointerUp: () => onVirtualInput({ [field]: 0 }),
    onPointerLeave: () => onVirtualInput({ [field]: 0 }),
    onPointerCancel: () => onVirtualInput({ [field]: 0 }),
  });

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 px-2.5 sm:px-6 safe-bottom pointer-events-none">
      {/* Mobile / Tablet Touch Flight Controls in Pilot Mode */}
      {mode === "pilot" && (
        <div className="lg:hidden max-w-7xl mx-auto mb-3 flex items-end justify-between gap-2 pointer-events-none">
          {/* Steering D-Pad */}
          <div className="pointer-events-auto glass-panel rounded-2xl p-1.5 grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              aria-label="Thrust forward"
              {...bindHold("forward", 1)}
              className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Turn left"
              {...bindHold("turn", 1)}
              className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Reverse"
              {...bindHold("forward", -1)}
              className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Turn right"
              {...bindHold("turn", -1)}
              className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Vertical Thrusters */}
          <div className="pointer-events-auto glass-panel rounded-2xl p-1.5 flex flex-col gap-1">
            <button
              type="button"
              aria-label="Ascend"
              {...bindHold("vertical", 1)}
              className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 active:bg-violet-400 active:text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <ChevronsUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Descend"
              {...bindHold("vertical", -1)}
              className="w-10 h-10 rounded-xl bg-slate-900/10 dark:bg-white/10 active:bg-violet-400 active:text-slate-950 flex items-center justify-center cursor-pointer"
            >
              <ChevronsDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto flex items-end justify-between gap-2">
        {/* Bottom-left Chapter Switcher + Skip to Dossier */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 sm:gap-2 shrink-0">
          {menuOpen && (
            <div className="absolute bottom-12 left-0 w-60 sm:w-64 glass-panel-strong rounded-2xl p-2 shadow-2xl">
              <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-widest opacity-60">
                {t.hud.chaptersTitle}
              </p>
              <div className="space-y-0.5 max-h-64 sm:max-h-72 overflow-y-auto cosmic-scroll">
                {COSMIC_BODIES.map((b) => {
                  const active = b.id === activeChapter;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (mode === "story") {
                          onJumpChapter(b.id);
                        } else {
                          onFocusBody(b.id);
                        }
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? "bg-slate-900/10 dark:bg-white/15 font-semibold"
                          : "hover:bg-slate-900/5 dark:hover:bg-white/10 opacity-85"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: b.accentHex }}
                        />
                        {t.chapters[b.id].shortLabel}
                      </span>
                      <span className="font-mono text-[10px] opacity-60">
                        0{b.chapterIndex + 1}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSkipToDossier();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs text-cyan-600 dark:text-cyan-400 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer border-t border-slate-900/10 dark:border-white/10 mt-1 pt-2"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  {t.hud.fullDossier}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="glass-panel px-3 py-2 rounded-full flex items-center gap-1.5 sm:gap-2 text-xs font-medium hover:border-cyan-500/60 transition-colors cursor-pointer min-h-[38px]"
          >
            <Menu className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="hidden sm:inline">{t.chapters[current.id].shortLabel}</span>
            <ChevronUp
              className={`w-3.5 h-3.5 opacity-70 transition-transform ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Always visible across Story, 360° Orbit & Pilot so user can Stop anytime */}
          <button
            type="button"
            onClick={onToggleAutoPlay}
            aria-label={autoPlay ? t.hud.pauseStory : t.hud.autoPlay}
            className={`px-3 sm:px-3.5 py-2 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer min-h-[38px] ${
              autoPlay
                ? "bg-rose-500 text-white shadow-[0_0_16px_rgba(244,63,94,0.45)] hover:bg-rose-600"
                : "glass-panel hover:border-cyan-500/60"
            }`}
          >
            {autoPlay ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            )}
            <span className="hidden sm:inline">
              {autoPlay ? t.hud.pauseStory : t.hud.autoPlay}
            </span>
          </button>

          {onOpenScoreboard && (
            <button
              type="button"
              onClick={onOpenScoreboard}
              aria-label="Open scoreboard"
              className="glass-panel px-2.5 sm:px-3 py-2 rounded-full flex items-center gap-1.5 text-xs font-medium hover:border-amber-400/60 transition-colors cursor-pointer min-h-[38px]"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Scores</span>
            </button>
          )}

          {mode === "story" && (
            <button
              type="button"
              onClick={onSkipToDossier}
              className="glass-panel px-3 sm:px-3.5 py-2 rounded-full flex items-center gap-1.5 text-xs font-medium hover:border-cyan-500/60 transition-colors cursor-pointer min-h-[38px]"
            >
              <FastForward className="w-3.5 h-3.5 opacity-75" />
              <span className="hidden sm:inline">{t.hud.skipToDossier}</span>
            </button>
          )}
        </div>

        {/* Bottom-center Orbit / Pilot Controls & Live Telemetry */}
        {mode === "orbit" && (
          <div className="pointer-events-auto glass-panel px-3 sm:px-4 py-2 rounded-full text-[10px] sm:text-[11px] font-mono flex items-center gap-2 sm:gap-3 truncate max-w-[66vw]">
            <span className="truncate">{t.hud.dragSpin}</span>
            <span className="hidden sm:inline opacity-60">·</span>
            <span className="hidden sm:inline">{t.hud.scrollZoom}</span>
            <span className="opacity-60">·</span>
            <button
              type="button"
              onClick={() => onFocusBody("center")}
              className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer shrink-0"
            >
              <Crosshair className="w-3 h-3" />
              {t.hud.center}
            </button>
          </div>
        )}

        {mode === "pilot" && (
          <div className="pointer-events-auto glass-panel px-3 sm:px-4 py-2 rounded-full text-[10px] sm:text-[11px] font-mono flex items-center justify-center gap-x-2.5 sm:gap-x-3 max-w-[66vw] truncate">
            <span className="hidden lg:inline">{t.hud.wasdFly}</span>
            <span className="hidden xl:inline">{t.hud.upDown}</span>
            <span className="hidden xl:inline">{t.hud.rightDragCam}</span>
            {telemetry && (
              <>
                <span className="text-cyan-700 dark:text-cyan-300 font-semibold shrink-0">
                  {telemetry.fps} FPS
                </span>
                <span className="hidden sm:inline text-slate-600 dark:text-slate-300 shrink-0">
                  SPD {telemetry.speed}
                </span>
                <span className="hidden md:inline text-violet-600 dark:text-violet-300 shrink-0">
                  {telemetry.gravityG.toFixed(1)}G · {telemetry.timeDilation.toFixed(2)}×t
                </span>
                {onQuickBattle && telemetry.nearestId !== "core" && (
                  <button
                    type="button"
                    onClick={() => onQuickBattle(telemetry.nearestId as Exclude<SectorId, "core">)}
                    className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 font-bold cursor-pointer shrink-0"
                  >
                    <Crosshair className="w-3 h-3" />
                    Battle
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectSector(telemetry.nearestId)}
                  className="text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer truncate"
                >
                  {t.chapters[telemetry.nearestId].shortLabel} ({telemetry.nearestDist}m)
                </button>
              </>
            )}
          </div>
        )}

        {/* Bottom-right Back to Top */}
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="pointer-events-auto glass-panel p-2.5 rounded-full hover:border-cyan-500/60 transition-colors cursor-pointer shrink-0 min-h-[38px] min-w-[38px] flex items-center justify-center"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
