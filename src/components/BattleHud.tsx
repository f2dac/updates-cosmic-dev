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
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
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
  onFireHold,
  onVirtualInput,
}: BattleHudProps) {
  if (battle.phase === "idle") return null;

  const hpPct = Math.max(0, Math.min(100, (battle.playerHp / battle.playerMaxHp) * 100));
  const bossPct = battle.bossMaxHp
    ? Math.max(0, Math.min(100, (battle.bossHp / battle.bossMaxHp) * 100))
    : 0;

  const bindHold = (field: keyof VirtualFlightInput, value: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualInput({ [field]: value });
    },
    onPointerUp: () => onVirtualInput({ [field]: 0 }),
    onPointerLeave: () => onVirtualInput({ [field]: 0 }),
    onPointerCancel: () => onVirtualInput({ [field]: 0 }),
  });

  // 1. Planet-Entry Cutscene Letterbox Overlay
  if (battle.phase === "cutscene") {
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between">
        <div className="bg-black/92 h-[14vh] sm:h-[16vh] w-full flex items-end justify-between px-4 sm:px-8 pb-3">
          <div className="font-mono text-[10px] sm:text-xs tracking-[0.26em] text-cyan-400 uppercase">
            ENTERING ORBITAL SECTOR · {DIFFICULTY_CONFIGS[battle.difficulty].label}
          </div>
          <button
            type="button"
            onClick={onSkipCutscene}
            className="pointer-events-auto glass-panel px-3 py-1 rounded-full text-[11px] font-mono text-white inline-flex items-center gap-1 hover:border-cyan-400 cursor-pointer"
          >
            Skip Cutscene <FastForward className="w-3 h-3" />
          </button>
        </div>

        <div className="text-center px-4">
          <p className="font-mono text-xs sm:text-sm tracking-[0.28em] uppercase text-amber-300">
            ⚠ EXTRA CELESTIALS DETECTED
          </p>
          <h2 className="font-display text-3xl sm:text-6xl text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] mt-1">
            {battle.planetName}
          </h2>
          <p className="font-mono text-xs sm:text-sm mt-2" style={{ color: battle.bossAccent }}>
            SECTOR BOSS: {battle.bossName}
          </p>
        </div>

        <div className="bg-black/92 h-[14vh] sm:h-[16vh] w-full flex items-start justify-center pt-4 px-6">
          <div className="w-full max-w-md space-y-1.5">
            <div className="h-1 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.round(battle.cutsceneProgress * 100)}%` }}
              />
            </div>
            <p className="text-center font-mono text-[10px] tracking-widest text-slate-400">
              WEAPONS ONLINE · SPACE / CLICK / FIRE TO ENGAGE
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
          </div>
        </div>

        {/* Center Boss HP Bar */}
        {battle.bossActive && battle.phase === "fighting" && (
          <div className="pointer-events-auto glass-panel-strong rounded-2xl px-4 py-2 w-full sm:w-80 border border-rose-500/60 shadow-[0_0_24px_rgba(244,63,94,0.35)] order-3 sm:order-2">
            <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono text-rose-300 font-bold mb-1">
              <span className="inline-flex items-center gap-1 truncate">
                <Skull className="w-3.5 h-3.5 shrink-0" />
                {battle.bossName}
              </span>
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
            onClick={onToggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="glass-panel-strong w-9 h-9 rounded-full flex items-center justify-center hover:border-cyan-400 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          </button>

          <button
            type="button"
            onClick={onOpenScoreboard}
            aria-label="Open scoreboard"
            className="glass-panel-strong w-9 h-9 rounded-full flex items-center justify-center hover:border-amber-400 cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Exit battle"
            className="glass-panel-strong w-9 h-9 rounded-full flex items-center justify-center hover:border-rose-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Controls: D-Pad + FIRE button */}
      {battle.phase === "fighting" && (
        <div className="fixed bottom-14 sm:bottom-16 left-0 right-0 px-3 sm:px-6 flex items-end justify-between pointer-events-none">
          {/* Touch D-Pad (shown on mobile/tablet) */}
          <div className="lg:hidden pointer-events-auto glass-panel rounded-2xl p-1.5 grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              aria-label="Thrust forward"
              {...bindHold("forward", 1)}
              className="w-10 h-10 rounded-xl bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Turn left"
              {...bindHold("turn", 1)}
              className="w-10 h-10 rounded-xl bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Reverse"
              {...bindHold("forward", -1)}
              className="w-10 h-10 rounded-xl bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Turn right"
              {...bindHold("turn", -1)}
              className="w-10 h-10 rounded-xl bg-white/10 active:bg-cyan-400 active:text-slate-950 flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="hidden lg:block glass-panel rounded-full px-4 py-1.5 text-[11px] font-mono opacity-85">
            <strong className="text-cyan-400">WASD:</strong> Fly ·{" "}
            <strong className="text-cyan-400">Q/E:</strong> Alt ·{" "}
            <strong className="text-rose-400">SPACE / F / CLICK:</strong> Fire
          </div>

          {/* Big Glowing FIRE Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onFireHold(true);
            }}
            onPointerUp={() => onFireHold(false)}
            onPointerLeave={() => onFireHold(false)}
            onPointerCancel={() => onFireHold(false)}
            className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 text-white font-mono font-bold text-xs sm:text-sm shadow-[0_0_28px_rgba(244,63,94,0.65)] active:scale-95 transition-transform flex flex-col items-center justify-center gap-0.5 border-2 border-white/40 cursor-pointer"
          >
            <Flame className="w-5 h-5" />
            FIRE
          </button>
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
              {battle.phase === "victory" ? "SECTOR SECURED" : "HULL BREACHED"}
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
                  {battle.bossesDefeated}
                </div>
                <div className="text-[10px] opacity-70">BOSSES</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenScoreboard}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-amber-300 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                Save to Scoreboard
              </button>
              <button
                type="button"
                onClick={() => onRestart(battle.difficulty)}
                className="surface-card inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full font-medium text-xs sm:text-sm hover:border-cyan-400 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="surface-card px-4 py-2.5 rounded-full text-xs sm:text-sm hover:border-white/30 cursor-pointer"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
