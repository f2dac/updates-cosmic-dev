import type { LangCode } from "../data/i18n.ts";

interface FlagIconProps {
  code: LangCode;
  className?: string;
}

/**
 * Crisp inline SVG nation flags so colored flags render reliably on Windows Chromium
 * (where Unicode flag emojis often render as plain two-letter text) as well as macOS/iOS/Android.
 */
export function FlagIcon({ code, className = "w-[18px] h-[12px]" }: FlagIconProps) {
  const cls = `${className} rounded-[2px] shadow-sm ring-1 ring-black/15 shrink-0`;

  switch (code) {
    case "th":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#A51931" />
          <rect y="2" width="18" height="8" fill="#F4F5F8" />
          <rect y="4" width="18" height="4" fill="#2D2A4A" />
        </svg>
      );
    case "en":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#B22234" />
          <path
            d="M0 1.85h18M0 3.7h18M0 5.55h18M0 7.4h18M0 9.25h18M0 11.1h18"
            stroke="#FFFFFF"
            strokeWidth="0.92"
          />
          <rect width="7.8" height="6.4" fill="#3C3B6E" />
          <circle cx="1.6" cy="1.4" r="0.38" fill="#FFF" />
          <circle cx="3.9" cy="1.4" r="0.38" fill="#FFF" />
          <circle cx="6.2" cy="1.4" r="0.38" fill="#FFF" />
          <circle cx="2.75" cy="3.1" r="0.38" fill="#FFF" />
          <circle cx="5.05" cy="3.1" r="0.38" fill="#FFF" />
          <circle cx="1.6" cy="4.8" r="0.38" fill="#FFF" />
          <circle cx="3.9" cy="4.8" r="0.38" fill="#FFF" />
          <circle cx="6.2" cy="4.8" r="0.38" fill="#FFF" />
        </svg>
      );
    case "es":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#AA151B" />
          <rect y="3" width="18" height="6" fill="#F1BF00" />
          <rect x="4" y="4.5" width="1.8" height="3" rx="0.4" fill="#AA151B" />
        </svg>
      );
    case "ru":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="4" fill="#FFFFFF" />
          <rect y="4" width="18" height="4" fill="#0039A6" />
          <rect y="8" width="18" height="4" fill="#D52B1E" />
        </svg>
      );
    case "kr":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#FFFFFF" />
          <circle cx="9" cy="6" r="2.7" fill="#CD2E3A" />
          <path d="M6.3 6a2.7 2.7 0 0 0 5.4 0 1.35 1.35 0 0 0-2.7 0 1.35 1.35 0 0 1-2.7 0z" fill="#0047A0" />
          <g stroke="#111827" strokeWidth="0.65">
            <line x1="3.4" y1="2.2" x2="5.1" y2="3.9" />
            <line x1="12.9" y1="3.9" x2="14.6" y2="2.2" />
            <line x1="3.4" y1="9.8" x2="5.1" y2="8.1" />
            <line x1="12.9" y1="8.1" x2="14.6" y2="9.8" />
          </g>
        </svg>
      );
    case "jp":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#FFFFFF" />
          <circle cx="9" cy="6" r="3.2" fill="#BC002D" />
        </svg>
      );
    case "ch":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#DE2910" />
          <circle cx="3.3" cy="3.1" r="1.45" fill="#FFDE00" />
          <circle cx="6.0" cy="1.6" r="0.45" fill="#FFDE00" />
          <circle cx="6.9" cy="2.8" r="0.45" fill="#FFDE00" />
          <circle cx="6.8" cy="4.3" r="0.45" fill="#FFDE00" />
          <circle cx="5.8" cy="5.2" r="0.45" fill="#FFDE00" />
        </svg>
      );
    case "zh":
      return (
        <svg viewBox="0 0 18 12" className={cls} aria-hidden="true">
          <rect width="18" height="12" fill="#FE0000" />
          <rect width="9" height="6" fill="#000095" />
          <circle cx="4.5" cy="3" r="1.6" fill="#FFFFFF" />
          <circle cx="4.5" cy="3" r="0.9" fill="#000095" />
          <circle cx="4.5" cy="3" r="0.65" fill="#FFFFFF" />
        </svg>
      );
  }
}
