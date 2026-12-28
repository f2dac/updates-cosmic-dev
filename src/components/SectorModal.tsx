import { useEffect, useState } from "react";
import {
  X,
  ExternalLink,
  ShieldCheck,
  Award,
  Github,
  Linkedin,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Music,
  Code2,
  Cpu,
  GraduationCap,
  Crosshair,
  Skull,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import {
  PROFILE,
  AISEC_CERTIFICATES,
  TOTAL_AISEC_HOURS,
  ADDITIONAL_CERTIFICATIONS,
  FLAGSHIP_PROJECTS,
  OPENSOURCE_PROJECTS,
  EXPERIENCE_TIMELINE,
  TECH_ARMORY,
  INDUSTRY_CLUSTERS,
  COSMIC_BODIES,
  type SectorId,
} from "../data/profile.ts";
import { TRANSLATIONS, type LangCode } from "../data/i18n.ts";
import { CertGallery3D } from "./CertGallery3D.tsx";
import type { Difficulty } from "../engine/battleEngine.ts";

interface SectorModalProps {
  lang: LangCode;
  sectorId: SectorId | null;
  onClose: () => void;
  onLaunchBattle?: (planetId: SectorId, difficulty: Difficulty) => void;
}

export function SectorModal({ lang, sectorId, onClose, onLaunchBattle }: SectorModalProps) {
  const [armoryFilter, setArmoryFilter] = useState<string>("all");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (!sectorId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sectorId, onClose]);

  if (!sectorId) return null;

  const meta = COSMIC_BODIES.find((b) => b.id === sectorId) ?? COSMIC_BODIES[0];
  const cm = t.chapters[meta.id];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-slate-950/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.label}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel-strong relative w-[calc(100vw-1.25rem)] sm:w-full max-w-4xl max-h-[86dvh] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        style={{ borderColor: `${meta.accentHex}66` }}
      >
        {/* Crisp sticky modal header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-7 py-3.5 sm:py-4 border-b border-slate-900/10 dark:border-white/10 shrink-0">
          <div className="min-w-0">
            <div
              className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.18em] flex items-center gap-2"
              style={{ color: meta.accentHex }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: meta.accentHex }}
              />
              <span className="truncate">{cm.tag}</span>
            </div>
            <h2 className="font-display text-xl sm:text-3xl tracking-tight mt-0.5 leading-snug">
              {cm.label}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
              {cm.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.modal.close}
            className="p-2 rounded-full hover:bg-slate-900/10 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-4 sm:p-6 overflow-y-auto cosmic-scroll space-y-5 sm:space-y-6">
          {/* Wormhole Hyper-Warp Surface Boss Battle Launcher (Sun + all 6 planets) */}
          {onLaunchBattle && meta.bossName && (
            <div className="rounded-2xl border border-rose-500/35 bg-gradient-to-r from-rose-500/12 via-orange-500/10 to-slate-900/20 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Skull className="w-6 h-6 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-rose-400">
                    {sectorId === "core" ? "Star Surface Boss Arena" : "Planet Surface Boss Arena"} · Hyper-Warp
                  </div>
                  <div className="font-semibold text-xs sm:text-sm truncate">
                    {meta.bossName}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-full surface-card p-0.5 text-[10px] font-mono">
                  {(["easy", "medium", "hard"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`px-2.5 py-1 rounded-full uppercase cursor-pointer transition-colors ${
                        difficulty === lvl
                          ? lvl === "hard"
                            ? "bg-rose-500 text-white font-bold"
                            : lvl === "medium"
                              ? "bg-amber-400 text-slate-950 font-bold"
                              : "bg-emerald-400 text-slate-950 font-bold"
                          : "opacity-75 hover:opacity-100"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLaunchBattle(sectorId, difficulty);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer shadow-lg"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Enter Battle
                </button>
              </div>
            </div>
          )}

          {sectorId === "core" && (
            <>
              <div className="flex flex-col sm:flex-row gap-5 items-center">
                <img
                  src={PROFILE.portrait}
                  alt={PROFILE.name}
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover object-top bg-gradient-to-br from-slate-800 to-slate-950 border border-slate-900/15 dark:border-white/15 shrink-0"
                />
                <div className="space-y-3 text-center sm:text-left">
                  <img
                    src={PROFILE.auroraLogoWide}
                    alt="Aurora Design PCL"
                    className="h-9 sm:h-11 w-auto rounded-lg bg-white px-2.5 py-1 mx-auto sm:mx-0 shadow-sm border border-slate-200"
                  />
                  <p className="text-xs sm:text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-200">
                    {t.dossier.summary}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {PROFILE.metrics.map((m) => (
                  <div key={m.label} className="surface-card rounded-2xl p-3 sm:p-3.5 text-center">
                    <div className="font-mono text-xl sm:text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                      {m.value}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <GraduationCap className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm">{PROFILE.education.institution}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      {PROFILE.education.degree}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                      {PROFILE.education.period}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35 text-xs hover:bg-cyan-500/25"
                  >
                    <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                  </a>
                  <a
                    href={PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="surface-card inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs hover:opacity-80"
                  >
                    <Github className="w-3.5 h-3.5" /> GitHub
                  </a>
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="surface-card inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs hover:opacity-80"
                  >
                    <Mail className="w-3.5 h-3.5" /> Email
                  </a>
                </div>
              </div>
            </>
          )}

          {sectorId === "aurora" && (
            <>
              <div className="rounded-2xl border border-orange-500/35 bg-orange-500/10 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={PROFILE.auroraLogoCircle}
                      alt="Aurora Design PCL"
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full ring-2 ring-orange-400/70 shrink-0"
                    />
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-orange-700 dark:text-orange-300">
                        {t.modal.currentRole}
                      </div>
                      <h3 className="font-semibold text-base sm:text-lg">
                        Aurora Design Public Company Limited
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                        AI Transformation Manager · Dec 2026 – Present
                      </p>
                    </div>
                  </div>
                  <img
                    src={PROFILE.auroraLogoWide}
                    alt="Aurora wide logo"
                    className="h-9 sm:h-10 w-auto rounded-lg bg-white px-2 py-1 self-start sm:self-center shadow-sm border border-slate-200"
                  />
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 list-disc list-inside">
                  {EXPERIENCE_TIMELINE[0].highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                {EXPERIENCE_TIMELINE.filter((e) =>
                  ["innovation-link", "ai-machine", "egat", "set", "scb"].includes(e.id)
                ).map((role) => (
                  <div key={role.id} className="surface-card rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-orange-700 dark:text-orange-300 font-semibold">
                        {role.shortName}
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {role.period}
                      </span>
                    </div>
                    <h4 className="font-semibold text-sm">{role.role}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {role.summary}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {sectorId === "projects" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {FLAGSHIP_PROJECTS.map((proj) => (
                <div
                  key={proj.id}
                  className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-cyan-500/50 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                        {proj.category}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {proj.highlight}
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg">{proj.title}</h3>
                    <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
                      {proj.tagline}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {proj.description}
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {proj.stack.map((s) => (
                        <span
                          key={s}
                          className="surface-card px-2 py-0.5 rounded-md text-[11px] font-mono"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline"
                      >
                        <Github className="w-3.5 h-3.5" /> View repository
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {sectorId === "security" && (
            <>
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm">
                      {AISEC_CERTIFICATES.length} Verified AISEC University Credentials
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-200">
                      Issued by AI Security University (Dan Barahona) · {TOTAL_AISEC_HOURS} training hours total
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PROFILE.topSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 border border-emerald-500/35"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <CertGallery3D compact verifyLabel={t.modal.verifyAtAisec} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {AISEC_CERTIFICATES.map((cert) => (
                  <div
                    key={cert.id}
                    className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-emerald-500/50 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <img
                        src={cert.imageUrl}
                        alt={cert.title}
                        loading="lazy"
                        className="w-full aspect-[4/3] object-cover rounded-xl border border-slate-900/10 dark:border-white/10 bg-white"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          {cert.badgeLabel}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {cert.trainingHours} hrs
                        </span>
                      </div>
                      <h4 className="font-semibold text-sm sm:text-base">{cert.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Completed {cert.completedDate} · {cert.issuer}
                      </p>
                      <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 break-all">
                        ID: {cert.uuid}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href={cert.pdfUrl}
                        download
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-300"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        PDF
                      </a>
                      <a
                        href={cert.imageUrl}
                        download
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-300"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Image
                      </a>
                      <a
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline ml-auto"
                      >
                        {t.modal.verifyAtAisec}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2.5 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  {t.modal.additionalCerts}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {ADDITIONAL_CERTIFICATIONS.map((c) => (
                    <span key={c.title} className="surface-card px-3 py-1.5 rounded-full text-xs">
                      {c.title}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {sectorId === "opensource" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4">
                <div className="flex items-center gap-3">
                  <Code2 className="w-6 h-6 text-violet-700 dark:text-violet-300" />
                  <div>
                    <div className="font-semibold text-sm">Open Source &amp; GitHub</div>
                    <div className="text-xs text-slate-700 dark:text-slate-200">
                      github.com/f2dac · AiMachine-Software
                    </div>
                  </div>
                </div>
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-violet-600 dark:bg-violet-400 text-white dark:text-slate-950 font-semibold text-xs hover:opacity-90"
                >
                  <Github className="w-3.5 h-3.5" /> {t.modal.visitGithub}
                </a>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                {OPENSOURCE_PROJECTS.map((repo) => (
                  <div key={repo.id} className="surface-card rounded-2xl p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-base sm:text-lg">{repo.title}</h3>
                      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30">
                        {repo.highlight}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {repo.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {repo.stack.map((s) => (
                          <span
                            key={s}
                            className="surface-card px-2 py-0.5 rounded-md text-[11px] font-mono"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                      {repo.repoUrl && (
                        <a
                          href={repo.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline"
                        >
                          {t.modal.openRepo} <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sectorId === "armory" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setArmoryFilter("all")}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    armoryFilter === "all"
                      ? "bg-blue-600 dark:bg-blue-400 text-white dark:text-slate-950"
                      : "surface-card hover:opacity-80"
                  }`}
                >
                  {t.modal.allDomains}
                </button>
                {TECH_ARMORY.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setArmoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      armoryFilter === cat.id
                        ? "bg-blue-600 dark:bg-blue-400 text-white dark:text-slate-950"
                        : "surface-card hover:opacity-80"
                    }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>

              <CertGallery3D compact verifyLabel={t.modal.verifyAtAisec} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {TECH_ARMORY.filter((c) => armoryFilter === "all" || c.id === armoryFilter).map(
                  (cat) => (
                    <div key={cat.id} className="surface-card rounded-2xl p-4 space-y-3">
                      <h4
                        className="font-semibold text-sm flex items-center gap-2"
                        style={{ color: cat.accent }}
                      >
                        <Cpu className="w-4 h-4" />
                        {cat.title}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.items.map((item) => (
                          <span
                            key={item}
                            className="surface-card px-2.5 py-1 rounded-lg text-xs"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {sectorId === "career" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="surface-card rounded-xl p-3 hover:border-cyan-500/60 flex items-center gap-2.5 text-xs"
                >
                  <Mail className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span className="truncate">{PROFILE.email}</span>
                </a>
                <a
                  href={PROFILE.phoneHref}
                  className="surface-card rounded-xl p-3 hover:border-emerald-500/60 flex items-center gap-2.5 text-xs"
                >
                  <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{PROFILE.phone}</span>
                </a>
                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="surface-card rounded-xl p-3 hover:border-blue-500/60 flex items-center gap-2.5 text-xs"
                >
                  <Linkedin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">{PROFILE.linkedinDisplay}</span>
                </a>
                <div className="surface-card rounded-xl p-3 flex items-center gap-2.5 text-xs">
                  <MapPin className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400 shrink-0" />
                  <span className="truncate">Pathum Thani, TH</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {INDUSTRY_CLUSTERS.map((ind) => (
                  <div key={ind.name} className="surface-card rounded-xl p-3 space-y-1.5">
                    <div className="text-xs font-semibold" style={{ color: ind.accent }}>
                      {ind.name}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {ind.orgs.join(" · ")}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
                  {t.modal.fullTimeline}
                </h4>
                {EXPERIENCE_TIMELINE.map((role) => (
                  <div key={role.id} className="surface-card rounded-2xl p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-sm flex items-center gap-2">
                        {role.logo && (
                          <img
                            src={role.logo}
                            alt={role.shortName}
                            className="w-5 h-5 rounded-full"
                          />
                        )}
                        {role.company}
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {role.period}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300">
                      {role.role}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {role.summary}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3">
                <Music className="w-5 h-5 text-amber-600 dark:text-amber-300 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-sm">{PROFILE.music.title}</div>
                  <div className="text-xs text-slate-700 dark:text-slate-200 mt-0.5">
                    {PROFILE.music.description}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
