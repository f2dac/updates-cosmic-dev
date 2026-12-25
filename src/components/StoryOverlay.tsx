import { ArrowDown, Compass, Rocket, ShieldCheck, ExternalLink, Play, Square } from "lucide-react";
import { PROFILE, STORY_CHAPTERS, type SectorId } from "../data/profile.ts";
import { TRANSLATIONS, type LangCode } from "../data/i18n.ts";

interface StoryOverlayProps {
  lang: LangCode;
  autoPlay: boolean;
  onToggleAutoPlay: () => void;
  onSelectSector: (sectorId: SectorId) => void;
  onOrbitHere: (sectorId: SectorId) => void;
  onStartPilot: () => void;
  onStartOrbit: () => void;
  onJumpToDossier: () => void;
}

export function StoryOverlay({
  lang,
  autoPlay,
  onToggleAutoPlay,
  onSelectSector,
  onOrbitHere,
  onStartPilot,
  onStartOrbit,
  onJumpToDossier,
}: StoryOverlayProps) {
  const t = TRANSLATIONS[lang];
  return (
    <div className="relative z-20 pointer-events-none">
      {/* Chapter 0: Hero Stage */}
      <section
        id="chapter-core"
        className="min-h-dvh flex flex-col justify-center relative px-3.5 sm:px-6 lg:px-8 pt-20 pb-24 sm:pt-24 sm:pb-24 lg:pt-24 lg:pb-16 max-w-7xl mx-auto"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 lg:gap-8 items-center">
          {/* Editorial headline & CTAs inside a translucent frosted scrim for guaranteed Dark/Light contrast */}
          <div className="lg:col-span-7 pointer-events-auto order-2 lg:order-1 glass-panel rounded-3xl p-4 sm:p-6 lg:p-8 space-y-3.5 sm:space-y-4.5 shadow-2xl">
            <div className="inline-flex items-center gap-2.5 sm:gap-3 surface-card pl-1.5 pr-3.5 sm:pr-4 py-1.5 rounded-full max-w-full">
              <img
                src={PROFILE.auroraLogoCircle}
                alt="Aurora Design PCL"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover ring-2 ring-orange-400/60 shrink-0"
              />
              <div className="text-left leading-tight min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold truncate">
                  {t.hero.role}
                </p>
                <p className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  {t.hero.division} · Aurora Design PCL
                </p>
              </div>
            </div>

            <h1 className="font-display text-[clamp(1.85rem,4.6vw,4.1rem)] leading-[1.05] tracking-tight text-slate-900 dark:text-white">
              {t.hero.headline}
            </h1>

            <p className="text-xs sm:text-sm lg:text-base max-w-xl leading-relaxed text-slate-700 dark:text-slate-200">
              {t.hero.subheadline}
            </p>

            {/* Quick metrics bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5">
              {PROFILE.metrics.map((m, idx) => (
                <div key={m.label} className="surface-card rounded-2xl px-2.5 py-2 sm:px-3 sm:py-2.5">
                  <div className="font-mono text-base sm:text-xl font-bold text-cyan-700 dark:text-cyan-400">
                    {m.value}
                  </div>
                  <div className="text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                    {t.hero.metrics[idx] ?? m.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("chapter-aurora");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold text-xs sm:text-sm hover:bg-cyan-700 dark:hover:bg-cyan-200 transition-colors cursor-pointer shadow-md min-h-[38px]"
              >
                {t.hero.exploreStory}
                <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleAutoPlay}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-2.5 rounded-full font-semibold text-xs sm:text-sm transition-all cursor-pointer min-h-[38px] ${
                  autoPlay
                    ? "bg-rose-500 text-white shadow-[0_0_18px_rgba(244,63,94,0.45)] hover:bg-rose-600"
                    : "surface-card hover:border-cyan-500/60"
                }`}
              >
                {autoPlay ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-700 dark:text-cyan-400" />
                )}
                {autoPlay ? t.hud.pauseStory : t.hud.autoPlay}
              </button>
              <button
                type="button"
                onClick={onStartOrbit}
                className="surface-card inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-2.5 rounded-full font-medium text-xs sm:text-sm hover:border-cyan-500/60 transition-colors cursor-pointer min-h-[38px]"
              >
                <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-700 dark:text-cyan-400" />
                {t.hero.spin360}
              </button>
              <button
                type="button"
                onClick={onStartPilot}
                className="surface-card inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-2.5 rounded-full font-medium text-xs sm:text-sm hover:border-violet-500/60 transition-colors cursor-pointer min-h-[38px]"
              >
                <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-700 dark:text-violet-400" />
                {t.hero.pilotShip}
              </button>
              <button
                type="button"
                onClick={onJumpToDossier}
                className="surface-card inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-2.5 rounded-full font-medium text-xs sm:text-sm hover:border-emerald-500/60 transition-colors cursor-pointer min-h-[38px]"
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 dark:text-emerald-400" />
                {t.hero.aisecCerts}
              </button>
            </div>
          </div>

          {/* Cutout portrait framed against the live 3D Cosmic Portal */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end order-1 lg:order-2">
            <div className="relative w-44 sm:w-64 md:w-72 lg:w-[380px] aspect-[4/5] flex items-end justify-center">
              <div
                className="absolute inset-x-4 bottom-6 top-8 rounded-full blur-3xl opacity-45"
                style={{
                  background:
                    "radial-gradient(circle, rgba(167,139,250,0.65) 0%, rgba(34,211,238,0.4) 55%, transparent 78%)",
                }}
              />
              <img
                src={PROFILE.portrait}
                alt="Pirapat Thananopparit portrait"
                className="relative z-10 w-full h-full object-contain object-bottom hero-portrait-mask drop-shadow-[0_18px_40px_rgba(0,0,0,0.55)] animate-float-slow"
              />
              <button
                type="button"
                onClick={() => onSelectSector("core")}
                className="pointer-events-auto absolute -bottom-1 sm:bottom-2 left-1/2 -translate-x-1/2 z-20 glass-panel px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono tracking-wide whitespace-nowrap hover:border-cyan-500/60 transition-colors cursor-pointer flex items-center gap-1.5 max-w-[90vw]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">{PROFILE.name} · {t.hero.openBio}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Chapters 1–6: Cinematic Scroll Story Beats */}
      {STORY_CHAPTERS.slice(1).map((chapter) => {
        const isRight = chapter.align === "right";
        const ct = t.chapters[chapter.id];
        return (
          <section
            key={chapter.id}
            id={`chapter-${chapter.id}`}
            className="min-h-[95dvh] sm:min-h-[110vh] flex items-center px-4 sm:px-6 lg:px-8 py-16 sm:py-24 max-w-7xl mx-auto"
          >
            <div
              className={`w-full flex ${isRight ? "justify-center lg:justify-end" : "justify-center lg:justify-start"}`}
            >
              <article className="pointer-events-auto glass-panel-strong rounded-3xl p-5 sm:p-8 w-full max-w-lg shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 sm:mb-4">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono uppercase tracking-wider border"
                    style={{
                      borderColor: `${chapter.accentHex}66`,
                      color: chapter.accentHex,
                      backgroundColor: `${chapter.accentHex}18`,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: chapter.accentHex }}
                    />
                    {ct.tag}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-mono opacity-75">
                    {ct.metricBadge}
                  </span>
                </div>

                <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.5rem)] leading-tight tracking-tight">
                  {ct.headline}
                </h2>
                <p className="mt-3 sm:mt-4 text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">
                  {ct.copy}
                </p>

                <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectSector(chapter.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-slate-950 transition-transform hover:scale-[1.02] cursor-pointer min-h-[38px]"
                    style={{ backgroundColor: chapter.accentHex }}
                  >
                    {t.story.inspectSector}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOrbitHere(chapter.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-panel text-xs font-medium hover:border-cyan-500/50 transition-colors cursor-pointer min-h-[38px]"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {t.story.orbitHere}
                  </button>
                </div>
              </article>
            </div>
          </section>
        );
      })}
    </div>
  );
}
