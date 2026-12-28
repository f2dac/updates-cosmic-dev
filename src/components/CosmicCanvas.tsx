import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import {
  CosmicEngine,
  type CameraMode,
  type PilotTelemetry,
  type ProjectedLabel,
  type VirtualFlightInput,
} from "../engine/cosmicEngine.ts";
import type { BattleCarryOver, BattleState, Difficulty } from "../engine/battleEngine.ts";
import type { SectorId } from "../data/profile.ts";
import { TRANSLATIONS, type LangCode } from "../data/i18n.ts";

export interface CosmicCanvasHandle {
  startPlanetBattle: (
    planetId: SectorId,
    difficulty: Difficulty,
    carryOver?: BattleCarryOver
  ) => void;
  skipCutscene: () => void;
  exitBattle: () => void;
  setBattleFiring: (active: boolean) => void;
  setAudioMuted: (muted: boolean) => void;
}

interface CosmicCanvasProps {
  mode: CameraMode;
  lang: LangCode;
  autoPlay: boolean;
  activeChapter: SectorId;
  scrollProgress: number;
  theme: "dark" | "light";
  focusedBody: SectorId | "center" | null;
  focusTrigger: number;
  virtualInput: VirtualFlightInput;
  onSelectSector: (sectorId: SectorId) => void;
  onTelemetry?: (telemetry: PilotTelemetry) => void;
  onBattleState?: (state: BattleState) => void;
  onReady?: () => void;
}

export const CosmicCanvas = forwardRef<CosmicCanvasHandle, CosmicCanvasProps>(
  function CosmicCanvas(
    {
      mode,
      lang,
      autoPlay,
      activeChapter,
      scrollProgress,
      theme,
      focusedBody,
      focusTrigger,
      virtualInput,
      onSelectSector,
      onTelemetry,
      onBattleState,
      onReady,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<CosmicEngine | null>(null);
    const [labels, setLabels] = useState<ProjectedLabel[]>([]);
    const [hoveredId, setHoveredId] = useState<SectorId | null>(null);

    const selectCbRef = useRef(onSelectSector);
    const telemetryCbRef = useRef(onTelemetry);
    const battleCbRef = useRef(onBattleState);
    const readyCbRef = useRef(onReady);
    selectCbRef.current = onSelectSector;
    telemetryCbRef.current = onTelemetry;
    battleCbRef.current = onBattleState;
    readyCbRef.current = onReady;

    useImperativeHandle(ref, () => ({
      startPlanetBattle: (planetId, difficulty, carryOver) =>
        engineRef.current?.startPlanetBattle(planetId, difficulty, carryOver),
      skipCutscene: () => engineRef.current?.skipCutscene(),
      exitBattle: () => engineRef.current?.exitBattle(),
      setBattleFiring: (active) => engineRef.current?.setBattleFiring(active),
      setAudioMuted: (muted) => engineRef.current?.setAudioMuted(muted),
    }));

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const engine = new CosmicEngine(el, {
        onSelectSector: (sectorId) => selectCbRef.current(sectorId),
        onHoverBody: (sectorId) => setHoveredId(sectorId),
        onProjectedLabels: (projected) => setLabels(projected),
        onTelemetry: (t) => telemetryCbRef.current?.(t),
        onBattleState: (s) => battleCbRef.current?.(s),
      });
      engineRef.current = engine;
      readyCbRef.current?.();

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    }, []);

    useEffect(() => {
      if (mode !== "battle") {
        engineRef.current?.setMode(mode);
      }
    }, [mode]);

    useEffect(() => {
      engineRef.current?.setScrollProgress(scrollProgress);
    }, [scrollProgress]);

    useEffect(() => {
      engineRef.current?.setTheme(theme);
    }, [theme]);

    useEffect(() => {
      engineRef.current?.setVirtualInput(virtualInput);
    }, [virtualInput]);

    useEffect(() => {
      engineRef.current?.setAutoPlay(autoPlay, activeChapter);
    }, [autoPlay, activeChapter]);

    useEffect(() => {
      if (focusedBody) {
        engineRef.current?.focusBody(focusedBody);
      }
    }, [focusedBody, focusTrigger]);

    const showLabels = mode === "orbit" || mode === "pilot";
    const t = TRANSLATIONS[lang];

    return (
      <div
        className={`fixed inset-0 w-screen h-dvh z-0 overflow-hidden ${
          mode !== "story" ? "canvas-interactive" : ""
        }`}
      >
        <div ref={containerRef} className="w-full h-full" />

        {/* Projected 3D planet pills */}
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {labels.map((lbl) => {
            if (!lbl.visible) return null;
            const isHovered = hoveredId === lbl.id;
            if (!showLabels && !isHovered) return null;

            return (
              <button
                key={lbl.id}
                type="button"
                onClick={() => onSelectSector(lbl.id)}
                style={{
                  transform: `translate(-50%, -100%) translate(${lbl.x}px, ${lbl.y}px)`,
                  borderColor: isHovered
                    ? lbl.accentHex
                    : theme === "dark"
                      ? "rgba(255,255,255,0.2)"
                      : "rgba(15,23,42,0.2)",
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-mono tracking-wide backdrop-blur-md border transition-colors whitespace-nowrap shadow-lg cursor-pointer ${
                  theme === "dark"
                    ? "bg-slate-950/75 text-slate-100 hover:bg-slate-900"
                    : "bg-white/88 text-slate-900 hover:bg-white"
                }`}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle"
                  style={{ backgroundColor: lbl.accentHex }}
                />
                {t.chapters[lbl.id]?.shortLabel ?? lbl.label}
                {isHovered && (
                  <span className="ml-1.5 opacity-70 hidden sm:inline">· Inspect</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);
