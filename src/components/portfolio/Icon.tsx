/** Small stroke icons, drawn on a 24px grid. */
const PATHS = {
  close: "M6 6l12 12M18 6L6 18",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  out: "M8 16L17 7M9 7h8v8",
  calendar: "M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4",
  mail: "M3.5 6h17v12h-17zM4 7l8 6 8-6",
  news: "M5 4h11v16H7a2 2 0 0 1-2-2zM16 9h3v9a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h5",
  linkedin: "M4.5 9.5V19M4.5 5.5v.01M9.5 19V9.5M9.5 13.5c0-5 8.5-5.5 8.5.5V19",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14",
  tree: "M12 21v-7M5 10h14M6.5 4.5L12 10l5.5-5.5M12 3v11M7 15.5l5-5.5 5 5.5",
  card: "M3 6h18v12H3zM3 10h18M7 14.5h4",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
