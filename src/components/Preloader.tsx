import { useEffect, useState } from "react";
import { PROFILE } from "../data/profile.ts";

interface PreloaderProps {
  ready: boolean;
}

export function Preloader({ ready }: PreloaderProps) {
  const [progress, setProgress] = useState(12);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (ready && prev >= 94) {
          window.clearInterval(timer);
          return 100;
        }
        return Math.min(ready ? 100 : 88, prev + (ready ? 22 : 14));
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [ready]);

  useEffect(() => {
    if (progress >= 100) {
      const done = window.setTimeout(() => setHidden(true), 320);
      return () => window.clearTimeout(done);
    }
  }, [progress]);

  if (hidden) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#05060c] text-white transition-opacity duration-500 ${
        progress >= 100 ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Subtle volumetric beams */}
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            "radial-gradient(circle at 25% 20%, rgba(167,139,250,0.28), transparent 45%), radial-gradient(circle at 75% 80%, rgba(34,211,238,0.24), transparent 45%)",
        }}
      />

      <div className="relative z-10 text-center px-6 max-w-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-white/5 text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-300 mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          Bun · ElysiaJS · Tailwind v4 · Three.js
        </div>

        <h1 className="font-display text-4xl sm:text-6xl tracking-tight text-white">
          {PROFILE.name}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-300">
          {PROFILE.role} · {PROFILE.company}
        </p>

        <div className="mt-8 w-64 sm:w-80 mx-auto">
          <div className="h-[2px] w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-violet-400 to-orange-400 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex justify-between text-[11px] font-mono text-slate-400">
            <span>Initializing cosmic engine</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
