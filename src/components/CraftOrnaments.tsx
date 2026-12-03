"use client";

/**
 * Hand-drawn ink vignettes & bookplate ornaments for CityPom.
 * Keeps UI tactile, human, and storybook-crafted without external assets.
 */

export function TownStampMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width="24"
      height="24"
      fill="none"
      className={className}
      aria-hidden
    >
      {/* Delicate hand-inked double stamp circle */}
      <circle
        cx="14"
        cy="14"
        r="12.2"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeDasharray="2.4 1.6"
        opacity="0.55"
      />
      <circle
        cx="14"
        cy="14"
        r="9.8"
        stroke="currentColor"
        strokeWidth="1.1"
        opacity="0.9"
      />
      {/* Miniature sunlit European gabled roofline & cypress */}
      <path
        d="M7.5 17.6H20.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M9.4 17.6V13.2L14 9.5L18.6 13.2V17.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Tiny terracotta chimney & sunlit dormer */}
      <path
        d="M16.6 11.4V9.4H17.9V12.4"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14.5" r="1.2" fill="currentColor" />
      {/* Tiny sun star above roof */}
      <path
        d="M14 5.9V7.1M11.6 6.8L12.3 7.5M16.4 6.8L15.7 7.5"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}

export function InkNibMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      width="14"
      height="14"
      fill="none"
      className={className}
      aria-hidden
    >
      <path
        d="M14.2 3.2L10.6 11.8L7.2 13.8L5.2 11.8L7.2 8.4L14.2 3.2Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M5.2 11.8L3.4 14.6L6.2 12.8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.6" cy="9.2" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function BookplateCorners({ className }: { className?: string }) {
  return (
    <span className={className} aria-hidden>
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" data-corner="tl">
        <path d="M1 11V2.5C1 1.7 1.7 1 2.5 1H11" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
        <circle cx="3.2" cy="3.2" r="0.9" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" data-corner="tr">
        <path d="M11 11V2.5C11 1.7 10.3 1 9.5 1H1" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
        <circle cx="8.8" cy="3.2" r="0.9" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" data-corner="bl">
        <path d="M1 1V9.5C1 10.3 1.7 11 2.5 11H11" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
        <circle cx="3.2" cy="8.8" r="0.9" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" data-corner="br">
        <path d="M11 1V9.5C11 10.3 10.3 11 9.5 11H1" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
        <circle cx="8.8" cy="8.8" r="0.9" fill="currentColor" />
      </svg>
    </span>
  );
}

export function RuleOrnament({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <span />
      <svg viewBox="0 0 14 10" width="12" height="9" fill="none">
        <path
          d="M7 1L11.5 5L7 9L2.5 5L7 1Z"
          stroke="currentColor"
          strokeWidth="1.1"
          fill="currentColor"
          fillOpacity="0.18"
        />
      </svg>
      <span />
    </div>
  );
}

export function HarmonyLeafPip({
  filled,
  tone,
}: {
  filled: boolean;
  tone: "empty" | "sage" | "strained" | "idyllic";
}) {
  return (
    <svg viewBox="0 0 10 12" width="8" height="10" fill="none" aria-hidden>
      <path
        d="M5 1.1C7.4 3.1 8.5 5.4 8.5 7.4C8.5 9.4 6.9 10.8 5 10.8C3.1 10.8 1.5 9.4 1.5 7.4C1.5 5.4 2.6 3.1 5 1.1Z"
        fill={filled ? "currentColor" : "transparent"}
        fillOpacity={filled ? 0.92 : 0}
        stroke="currentColor"
        strokeWidth="1.15"
        data-tone={tone}
      />
    </svg>
  );
}
