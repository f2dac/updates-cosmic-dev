import { useEffect, useState, type FormEvent } from "react";
import {
  ShieldCheck,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Music,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle2,
  GraduationCap,
  Cpu,
  Layers,
  Award,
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
} from "../data/profile.ts";
import { TRANSLATIONS, type LangCode } from "../data/i18n.ts";
import { CertGallery3D } from "./CertGallery3D.tsx";

interface HealthInfo {
  runtime: string;
  bunVersion?: string;
  framework: string;
  stack?: string[];
}

export function PortfolioDossier({ lang }: { lang: LangCode }) {
  const t = TRANSLATIONS[lang];
  const [showAllRoles, setShowAllRoles] = useState(false);
  const [health, setHealth] = useState<HealthInfo | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(t.dossier.topics[0]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTopic(t.dossier.topics[0]);
  }, [lang, t.dossier.topics]);
  const [submitResult, setSubmitResult] = useState<{
    ok: boolean;
    referenceId?: string;
    note?: string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.runtime) setHealth(data);
      })
      .catch(() => {
        // Ignore if offline preview
      });
  }, []);

  const visibleRoles = showAllRoles ? EXPERIENCE_TIMELINE : EXPERIENCE_TIMELINE.slice(0, 6);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    setSubmitResult(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setSubmitResult({
          ok: true,
          referenceId: data.referenceId,
          note: data.note,
        });
        setName("");
        setEmail("");
        setMessage("");
      } else {
        window.location.href = mailtoUrl;
        setSubmitResult({
          ok: true,
          referenceId: "EMAIL-DIRECT",
          note: `Opened your email app to send directly to ${PROFILE.email}.`,
        });
      }
    } catch {
      window.location.href = mailtoUrl;
      setSubmitResult({
        ok: true,
        referenceId: "EMAIL-DIRECT",
        note: `Static hosting mode — opened your email app to message ${PROFILE.email} directly.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoUrl = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    `[thecosmic.dev] ${topic}`
  )}&body=${encodeURIComponent(
    `Hi Pirapat,\n\n${message || "I would love to connect regarding..."}\n\nBest,\n${name || ""}`
  )}`;

  return (
    <section
      id="dossier"
      className="relative z-20 px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-28 max-w-6xl mx-auto space-y-16 sm:space-y-20"
    >
      {/* Executive Dossier Header */}
      <div className="glass-panel-strong rounded-3xl sm:rounded-[2rem] p-5 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row gap-6 sm:gap-8 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
            <img
              src={PROFILE.portrait}
              alt={PROFILE.name}
              className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl object-cover object-top bg-gradient-to-br from-slate-800 to-slate-950 border border-slate-900/15 dark:border-white/15 shrink-0"
            />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-600 dark:text-cyan-400">
                {t.dossier.eyebrow}
              </p>
              <h2 className="font-display text-[clamp(1.75rem,4vw,3rem)] tracking-tight mt-1 leading-tight">
                {PROFILE.name}
              </h2>
              <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 mt-1">
                {t.hero.role} · {t.hero.division}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2">
            <img
              src={PROFILE.auroraLogoWide}
              alt="Aurora Design Public Company Limited"
              className="h-10 sm:h-12 w-auto rounded-xl bg-white px-3 py-1.5 shadow-md border border-slate-200"
            />
            <span className="text-[11px] sm:text-xs font-mono text-slate-500 dark:text-slate-400">
              {PROFILE.location}
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-200 max-w-4xl">
          {t.dossier.summary}
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {PROFILE.metrics.map((m, idx) => (
            <div key={m.label} className="surface-card rounded-2xl p-3.5 sm:p-4">
              <div className="font-mono text-xl sm:text-3xl font-bold text-cyan-600 dark:text-cyan-400">
                {m.value}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1">
                {t.hero.metrics[idx] ?? m.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Flagship Projects & Open Source */}
      <div id="dossier-projects" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-600 dark:text-cyan-400">
              {t.dossier.projectsEyebrow}
            </p>
            <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.5rem)] mt-1">
              {t.dossier.projectsTitle}
            </h2>
          </div>
          <a
            href={PROFILE.github}
            target="_blank"
            rel="noreferrer"
            className="glass-panel px-4 py-2 rounded-full text-xs font-mono inline-flex items-center gap-2 hover:border-cyan-500/60"
          >
            <Github className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            {PROFILE.githubDisplay}
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...FLAGSHIP_PROJECTS, ...OPENSOURCE_PROJECTS.slice(0, 1)].map((proj) => (
            <article
              key={proj.id}
              className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-cyan-500/50 transition-colors"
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
                <h3 className="font-semibold text-base sm:text-lg">{proj.title}</h3>
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
                  {proj.tagline}
                </p>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {proj.description}
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {proj.stack.slice(0, 4).map((s) => (
                    <span key={s} className="surface-card px-2 py-0.5 rounded-md text-[11px] font-mono">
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
                    <Github className="w-3.5 h-3.5" /> Open Repository
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {OPENSOURCE_PROJECTS.slice(1).map((repo) => (
            <div
              key={repo.id}
              className="glass-panel rounded-2xl p-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <h4 className="font-semibold text-sm truncate">{repo.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {repo.tagline}
                </p>
              </div>
              {repo.repoUrl && (
                <a
                  href={repo.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/35 text-xs hover:bg-violet-500/25"
                >
                  Repo <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Verified AISEC University Certificates */}
      <div id="dossier-security" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
              {t.dossier.securityEyebrow}
            </p>
            <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.5rem)] mt-1">
              {t.dossier.securityTitle}
            </h2>
          </div>
          <div className="glass-panel px-4 py-2 rounded-full text-xs font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            {TOTAL_AISEC_HOURS} {t.dossier.trainingHoursSuffix}
          </div>
        </div>

        {/* Cosmic 3D Interactive Certificate PDF Gallery */}
        <CertGallery3D verifyLabel={t.dossier.verifyCredential} />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {AISEC_CERTIFICATES.map((cert) => (
            <div
              key={cert.id}
              className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/50 transition-colors"
            >
              <div className="space-y-2.5">
                <img
                  src={cert.imageUrl}
                  alt={cert.title}
                  loading="lazy"
                  className="w-full aspect-[4/3] object-cover rounded-xl border border-slate-900/10 dark:border-white/10 bg-white"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    {cert.badgeLabel}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {cert.trainingHours} hrs
                  </span>
                </div>
                <h3 className="font-semibold text-base leading-snug">{cert.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {cert.completedDate} · {cert.issuer}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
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
                  {t.dossier.verifyCredential}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <Award className="w-4 h-4" /> {t.modal.additionalCerts}
            </div>
            <div className="flex flex-wrap gap-2">
              {ADDITIONAL_CERTIFICATIONS.map((c) => (
                <span key={c.title} className="surface-card px-3 py-1.5 rounded-full text-xs">
                  {c.title}
                </span>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-5 flex items-start gap-3">
            <GraduationCap className="w-6 h-6 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300">
                {t.dossier.educationLabel}
              </div>
              <div className="font-semibold text-sm sm:text-base mt-1">
                {PROFILE.education.institution}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {PROFILE.education.degree}
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                {PROFILE.education.period}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 16-Year Career Timeline */}
      <div id="dossier-career" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-orange-600 dark:text-orange-400">
              {t.dossier.careerEyebrow}
            </p>
            <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.5rem)] mt-1">
              {t.dossier.careerTitle}
            </h2>
          </div>
          <span className="glass-panel px-3.5 py-1.5 rounded-full text-xs font-mono inline-flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
            16+ Years
          </span>
        </div>

        <div className="space-y-3.5">
          {visibleRoles.map((role) => (
            <article
              key={role.id}
              className={`glass-panel rounded-2xl p-4 sm:p-6 space-y-2.5 ${
                role.isCurrent ? "border-orange-500/50" : ""
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {role.logo && (
                    <img
                      src={role.logo}
                      alt={role.shortName}
                      className="w-10 h-10 rounded-full ring-2 ring-orange-400/60 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm sm:text-lg flex flex-wrap items-center gap-2">
                      {role.company}
                      {role.isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-orange-500/20 text-orange-700 dark:text-orange-300 border border-orange-500/35">
                          {t.dossier.currentBadge}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm text-cyan-700 dark:text-cyan-300 font-medium">
                      {role.role}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-xs font-mono text-slate-700 dark:text-slate-200">
                    {role.period}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {role.location}
                  </div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {role.summary}
              </p>
            </article>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllRoles((s) => !s)}
            className="glass-panel px-5 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2 hover:border-orange-500/60 cursor-pointer min-h-[40px]"
          >
            {showAllRoles ? (
              <>
                {t.dossier.showRecentRoles} <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                {t.dossier.showAllRoles} <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tech Armory, Industries & Music */}
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-blue-600 dark:text-blue-400">
            {t.dossier.armoryEyebrow}
          </p>
          <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.5rem)] mt-1">
            {t.dossier.armoryTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TECH_ARMORY.map((cat) => (
            <div key={cat.id} className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2" style={{ color: cat.accent }}>
                <Cpu className="w-4 h-4" />
                {cat.title}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {cat.items.map((item) => (
                  <span key={item} className="surface-card px-2.5 py-1 rounded-lg text-[11px]">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INDUSTRY_CLUSTERS.map((ind) => (
            <div key={ind.name} className="glass-panel rounded-2xl p-4 space-y-1.5">
              <div className="text-xs font-semibold flex items-center gap-2" style={{ color: ind.accent }}>
                <Layers className="w-3.5 h-3.5" />
                {ind.name}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{ind.orgs.join(" · ")}</p>
            </div>
          ))}
          <div className="glass-panel rounded-2xl p-4 space-y-1.5 border-amber-500/35">
            <div className="text-xs font-semibold flex items-center gap-2 text-amber-700 dark:text-amber-300">
              <Music className="w-3.5 h-3.5" />
              {PROFILE.music.title}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{PROFILE.music.role}</p>
          </div>
        </div>
      </div>

      {/* Contact & Comms Relay */}
      <div
        id="contact"
        className="glass-panel-strong rounded-3xl sm:rounded-[2rem] p-5 sm:p-8 lg:p-10 shadow-2xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-600 dark:text-cyan-400">
                {t.dossier.contactEyebrow}
              </p>
              <h2 className="font-display text-[clamp(1.65rem,3.4vw,2.5rem)] mt-1 leading-tight">
                {t.dossier.contactTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                {t.dossier.contactDesc}
              </p>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <a
                href={`mailto:${PROFILE.email}`}
                className="flex items-center gap-3 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors break-all"
              >
                <Mail className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                {PROFILE.email}
              </a>
              <a
                href={PROFILE.phoneHref}
                className="flex items-center gap-3 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                {PROFILE.phone}
              </a>
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                <Linkedin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                {PROFILE.linkedinDisplay}
              </a>
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
              >
                <Github className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                {PROFILE.githubDisplay}
              </a>
              <div className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400 pt-1">
                <MapPin className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400 shrink-0 mt-0.5" />
                <span>{PROFILE.address}</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-mono text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.dossier.nameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.dossier.namePlaceholder}
                  className="surface-card w-full rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.dossier.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="surface-card w-full rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-600 dark:text-slate-300 mb-1.5">
                {t.dossier.topicLabel}
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
              >
                {t.dossier.topics.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-600 dark:text-slate-300 mb-1.5">
                {t.dossier.messageLabel}
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.dossier.messagePlaceholder}
                className="surface-card w-full rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 resize-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 font-semibold text-xs sm:text-sm hover:opacity-90 disabled:opacity-60 cursor-pointer min-h-[40px]"
              >
                <Send className="w-4 h-4" />
                {submitting ? t.dossier.transmitting : t.dossier.sendRelay}
              </button>
              <a
                href={mailtoUrl}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full glass-panel text-xs sm:text-sm font-medium hover:border-cyan-500/60 min-h-[40px]"
              >
                <Mail className="w-4 h-4" />
                {t.dossier.openEmailApp}
              </a>
            </div>

            {submitResult?.ok && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                    Signal received ({submitResult.referenceId}).
                  </span>{" "}
                  {submitResult.note}
                </div>
              </div>
            )}
            {submitResult?.error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
                {submitResult.error}
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Footer */}
      <footer className="text-center space-y-2 pb-12 text-xs text-slate-600 dark:text-slate-400">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full glass-panel font-mono text-[10px] sm:text-[11px]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
          <span>
            {health
              ? `Live on ${health.runtime} ${health.bunVersion ?? ""} · ${health.framework} · Tailwind CSS v4 · Three.js`
              : "Powered by Bun · ElysiaJS · Tailwind CSS v4 · Three.js"}
          </span>
        </div>
        <p>
          © 2026 {PROFILE.name} ({PROFILE.brand}) · {t.dossier.rightsReserved}
        </p>
        <p className="text-[11px] opacity-75">
          Planetary textures: Solar System Scope (CC BY 4.0 / NASA) &amp; Three.js (MIT)
        </p>
      </footer>
    </section>
  );
}
