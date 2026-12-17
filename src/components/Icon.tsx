import type { SVGProps } from "react";

export type IconName =
  | "football"
  | "trophy"
  | "sparkles"
  | "compass"
  | "heart"
  | "target"
  | "sun"
  | "moon"
  | "search"
  | "clock"
  | "calendar"
  | "globe"
  | "chart"
  | "arrow-up-right"
  | "arrow-right"
  | "arrow-down"
  | "check"
  | "x";

type IconProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: IconName;
  size?: number;
  strokeWidth?: number;
};

/** Small, local line icons used in place of emoji artwork. */
export default function Icon({
  name,
  size = 20,
  strokeWidth = 1.8,
  ...props
}: IconProps) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "football":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="m12 7 3 2.2-1.1 3.5h-3.8L9 9.2 12 7Z" />
          <path d="m12 7 .1-3m2.9 5.2 3-1.4M13.9 12.7l2 3m-5.8-3-2 3M9 9.2 6 7.8m2.1 7.9-2 2.4m9.8-2.4 2 2.4" />
        </svg>
      );
    case "trophy":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M8 21h8m-4-4v4m-5-17h10v7a5 5 0 0 1-10 0V4Z" />
          <path d="M7 7H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4" />
        </svg>
      );
    case "sparkles":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
          <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15ZM5 2l.7 1.3L7 4l-1.3.7L5 6l-.7-1.3L3 4l1.3-.7L5 2Z" />
        </svg>
      );
    case "compass":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4Z" />
        </svg>
      );
    case "heart":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M20.8 8.8c0 4.3-8.8 10-8.8 10s-8.8-5.7-8.8-10a4.6 4.6 0 0 1 8.8-1.7 4.6 4.6 0 0 1 8.8 1.7Z" />
        </svg>
      );
    case "target":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );
    case "sun":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "moon":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M20.5 14.2A8.7 8.7 0 0 1 9.8 3.5 8.8 8.8 0 1 0 20.5 14.2Z" />
        </svg>
      );
    case "search":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      );
    case "clock":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      );
    case "calendar":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "globe":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18" />
        </svg>
      );
    case "chart":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M4 20V10m5 10V4m5 16v-7m5 7V7" />
        </svg>
      );
    case "arrow-up-right":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M4 12h15m-6-6 6 6-6 6" />
        </svg>
      );
    case "arrow-down":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="M12 4v15m-6-6 6 6 6-6" />
        </svg>
      );
    case "check":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="m5 12 4 4L19 6" />
        </svg>
      );
    case "x":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common} {...props}>
          <path d="m18 6-12 12M6 6l12 12" />
        </svg>
      );
  }

  return null;
}
