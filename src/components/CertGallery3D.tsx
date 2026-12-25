import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Download,
  ShieldCheck,
  X,
  Award,
} from "lucide-react";
import {
  AISEC_CERTIFICATES,
  PROFILE,
  type Certificate,
} from "../data/profile.ts";

interface CertGallery3DProps {
  compact?: boolean;
  verifyLabel?: string;
}

export function CertGallery3D({
  compact = false,
  verifyLabel = "Verify at aisec.university",
}: CertGallery3DProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewingPdf, setViewingPdf] = useState<Certificate | null>(null);
  const count = AISEC_CERTIFICATES.length;

  const prev = () => setActiveIndex((i) => (i - 1 + count) % count);
  const next = () => setActiveIndex((i) => (i + 1) % count);

  useEffect(() => {
    if (!viewingPdf) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewingPdf(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewingPdf]);

  const activeCert = AISEC_CERTIFICATES[activeIndex];

  return (
    <div className="space-y-5">
      {/* Cosmic 3D Perspective Carousel */}
      <div
        className={`relative w-full overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-b from-slate-950/70 via-emerald-950/20 to-slate-950/70 ${
          compact ? "py-6 px-2" : "py-8 sm:py-10 px-3"
        }`}
        style={{ perspective: "1400px" }}
      >
        {/* Ambient cosmic halo */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(16,185,129,0.28), transparent 60%)",
          }}
        />

        <div
          className={`relative mx-auto flex items-center justify-center ${
            compact ? "h-[250px] sm:h-[270px]" : "h-[270px] sm:h-[310px]"
          }`}
          style={{ transformStyle: "preserve-3d" }}
        >
          {AISEC_CERTIFICATES.map((cert, idx) => {
            // Shortest circular offset in [-3, +3]
            let offset = idx - activeIndex;
            if (offset > count / 2) offset -= count;
            if (offset < -count / 2) offset += count;

            const absOff = Math.abs(offset);
            const isCenter = offset === 0;
            const rotateY = offset * -34;
            const translateX = offset * (compact ? 170 : 225);
            const translateZ = isCenter ? 70 : -absOff * 130;
            const scale = isCenter ? 1 : Math.max(0.62, 1 - absOff * 0.18);
            const opacity = absOff > 2 ? 0 : isCenter ? 1 : Math.max(0.32, 0.78 - absOff * 0.2);

            return (
              <div
                key={cert.id}
                onClick={() => {
                  if (isCenter) {
                    setViewingPdf(cert);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (isCenter) setViewingPdf(cert);
                    else setActiveIndex(idx);
                  }
                }}
                aria-label={`${cert.title} certificate`}
                style={{
                  transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                  opacity,
                  zIndex: 20 - absOff,
                  transition: "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease",
                  pointerEvents: absOff > 2 ? "none" : "auto",
                }}
                className={`absolute w-[250px] sm:w-[320px] rounded-2xl p-5 cursor-pointer select-none shadow-2xl border ${
                  isCenter
                    ? "border-emerald-400/70 bg-gradient-to-br from-slate-900/95 via-slate-950/95 to-emerald-950/90 shadow-[0_0_45px_rgba(16,185,129,0.28)]"
                    : "border-white/15 bg-slate-950/85 hover:border-emerald-400/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                    <ShieldCheck className="w-3 h-3" />
                    {cert.badgeLabel}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {cert.trainingHours} HRS
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <Award className="w-7 h-7 text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300/85">
                      AISEC University
                    </p>
                    <h4 className="font-display text-lg sm:text-xl text-white leading-snug mt-0.5">
                      {cert.title}
                    </h4>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 space-y-1">
                  <p className="text-xs font-medium text-cyan-200">{PROFILE.name}</p>
                  <p className="text-[11px] text-slate-400">{cert.completedDate}</p>
                  <p className="text-[9px] font-mono text-slate-500 truncate">
                    ID: {cert.uuid}
                  </p>
                </div>

                {isCenter && (
                  <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <FileText className="w-3.5 h-3.5" />
                    Click to open original PDF
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Navigation controls */}
        <div className="relative z-30 mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous certificate"
            className="glass-panel w-9 h-9 rounded-full flex items-center justify-center hover:border-emerald-400/60 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {AISEC_CERTIFICATES.map((cert, idx) => (
              <button
                key={cert.id}
                type="button"
                aria-label={`Select ${cert.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "w-6 bg-emerald-400 shadow-[0_0_10px_#10b981]"
                    : "w-2 bg-slate-500/50 hover:bg-emerald-300/70"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next certificate"
            className="glass-panel w-9 h-9 rounded-full flex items-center justify-center hover:border-emerald-400/60 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Active certificate action bar */}
        <div className="relative z-30 mt-4 flex flex-wrap items-center justify-center gap-2 px-3">
          <button
            type="button"
            onClick={() => setViewingPdf(activeCert)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 cursor-pointer shadow-lg"
          >
            <FileText className="w-3.5 h-3.5" />
            View Original PDF
          </button>
          <a
            href={activeCert.pdfUrl}
            download
            className="glass-panel inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium hover:border-emerald-400/60"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </a>
          <a
            href={activeCert.verifyUrl}
            target="_blank"
            rel="noreferrer"
            className="glass-panel inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium text-emerald-600 dark:text-emerald-300 hover:border-emerald-400/60"
          >
            {verifyLabel}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Embedded PDF Viewer Modal */}
      {viewingPdf && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-6 bg-slate-950/80 backdrop-blur-md"
          onClick={() => setViewingPdf(null)}
          role="dialog"
          aria-modal="true"
          aria-label={viewingPdf.title}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel-strong w-full max-w-4xl h-[86dvh] rounded-3xl flex flex-col overflow-hidden border border-emerald-400/50 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-900/10 dark:border-white/10 shrink-0">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-widest text-emerald-500">
                  AISEC University · {viewingPdf.trainingHours} Training Hours
                </p>
                <h3 className="font-display text-lg sm:text-xl truncate">
                  {viewingPdf.title}
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={viewingPdf.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="surface-card px-3 py-1.5 rounded-full text-xs inline-flex items-center gap-1 hover:border-emerald-400/60"
                >
                  Open PDF <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={viewingPdf.pdfUrl}
                  download
                  className="surface-card px-3 py-1.5 rounded-full text-xs inline-flex items-center gap-1 hover:border-emerald-400/60"
                >
                  <Download className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setViewingPdf(null)}
                  aria-label="Close PDF viewer"
                  className="p-2 rounded-full hover:bg-slate-900/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-900 relative">
              <iframe
                src={`${viewingPdf.pdfUrl}#view=FitH`}
                title={viewingPdf.title}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
