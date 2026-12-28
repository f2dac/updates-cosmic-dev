import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { CosmicCanvas, type CosmicCanvasHandle } from "./components/CosmicCanvas.tsx";
import { Preloader } from "./components/Preloader.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { StoryOverlay } from "./components/StoryOverlay.tsx";
import { BottomHud } from "./components/BottomHud.tsx";
import { SectorModal } from "./components/SectorModal.tsx";
import { PortfolioDossier } from "./components/PortfolioDossier.tsx";
import { BattleHud } from "./components/BattleHud.tsx";
import { ScoreboardModal } from "./components/ScoreboardModal.tsx";
import type {
  CameraMode,
  PilotTelemetry,
  VirtualFlightInput,
} from "./engine/cosmicEngine.ts";
import type { BattleState, Difficulty } from "./engine/battleEngine.ts";
import { cosmicAudio, type AudioSettings } from "./engine/cosmicAudio.ts";
import { COSMIC_BODIES, type SectorId } from "./data/profile.ts";
import { LANGUAGES, TRANSLATIONS, type LangCode } from "./data/i18n.ts";

export default function App() {
  const [mode, setMode] = useState<CameraMode>("story");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [lang, setLang] = useState<LangCode>(() => {
    try {
      const saved = window.localStorage.getItem("thecosmic_lang") as LangCode | null;
      if (saved && LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // Ignore storage restrictions
    }
    return "en";
  });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState<SectorId>("core");
  const [activeModal, setActiveModal] = useState<SectorId | null>(null);
  const [focusedBody, setFocusedBody] = useState<SectorId | "center" | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [telemetry, setTelemetry] = useState<PilotTelemetry | null>(null);
  const [engineReady, setEngineReady] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [virtualInput, setVirtualInput] = useState<VirtualFlightInput>({
    forward: 0,
    turn: 0,
    vertical: 0,
  });
  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [pendingScore, setPendingScore] = useState<BattleState | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    cosmicAudio.getSettings()
  );

  // Unlock Web Audio API on first gesture and sync audio settings
  useEffect(() => {
    cosmicAudio.attachUnlockListeners();
    return cosmicAudio.subscribe((s) => setAudioSettings(s));
  }, []);

  // Global delegated UX/UI micro-interaction sounds
  useEffect(() => {
    const onPointerOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.(
        'button, a, [role="button"]'
      ) as HTMLElement | null;
      if (!target || target.dataset.sfx === "none") return;
      if (e.relatedTarget && target.contains(e.relatedTarget as Node)) return;
      cosmicAudio.playUiHover();
    };
    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.(
        'button, a, [role="button"]'
      ) as HTMLElement | null;
      if (!target || target.dataset.sfx === "none") return;
      cosmicAudio.playUiClick();
    };
    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("click", onClick, { passive: true });
    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const canvasRef = useRef<CosmicCanvasHandle>(null);
  const storyTrackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const battleActiveRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    const meta = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[1];
    document.documentElement.lang = meta.htmlLang;
    try {
      window.localStorage.setItem("thecosmic_lang", lang);
    } catch {
      // Ignore storage restrictions
    }
  }, [lang]);

  // Lenis smooth scroll active exclusively in Story mode
  useEffect(() => {
    if (mode !== "story") {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const onScroll = () => {
      const track = storyTrackRef.current;
      if (!track) return;
      const trackHeight = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = window.scrollY / trackHeight;
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(clamped);

      const idx = Math.min(
        COSMIC_BODIES.length - 1,
        Math.round(clamped * (COSMIC_BODIES.length - 1))
      );
      setActiveChapter(COSMIC_BODIES[idx].id);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [mode]);

  // Pressing WASD outside an input activates 3rd-person Pilot flight (never exits Battle!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (battleActiveRef.current || mode === "pilot" || mode === "battle") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(e.code)) {
        setMode("pilot");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  // Persistent Autopilot Storytelling: pauses during active battle mode
  useEffect(() => {
    if (!autoPlay || mode === "battle") return;

    let rafId = 0;
    let lastTime = performance.now();
    const durationSec = 35;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (mode === "story") {
        const track = storyTrackRef.current;
        if (track && !activeModal) {
          const maxStoryY = Math.max(1, track.offsetHeight - window.innerHeight);
          const speedPxPerSec = maxStoryY / durationSec;
          const nextY = window.scrollY + speedPxPerSec * dt;
          const wrappedY = nextY >= maxStoryY ? 0 : nextY;

          if (lenisRef.current) {
            lenisRef.current.scrollTo(wrappedY, { immediate: true });
          } else {
            window.scrollTo(0, wrappedY);
          }
        }
      } else {
        setScrollProgress((prev) => {
          const next = (prev + dt / durationSec) % 1;
          const idx = Math.min(
            COSMIC_BODIES.length - 1,
            Math.round(next * (COSMIC_BODIES.length - 1))
          );
          setActiveChapter(COSMIC_BODIES[idx].id);
          return next;
        });
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay, mode, activeModal]);

  const handleToggleAutoPlay = useCallback(() => {
    cosmicAudio.playUiModeSwitch();
    setAutoPlay((prev) => !prev);
  }, []);

  const handleLaunchBattle = useCallback(
    (planetId: SectorId, difficulty: Difficulty) => {
      battleActiveRef.current = true;
      (document.activeElement as HTMLElement | null)?.blur?.();
      setActiveModal(null);
      setScoreboardOpen(false);
      cosmicAudio.unlock();
      cosmicAudio.playUiModeSwitch();
      setMode("battle");
      setPendingScore(null);
      canvasRef.current?.startPlanetBattle(planetId, difficulty);
    },
    []
  );

  const handleNextSectorBattle = useCallback(() => {
    if (!battleState?.nextSectorId) return;
    battleActiveRef.current = true;
    (document.activeElement as HTMLElement | null)?.blur?.();
    cosmicAudio.playUiModeSwitch();
    setPendingScore(null);
    canvasRef.current?.startPlanetBattle(battleState.nextSectorId, battleState.difficulty, {
      score: battleState.score,
      kills: battleState.kills,
      bossesDefeated: battleState.bossesDefeated,
      clearedSectors: battleState.clearedSectors,
      playerHp: battleState.playerHp,
      weaponLevel: battleState.weaponLevel,
      barrierCooldown: battleState.barrierCooldown,
    });
  }, [battleState]);

  const handleStayHere = useCallback(() => {
    setBattleState((prev) => (prev ? { ...prev, phase: "fighting", bossActive: false } : prev));
  }, []);

  const handleExitBattle = useCallback(() => {
    battleActiveRef.current = false;
    cosmicAudio.playUiModeSwitch();
    canvasRef.current?.exitBattle();
    setBattleState(null);
    setMode("pilot");
  }, []);

  const handleToggleMute = useCallback(() => {
    cosmicAudio.setMuted(!cosmicAudio.getSettings().muted);
  }, []);

  const handleOpenSector = useCallback((id: SectorId) => {
    cosmicAudio.playUiModalOpen();
    setActiveModal(id);
  }, []);

  const handleCloseSector = useCallback(() => {
    cosmicAudio.playUiModalClose();
    setActiveModal(null);
  }, []);

  const handleOpenScoreboard = useCallback(() => {
    cosmicAudio.playUiModalOpen();
    setScoreboardOpen(true);
  }, []);

  const handleCloseScoreboard = useCallback(() => {
    cosmicAudio.playUiModalClose();
    setScoreboardOpen(false);
  }, []);

  const handleFocusBody = useCallback((id: SectorId | "center") => {
    setFocusedBody(id);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleVirtualInput = useCallback((patch: Partial<VirtualFlightInput>) => {
    setVirtualInput((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleJumpChapter = useCallback((id: SectorId) => {
    setMode("story");
    window.setTimeout(() => {
      const el = document.getElementById(`chapter-${id}`);
      el?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }, []);

  const handleSkipToDossier = useCallback(() => {
    setMode("story");
    window.setTimeout(() => {
      const el = document.getElementById("dossier");
      el?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }, []);

  const handleJumpToSection = useCallback(
    (target: SectorId | "dossier" | "contact") => {
      if (target === "dossier") {
        handleSkipToDossier();
      } else if (target === "contact") {
        setMode("story");
        window.setTimeout(() => {
          document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
        }, 60);
      } else {
        handleJumpChapter(target);
      }
    },
    [handleJumpChapter, handleSkipToDossier]
  );

  return (
    <div className="relative min-h-dvh">
      <Preloader ready={engineReady} />

      <CosmicCanvas
        ref={canvasRef}
        mode={mode}
        lang={lang}
        autoPlay={autoPlay}
        activeChapter={activeChapter}
        scrollProgress={scrollProgress}
        theme={theme}
        focusedBody={focusedBody}
        focusTrigger={focusTrigger}
        virtualInput={virtualInput}
        onSelectSector={handleOpenSector}
        onTelemetry={(t) => setTelemetry(t)}
        onBattleState={(s) => {
          setBattleState(s);
          if (s.phase === "victory" || s.phase === "gameover") {
            setPendingScore(s);
          }
        }}
        onReady={() => setEngineReady(true)}
      />

      <Navbar
        mode={mode}
        theme={theme}
        lang={lang}
        audioSettings={audioSettings}
        battleLocked={mode === "battle"}
        battleSectorName={battleState?.planetName}
        onLangChange={setLang}
        onModeChange={(nextMode) => {
          if (battleActiveRef.current) return;
          if (nextMode !== mode) cosmicAudio.playUiModeSwitch();
          setMode(nextMode);
          if (nextMode === "orbit") {
            handleFocusBody("center");
          }
        }}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        onJumpToSection={(target) => {
          if (battleActiveRef.current) return;
          handleJumpToSection(target);
        }}
      />

      {/* Compact live chapter banner when Autopilot Storytelling runs in 360° Orbit or Pilot perspective */}
      {autoPlay && mode !== "story" && mode !== "battle" && (() => {
        const ct = TRANSLATIONS[lang].chapters[activeChapter];
        const meta = COSMIC_BODIES.find((b) => b.id === activeChapter) ?? COSMIC_BODIES[0];
        return (
          <div className="fixed top-14 sm:top-18 left-0 right-0 z-30 px-3 sm:px-6 pointer-events-none flex justify-center">
            <div
              className="pointer-events-auto glass-panel-strong rounded-full px-3.5 sm:px-5 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-3 shadow-xl max-w-[94vw]"
              style={{ borderColor: `${meta.accentHex}66` }}
            >
              <span
                className="w-2 h-2 rounded-full animate-pulse shrink-0"
                style={{ backgroundColor: meta.accentHex }}
              />
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-wider shrink-0" style={{ color: meta.accentHex }}>
                {ct.shortLabel}
              </span>
              <span className="text-[11px] sm:text-xs truncate opacity-90 hidden min-[420px]:inline">
                {ct.headline}
              </span>
              <button
                type="button"
                onClick={() => handleOpenSector(activeChapter)}
                className="text-[10px] sm:text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-900/10 dark:bg-white/15 hover:opacity-80 cursor-pointer shrink-0"
              >
                {TRANSLATIONS[lang].hero.openBio}
              </button>
            </div>
          </div>
        );
      })()}

      {mode === "story" && (
        <main>
          <div ref={storyTrackRef}>
            <StoryOverlay
              lang={lang}
              autoPlay={autoPlay}
              onToggleAutoPlay={handleToggleAutoPlay}
              onSelectSector={handleOpenSector}
              onOrbitHere={(id) => {
                cosmicAudio.playUiModeSwitch();
                setMode("orbit");
                handleFocusBody(id);
              }}
              onStartPilot={() => {
                cosmicAudio.playUiModeSwitch();
                setMode("pilot");
              }}
              onStartOrbit={() => {
                cosmicAudio.playUiModeSwitch();
                setMode("orbit");
                handleFocusBody("center");
              }}
              onJumpToDossier={handleSkipToDossier}
            />
          </div>

          <PortfolioDossier lang={lang} />
        </main>
      )}

      {mode !== "battle" && (
        <BottomHud
          mode={mode}
          lang={lang}
          autoPlay={autoPlay}
          onToggleAutoPlay={handleToggleAutoPlay}
          activeChapter={activeChapter}
          telemetry={telemetry}
          onJumpChapter={handleJumpChapter}
          onSkipToDossier={handleSkipToDossier}
          onFocusBody={handleFocusBody}
          onSelectSector={handleOpenSector}
          onVirtualInput={handleVirtualInput}
          onOpenScoreboard={handleOpenScoreboard}
          onQuickBattle={(planetId) => handleLaunchBattle(planetId, "medium")}
        />
      )}

      {mode === "battle" && battleState && (
        <BattleHud
          battle={battleState}
          muted={audioSettings.muted}
          onToggleMute={handleToggleMute}
          onSkipCutscene={() => canvasRef.current?.skipCutscene()}
          onExit={handleExitBattle}
          onOpenScoreboard={handleOpenScoreboard}
          onRestart={(diff) => handleLaunchBattle(battleState.planetId, diff)}
          onNextSector={handleNextSectorBattle}
          onStayHere={handleStayHere}
          onFireHold={(active) => canvasRef.current?.setBattleFiring(active)}
          onVirtualInput={handleVirtualInput}
        />
      )}

      <SectorModal
        lang={lang}
        sectorId={activeModal}
        onClose={handleCloseSector}
        onLaunchBattle={handleLaunchBattle}
      />

      <ScoreboardModal
        open={scoreboardOpen}
        pendingBattle={pendingScore}
        onClose={handleCloseScoreboard}
        onClearPending={() => setPendingScore(null)}
      />
    </div>
  );
}
