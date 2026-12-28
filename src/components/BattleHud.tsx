import {
  Crosshair,
  Shield,
  Skull,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Flame,
  FastForward,
  RotateCcw,
} from "lucide-react";
import { AltitudeJoystick, VirtualJoystick } from "./VirtualJoystick.tsx";
import type { BattleState, Difficulty } from "../engine/battleEngine.ts";
import { DIFFICULTY_CONFIGS } from "../engine/battleEngine.ts";
import type { VirtualFlightInput } from "../engine/cosmicEngine.ts";

interface BattleHudProps {
  battle: BattleState;
  muted: boolean;
  onToggleMute: () => void;
  onSkipCutscene: () => void;
  onExit: () => void;
  onOpenScoreboard: () => void;
  onRestart: (difficulty: Difficulty) => void;
  onNextSector: () => void;
  onStayHere: () => void;
  onFireHold: (active: boolean) => void;
  onVirtualInput: (patch: Partial<VirtualFlightInput>) => void;
}

export function BattleHud({
  battle,
  muted,
  onToggleMute,
  onSkipCutscene,
  onExit,
  onOpenScoreboard,
  onRestart,
  onNextSector,
  onStayHere,
  onFireHold,
  onVirtualInput,
}: BattleHudProps) {
  if (battle.phase === "idle") return null;

  const hpPct = Math.max(0, Math.min(100, (battle.playerHp / battle.playerMaxHp) * 100));
  const bossPct = battle.bossMaxHp
    ? Math.max(0, Math.min(100, (battle.bossHp / battle.bossMaxHp) * 100))
    : 0;

  // 1. Wormhole Hyper-Warp Cutscene Letterbox Overlay
  if (battle.phase === "cutscene") {
    const exitFlash =
      battle.cutsceneProgress > 0.72
        ? Math.max(0, Math.sin(((battle.cutsceneProgress - 0.72) / 0.28) * Math.PI))
        : 0;
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between">
        {exitFlash > 0.02 && (
          <div
            className="fixed inset-0 bg-gradient-to-b from-cyan-100 via-white to-cyan-200 pointer-events-none"
            style={{ opacity: exitFlash * 0.78 }}
          />
        )}
        <div className="relative z-10 bg-black/90 h-[14vh] sm:h-[16vh] w-full flex items-end justify-between px-4 sm:px-8 pb-3">
          <div className="font-mono text-[10px] sm:text-xs tracking-[0.22em] text-cyan-400 uppercase truncate">
            WORMHOLE HYPER-WARP · {battle.arenaBiome} · {DIFFICULTY_CONFIGS[battle.difficulty].label}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSkipCutscene();
            }}
            className="pointer-events-auto glass-panel px-3 py-1 rounded-full text-[11px] font-mono text-white inline-flex items-center gap-1 hover:border-cyan-400 cursor-pointer shrink-0"
          >
            Skip Cutscene <FastForward className="w-3 h-3" />
          </button>
        </div>

        <div className="relative z-10 text-center px-4">
          <p className="font-mono text-xs sm:text-sm tracking-[0.26em] uppercase text-amber-300">
            ⚠ {battle.arenaType === "star" ? "SOLAR SURFACE APPROACH" : "PLANET SURFACE APPROACH"} · {battle.arenaWeather}
          </p>
          <h2 className="font-display text-3xl sm:text-6xl text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] mt-1">
            {battle.planetName}
          </h2>
          <p className="font-mono text-xs sm:text-sm mt-2" style={{ color: battle.bossAccent }}>
            SECTOR BOSS: {battle.bossName}
          </p>
          <p className="font-mono text-[10px] sm:text-xs text-slate-300/90 mt-1">
            HOSTILES: {battle.enemySquadLabel}
          </p>
        </div>

        <div className="relative z-10 bg-black/90 h-[14vh] sm:h-[16vh] w-full flex items-start justify-center pt-4 px-6">
          <div className="w-full max-w-md space-y-1.5">
            <div className="h-1 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.round(battle.cutsceneProgress * 100)}%` }}
              />
            </div>
            <p className="text-center font-mono text-[10px] tracking-widest text-slate-400">
              WEAPONS ONLINE · WASD + SPACE/SHIFT TO FLY · LEFT CLICK TO FIRE
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Live Combat HUD
  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Center targeting reticle */}
      {battle.phase === "fighting" && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-12 h-12 flex items-center justify-center opacity-70">
            <Crosshair className="w-10 h-10 text-cyan-300 drop-shadow-[0_0_8px_#22d3ee]" />
          </div>
        </div>
      )}

      {/* Top Combat Bar */}
      <div className="fixed top-14 sm:top-16 left-0 right-0 px-3 sm:px-6 flex flex-wrap items-start justify-between gap-2">
        {/* Shield & Wave */}
        <div className="pointer-events-auto glass-panel-strong rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 min-w-[165px] sm:min-w-[210px] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono">
            <span className="inline-flex items-center gap-1 text-cyan-400 font-semibold">
              <Shield className="w-3.5 h-3.5" />
              {battle.playerHp}/{battle.playerMaxHp}
            </span>
            <span className="uppercase text-amber-300">{battle.difficulty}</span>
          </div>
          <div className="h-2 bg-white/15 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                hpPct > 40 ? "bg-cyan-400" : hpPct > 20 ? "bg-amber-400" : "bg-rose-500"
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono opacity-80">
            <span>WAVE {battle.wave}</span>
            <span>KILLS {battle.kills}</span>
            <span className="text-cyan-300">GUN LV.{battle.weaponLevel}</span>
          </div>
          {(battle.barrierActive || battle.barrierCooldown > 0) && (
            <div className="flex items-center justify-between text-[9px] font-mono">
              {battle.barrierActive ? (
                <span className="text-violet-300 font-semibold">
                  BARRIER {battle.barrierTimeLeft.toFixed(1)}s
                </span>
              ) : (
                <span className="text-slate-400">
                  BARRIER CD {battle.barrierCooldown.toFixed(0)}s
                </span>
              )}
            </div>
          )}
          <div className="text-[9px] font-mono text-cyan-300/80 truncate">
            {battle.arenaBiome} · {battle.arenaWeather}
          </div>
        </div>

        {/* Center Boss HP Bar */}
        {battle.bossActive && battle.phase === "fighting" && (
          <div className="pointer-events-auto glass-panel-strong rounded-2xl px-4 py-2 w-full sm:w-80 border border-rose-500/60 shadow-[0_0_24px_rgba(244,63,94,0.35)] order-3 sm:order-2">
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs font-mono text-rose-300 font-bold mb-1">
              <span className="inline-flex items-center gap-1 truncate">
                <Skull className="w-3.5 h-3.5 shrink-0" />
                {battle.bossName}
              </span>
              {battle.bossPhase === 2 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] animate-pulse shrink-0">
                  PHASE 2
                </span>
              )}
              <span>{Math.round(bossPct)}%</span>
            </div>
            <div className="h-2.5 bg-black/50 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all duration-100"
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Right Score, Combo & Actions */}
        <div className="pointer-events-auto flex items-center gap-1.5 order-2 sm:order-3">
          <div className="glass-panel-strong rounded-2xl px-3 py-2 text-right font-mono">
            <div className="text-sm sm:text-lg font-bold text-cyan-300 leading-none">
              {battle.score.toLocaleString()}
            </div>
            <div className="text-[10px] text-amber-300 mt-0.5">
              COMBO x{battle.combo}
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="glass-panel-strong w-9 h-9 rounded-full flex items-center justify-center hover:border-cyan-400 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onExit();
            }}
            aria-label="Exit battle"
            className="glass-panel-strong w-9 h-9 rounded-full flex items-center justify-center hover:border-rose-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Controls: Analog Flight Joystick + Altitude Stick + FIRE button */}
      {battle.phase === "fighting" && (
        <div className="fixed bottom-4 sm:bottom-8 left-0 right-0 px-3 sm:px-6 safe-bottom flex items-end justify-between pointer-events-none">
          {/* Left Analog 360° Flight Joystick (shown on mobile/tablet) */}
          <div className="lg:hidden">
            <VirtualJoystick onInput={onVirtualInput} size={112} label="Flight joystick" />
          </div>

          <div className="hidden lg:block glass-panel rounded-full px-4 py-1.5 text-[11px] font-mono opacity-85">
            <strong className="text-cyan-400">WASD:</strong> Fly ·{" "}
            <strong className="text-cyan-400">SPACE/SHIFT:</strong> Up/Down ·{" "}
            <strong className="text-rose-400">LEFT CLICK:</strong> Fire ·{" "}
            <strong className="text-violet-400">RIGHT DRAG:</strong> Look
          </div>

          {/* Right cluster: mobile analog altitude joystick + big glowing FIRE button */}
          <div className="pointer-events-auto flex items-end gap-2.5">
            <div className="lg:hidden">
              <AltitudeJoystick onInput={onVirtualInput} height={108} width={46} label="Altitude joystick" />
            </div>

            <button
              type="button"
              data-sfx="none"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onFireHold(true);
              }}
              onPointerUp={() => onFireHold(false)}
              onPointerLeave={() => onFireHold(false)}
              onPointerCancel={() => onFireHold(false)}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 text-white font-mono font-bold text-xs sm:text-sm shadow-[0_0_28px_rgba(244,63,94,0.65)] active:scale-95 transition-transform flex flex-col items-center justify-center gap-0.5 border-2 border-white/40 cursor-pointer select-none touch-none"
            >
              <Flame className="w-5 h-5" />
              FIRE
            </button>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal Card */}
      {(battle.phase === "victory" || battle.phase === "gameover") && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm pointer-events-auto">
          <div className="glass-panel-strong w-full max-w-md rounded-3xl p-6 text-center space-y-5 border border-white/15 shadow-2xl">
            <div className="text-xs font-mono uppercase tracking-[0.24em] text-amber-300">
              {battle.planetName} · {battle.difficulty.toUpperCase()} AI
            </div>
            <h2
              className={`font-display text-4xl ${
                battle.phase === "victory" ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {battle.phase === "victory"
                ? battle.allBossesCleared
                  ? "GALAXY CONQUERED"
                  : "SECTOR SECURED"
                : "HULL BREACHED"}
            </h2>

            <div className="grid grid-cols-3 gap-2 font-mono">
              <div className="surface-card rounded-xl p-2.5">
                <div className="text-lg font-bold text-cyan-400">
                  {battle.score.toLocaleString()}
                </div>
                <div className="text-[10px] opacity-70">SCORE</div>
              </div>
              <div className="surface-card rounded-xl p-2.5">
                <div className="text-lg font-bold text-emerald-400">{battle.kills}</div>
                <div className="text-[10px] opacity-70">KILLS</div>
              </div>
              <div className="surface-card rounded-xl p-2.5">
                <div className="text-lg font-bold text-amber-300">
                  {battle.bossesDefeated}/7
                </div>
                <div className="text-[10px] opacity-70">BOSSES</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {battle.phase === "victory" && battle.allBossesCleared ? (
                <>
                  <button
                    type="button"
                    onClick={onOpenScoreboard}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-amber-300 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={onStayHere}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-cyan-400 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-cyan-300 cursor-pointer"
                  >
                    Stay Here
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="surface-card px-5 py-2.5 rounded-full text-xs sm:text-sm hover:border-white/30 cursor-pointer"
                  >
                    Exit
                  </button>
                </>
              ) : (
                <>
                  {battle.phase === "victory" && battle.nextSectorId && (
                    <button
                      type="button"
                      onClick={onNextSector}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-semibold text-xs sm:text-sm hover:opacity-90 cursor-pointer shadow-lg"
                    >
                      <FastForward className="w-4 h-4" />
                      Next Sector: {battle.nextSectorName}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenScoreboard}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-amber-300 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    Save to Leaderboard
                  </button>
                  <button
                    type="button"
                    onClick={() => onRestart(battle.difficulty)}
                    className="surface-card inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-medium text-xs sm:text-sm hover:border-cyan-400 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {battle.phase === "gameover" ? "Retry" : "New Run"}
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="surface-card px-4 py-2.5 rounded-full text-xs sm:text-sm hover:border-white/30 cursor-pointer"
                  >
                    Exit
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
