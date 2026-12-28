import { useEffect, useState, type FormEvent } from "react";
import { Trophy, X, Shield, Save, CheckCircle2 } from "lucide-react";
import type { BattleState, Difficulty } from "../engine/battleEngine.ts";
import { cosmicAudio } from "../engine/cosmicAudio.ts";

export interface ScoreEntry {
  id: string;
  name: string;
  score: number;
  planetId: string;
  planetName: string;
  difficulty: Difficulty;
  kills: number;
  bossesDefeated: number;
  wave: number;
  createdAt: string;
}

const STORAGE_KEY = "thecosmic_scoreboard_v1";

const DEFAULT_SCORES: ScoreEntry[] = [
  {
    id: "seed-1",
    name: "COMMANDER PIRAPAT",
    score: 12450,
    planetId: "security",
    planetName: "AI Security",
    difficulty: "hard",
    kills: 24,
    bossesDefeated: 2,
    wave: 3,
    createdAt: "2026-12-25T10:00:00.000Z",
  },
  {
    id: "seed-2",
    name: "AURORA ACE",
    score: 7600,
    planetId: "aurora",
    planetName: "Aurora PCL",
    difficulty: "medium",
    kills: 15,
    bossesDefeated: 1,
    wave: 2,
    createdAt: "2026-12-25T09:30:00.000Z",
  },
  {
    id: "seed-3",
    name: "COSMIC ROOKIE",
    score: 3400,
    planetId: "projects",
    planetName: "Projects",
    difficulty: "easy",
    kills: 9,
    bossesDefeated: 1,
    wave: 2,
    createdAt: "2026-12-25T09:00:00.000Z",
  },
];

function loadLocalScores(): ScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SCORES;
    const parsed = JSON.parse(raw) as ScoreEntry[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SCORES;
  } catch {
    return DEFAULT_SCORES;
  }
}

function saveLocalScores(scores: ScoreEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scores.slice(0, 25)));
  } catch {
    // Ignore storage quota errors
  }
}

interface ScoreboardModalProps {
  open: boolean;
  pendingBattle: BattleState | null;
  onClose: () => void;
  onClearPending?: () => void;
}

export function ScoreboardModal({
  open,
  pendingBattle,
  onClose,
  onClearPending,
}: ScoreboardModalProps) {
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadLocalScores());
  const [filter, setFilter] = useState<"all" | Difficulty>("all");
  const [pilotName, setPilotName] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSavedNotice(false);
    fetch("./api/scores")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.scores && Array.isArray(data.scores) && data.scores.length > 0) {
          const merged = [...data.scores, ...loadLocalScores()];
          const dedup = Array.from(new Map(merged.map((s) => [s.id, s])).values()).sort(
            (a, b) => b.score - a.score
          );
          setScores(dedup.slice(0, 25));
        }
      })
      .catch(() => {
        // Static hosting fallback uses localStorage
      });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = pilotName.trim().toUpperCase().slice(0, 28);
    if (!cleanName || !pendingBattle) return;

    const entry: ScoreEntry = {
      id: `SCR-${Date.now().toString(36).toUpperCase()}`,
      name: cleanName,
      score: pendingBattle.score,
      planetId: pendingBattle.planetId,
      planetName: pendingBattle.planetName,
      difficulty: pendingBattle.difficulty,
      kills: pendingBattle.kills,
      bossesDefeated: pendingBattle.bossesDefeated,
      wave: pendingBattle.wave,
      createdAt: new Date().toISOString(),
    };

    const next = [entry, ...scores].sort((a, b) => b.score - a.score).slice(0, 25);
    setScores(next);
    saveLocalScores(next);
    setPilotName("");
    setSavedNotice(true);
    cosmicAudio.playUiSuccess();
    onClearPending?.();

    try {
      await fetch("./api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          score: entry.score,
          planetId: entry.planetId,
          planetName: entry.planetName,
          difficulty: entry.difficulty,
          kills: entry.kills,
          bossesDefeated: entry.bossesDefeated,
          wave: entry.wave,
        }),
      });
    } catch {
      // Static GitHub Pages uses localStorage seamlessly
    }
  };

  const visible = scores
    .filter((s) => filter === "all" || s.difficulty === filter)
    .slice(0, 15);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Cosmic Flight Battle Scoreboard"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel-strong w-full max-w-2xl max-h-[86dvh] rounded-3xl flex flex-col overflow-hidden border border-amber-400/45 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="font-display text-2xl leading-tight">
                Cosmic Battle Scoreboard
              </h2>
              <p className="text-[11px] font-mono opacity-70">
                SURVIVAL EXTRA CELESTIALS LEADERBOARD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scoreboard"
            className="p-2 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto cosmic-scroll space-y-5">
          {/* Pilot Name Input to submit pending battle score */}
          {pendingBattle && pendingBattle.score >= 0 && !savedNotice && (
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="font-bold text-amber-300">
                  LOG YOUR SCORE · {pendingBattle.score.toLocaleString()} PTS
                </span>
                <span className="opacity-80">
                  {pendingBattle.planetName} · {pendingBattle.difficulty.toUpperCase()} ·{" "}
                  {pendingBattle.kills} kills
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={pilotName}
                  onChange={(e) => setPilotName(e.target.value)}
                  placeholder="Enter pilot callsign..."
                  maxLength={28}
                  className="surface-card flex-1 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-amber-400 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save Score
                </button>
              </div>
            </form>
          )}

          {savedNotice && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-xs flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Score saved to leaderboard!
            </div>
          )}

          {/* Difficulty Filter */}
          <div className="flex flex-wrap gap-1.5">
            {(["all", "easy", "medium", "hard"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilter(lvl)}
                className={`px-3 py-1 rounded-full text-xs font-mono uppercase cursor-pointer transition-colors ${
                  filter === lvl
                    ? "bg-amber-400 text-slate-950 font-bold"
                    : "surface-card hover:opacity-80"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Ranked Table */}
          <div className="space-y-2">
            {visible.map((entry, idx) => (
              <div
                key={entry.id}
                className={`surface-card rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                  idx === 0 ? "border-amber-400/50" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono font-bold w-6 text-center shrink-0 ${
                      idx === 0
                        ? "text-amber-400"
                        : idx === 1
                          ? "text-slate-300"
                          : idx === 2
                            ? "text-orange-400"
                            : "opacity-60"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{entry.name}</div>
                    <div className="text-[10px] font-mono opacity-70 truncate">
                      {entry.planetName} · {entry.kills} kills · {entry.bossesDefeated} boss
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${
                      entry.difficulty === "hard"
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/35"
                        : entry.difficulty === "medium"
                          ? "bg-amber-500/15 text-amber-300 border-amber-500/35"
                          : "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
                    }`}
                  >
                    <Shield className="w-2.5 h-2.5 inline mr-0.5 -mt-0.5" />
                    {entry.difficulty}
                  </span>
                  <span className="font-mono font-bold text-cyan-400 min-w-[64px] text-right">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
