/** Interface icons are strokes; brand marks are simplified solid shapes. 24px grid. */
const STROKE = {
  close: "M6 6l12 12M18 6L6 18",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  out: "M8 16L17 7M9 7h8v8",
  calendar: "M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4",
  mail: "M3.5 6h17v12h-17zM4 7l8 6 8-6",
  news: "M5 4h11v16H7a2 2 0 0 1-2-2zM16 9h3v9a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h5",
  card: "M3 6h18v12H3zM3 10h18M7 14.5h4",
  dribbble: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M8.5 3.8c3 3.7 5.4 8.7 6.8 16.5M3.2 10.5c6.5.3 11.6-1 14.7-5.3M5.5 18.2c2.7-5 7.9-7.6 15.4-5.7",
} as const;

const SOLID = {
  github:
    "M12 2.2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2.2z",
  linkedin: "M3.5 9h3.8v11.5H3.5zM5.4 3.5a2.15 2.15 0 1 1 0 4.3a2.15 2.15 0 0 1 0-4.3zM9.6 9h3.6v1.6c.6-1 1.8-1.9 3.6-1.9 3.2 0 4 2 4 4.9v6.9H17v-6.2c0-1.5-.3-2.6-1.8-2.6s-1.9 1.1-1.9 2.5v6.3H9.6z",
  youtube: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z",
  linktree: "M10.7 2.5h2.6v5.1l3.6-3.7 1.8 1.8-3.7 3.6h5.2v2.6H15l3.7 3.5-1.8 1.8L12 12.3l-4.9 4.9-1.8-1.8L9 11.9H3.8V9.3H9L5.3 5.7l1.8-1.8 3.6 3.7zM10.7 15.5h2.6v6h-2.6z",
} as const;

export type IconName = keyof typeof STROKE | keyof typeof SOLID;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const solid = name in SOLID;
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      {...(solid ? { fill: "currentColor" } : { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const })}
      aria-hidden="true"
    >
      <path d={solid ? SOLID[name as keyof typeof SOLID] : STROKE[name as keyof typeof STROKE]} fillRule="evenodd" />
    </svg>
  );
}
