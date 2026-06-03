// Minimal, consistent line icons (1.5px stroke) — no icon-library dependency.
type P = { className?: string };
const S = (p: { className?: string; children: React.ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={p.className}
  >
    {p.children}
  </svg>
);

export const IconUpload = (p: P) => (
  <S className={p.className}>
    <path d="M12 16V4m0 0L7 9m5-5 5 5" />
    <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
  </S>
);
export const IconBars = (p: P) => (
  <S className={p.className}>
    <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
  </S>
);
export const IconText = (p: P) => (
  <S className={p.className}>
    <path d="M5 6h14M5 6V5M19 6V5M12 6v13M9 19h6" />
  </S>
);
export const IconHash = (p: P) => (
  <S className={p.className}>
    <path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16" />
  </S>
);
export const IconCalendar = (p: P) => (
  <S className={p.className}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 9h18M8 3v4M16 3v4" />
  </S>
);
export const IconLink = (p: P) => (
  <S className={p.className}>
    <path d="M9 12h6" />
    <path d="M10 8H8a4 4 0 0 0 0 8h2M14 8h2a4 4 0 0 1 0 8h-2" />
  </S>
);
export const IconPlus = (p: P) => (
  <S className={p.className}>
    <path d="M12 5v14M5 12h14" />
  </S>
);
export const IconClose = (p: P) => (
  <S className={p.className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </S>
);
export const IconTrash = (p: P) => (
  <S className={p.className}>
    <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" />
  </S>
);
export const IconSpark = (p: P) => (
  <S className={p.className}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
  </S>
);
export const IconGrip = (p: P) => (
  <S className={p.className}>
    <circle cx="9" cy="6" r="1" />
    <circle cx="15" cy="6" r="1" />
    <circle cx="9" cy="12" r="1" />
    <circle cx="15" cy="12" r="1" />
    <circle cx="9" cy="18" r="1" />
    <circle cx="15" cy="18" r="1" />
  </S>
);
