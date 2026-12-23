import React from "react";

export interface CountryOption {
  code: string;
  name: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: "ID", name: "Indonesia" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "AU", name: "Australia" },
  { code: "CA", name: "Canada" },
  { code: "BR", name: "Brazil" },
  { code: "SG", name: "Singapore" },
  { code: "MY", name: "Malaysia" },
  { code: "PH", name: "Philippines" },
  { code: "NL", name: "Netherlands" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
  { code: "PT", name: "Portugal" },
  { code: "IT", name: "Italy" },
  { code: "IE", name: "Ireland" },
  { code: "NZ", name: "New Zealand" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
  { code: "IN", name: "India" },
  { code: "CN", name: "China" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "ZA", name: "South Africa" },
];

export const COMMON_LANGUAGES = [
  "English",
  "Bahasa Indonesia",
  "Portuguese",
  "Spanish",
  "French",
  "German",
  "Dutch",
  "Mandarin",
  "Japanese",
  "Korean",
  "Hindi",
  "Tagalog",
  "Malay",
  "Italian",
];

export function parseLanguagesList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Crisp inline SVG country flag (zero Unicode emoji dependency, renders
 * identically across Safari, Chrome, Windows, macOS, Linux, and mobile).
 */
export function CountryFlag({
  code,
  className = "h-3.5 w-5",
}: {
  code: string | null | undefined;
  className?: string;
}) {
  if (!code) return null;
  const c = code.trim().toUpperCase();
  const title = COUNTRY_OPTIONS.find((x) => x.code === c)?.name || c;

  return (
    <span
      className="inline-flex shrink-0 items-center"
      title={title}
      aria-label={title}
      data-testid={`flag-${c}`}
    >
      <svg
        viewBox="0 0 24 16"
        className={`${className} rounded-[2px] border border-slate-200/80 shadow-[0_0_0_0.5px_rgba(0,0,0,0.05)]`}
        role="img"
        aria-label={title}
      >
        {renderFlagSvg(c)}
      </svg>
    </span>
  );
}

function renderFlagSvg(c: string): React.ReactNode {
  switch (c) {
    case "ID":
      return (
        <>
          <rect width="24" height="8" fill="#CE1126" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
        </>
      );
    case "SG":
      return (
        <>
          <rect width="24" height="8" fill="#EF3340" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
          <circle cx="5.5" cy="4" r="2.2" fill="#FFFFFF" />
          <circle cx="6.3" cy="4" r="1.8" fill="#EF3340" />
        </>
      );
    case "US":
      return (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect y="0" width="24" height="2.3" fill="#B22234" />
          <rect y="4.6" width="24" height="2.3" fill="#B22234" />
          <rect y="9.2" width="24" height="2.3" fill="#B22234" />
          <rect y="13.8" width="24" height="2.2" fill="#B22234" />
          <rect width="11" height="8.5" fill="#3C3B6E" />
        </>
      );
    case "GB":
      return (
        <>
          <rect width="24" height="16" fill="#012169" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="2.8" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.4" />
          <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.4" />
        </>
      );
    case "AU":
    case "NZ":
      return (
        <>
          <rect width="24" height="16" fill="#00008B" />
          <rect width="11" height="8" fill="#012169" />
          <path d="M0,0 L11,8 M11,0 L0,8" stroke="#FFFFFF" strokeWidth="1.4" />
          <path d="M5.5,0 V8 M0,4 H11" stroke="#FFFFFF" strokeWidth="2.2" />
          <path d="M5.5,0 V8 M0,4 H11" stroke="#C8102E" strokeWidth="1.2" />
          <circle cx="17.5" cy="4.5" r="1.1" fill={c === "NZ" ? "#CC142B" : "#FFFFFF"} />
          <circle cx="19.5" cy="9.5" r="1.1" fill={c === "NZ" ? "#CC142B" : "#FFFFFF"} />
          <circle cx="15.5" cy="11.5" r="1.1" fill={c === "NZ" ? "#CC142B" : "#FFFFFF"} />
        </>
      );
    case "CA":
      return (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="6" height="16" fill="#FF0000" />
          <rect x="18" width="6" height="16" fill="#FF0000" />
          <polygon points="12,3.5 13.4,7 16,6.5 14,9 15,12 12,10.5 9,12 10,9 8,6.5 10.6,7" fill="#FF0000" />
        </>
      );
    case "BR":
      return (
        <>
          <rect width="24" height="16" fill="#009B3A" />
          <polygon points="12,2 21,8 12,14 3,8" fill="#FEDF00" />
          <circle cx="12" cy="8" r="3.2" fill="#002776" />
        </>
      );
    case "FR":
      return (
        <>
          <rect width="8" height="16" fill="#0055A4" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#EF4135" />
        </>
      );
    case "IE":
      return (
        <>
          <rect width="8" height="16" fill="#169B62" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#FF883E" />
        </>
      );
    case "IT":
      return (
        <>
          <rect width="8" height="16" fill="#009246" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#CE2B37" />
        </>
      );
    case "DE":
      return (
        <>
          <rect width="24" height="5.33" fill="#000000" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
        </>
      );
    case "NL":
      return (
        <>
          <rect width="24" height="5.33" fill="#AE1C28" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#21468B" />
        </>
      );
    case "ES":
      return (
        <>
          <rect width="24" height="4" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect y="12" width="24" height="4" fill="#AA151B" />
        </>
      );
    case "PT":
      return (
        <>
          <rect width="9.5" height="16" fill="#006600" />
          <rect x="9.5" width="14.5" height="16" fill="#FF0000" />
          <circle cx="9.5" cy="8" r="2.8" fill="#FFCC00" />
        </>
      );
    case "JP":
      return (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.2" fill="#BC002D" />
        </>
      );
    case "KR":
      return (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4" fill="#CD2E3A" />
          <path d="M8,8 A4,4 0 0,0 16,8 Z" fill="#0047A0" />
        </>
      );
    case "IN":
      return (
        <>
          <rect width="24" height="5.33" fill="#FF9933" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#138808" />
          <circle cx="12" cy="8" r="1.9" fill="none" stroke="#000080" strokeWidth="0.9" />
        </>
      );
    case "MY":
      return (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect y="0" width="24" height="2.6" fill="#CC0001" />
          <rect y="5.3" width="24" height="2.6" fill="#CC0001" />
          <rect y="10.6" width="24" height="2.6" fill="#CC0001" />
          <rect width="12" height="8.5" fill="#010066" />
          <circle cx="5.5" cy="4.2" r="2.2" fill="#FFCC00" />
        </>
      );
    case "PH":
      return (
        <>
          <rect width="24" height="8" fill="#0038A8" />
          <rect y="8" width="24" height="8" fill="#CE1126" />
          <polygon points="0,0 10,8 0,16" fill="#FFFFFF" />
          <circle cx="3.8" cy="8" r="1.6" fill="#FCD116" />
        </>
      );
    case "CN":
      return (
        <>
          <rect width="24" height="16" fill="#DE2910" />
          <circle cx="5" cy="4.5" r="2" fill="#FFDE00" />
        </>
      );
    case "SE":
      return (
        <>
          <rect width="24" height="16" fill="#006AA7" />
          <rect x="7" width="3" height="16" fill="#FECC00" />
          <rect y="6.5" width="24" height="3" fill="#FECC00" />
        </>
      );
    case "CH":
      return (
        <>
          <rect width="24" height="16" fill="#FF0000" />
          <rect x="10" y="3.5" width="4" height="9" fill="#FFFFFF" />
          <rect x="7.5" y="6" width="9" height="4" fill="#FFFFFF" />
        </>
      );
    case "ZA":
      return (
        <>
          <rect width="24" height="8" fill="#E03C31" />
          <rect y="8" width="24" height="8" fill="#001489" />
          <path d="M0,2 L9,8 L0,14 M9,8 H24" stroke="#007749" strokeWidth="3.2" fill="none" />
        </>
      );
    default:
      return (
        <>
          <rect width="24" height="16" fill="#E8F0FE" />
          <text
            x="12"
            y="11"
            textAnchor="middle"
            fontSize="8"
            fontWeight="bold"
            fill="#0B57D0"
          >
            {c.slice(0, 2)}
          </text>
        </>
      );
  }
}

export function LanguagePills({ languages }: { languages: string | null | undefined }) {
  const list = parseLanguagesList(languages);
  if (list.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {list.map((lang) => (
        <span
          key={lang}
          className="rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[11px] font-medium text-[#444746]"
        >
          {lang}
        </span>
      ))}
    </span>
  );
}
