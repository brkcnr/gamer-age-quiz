import type { SVGProps } from 'react';

/**
 * GamerAge brand mark: emerald gradient tile with a gamepad glyph.
 * Used in the navbar and mirrored by src/app/icon.svg (browser tab icon).
 */
export function BrandMark({ className = 'h-9 w-9', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="GamerAge"
      {...props}
    >
      <defs>
        <linearGradient
          id="gamerage-mark-gradient"
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#34d399" />
          <stop offset="0.55" stopColor="#10b981" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#gamerage-mark-gradient)" />
      <g transform="translate(8 8) scale(2)">
        <path
          d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5Z"
          fill="#042f2e"
        />
        <g stroke="#34d399" strokeWidth="1.7" strokeLinecap="round">
          <line x1="6.2" x2="9.8" y1="11" y2="11" />
          <line x1="8" x2="8" y1="9.2" y2="12.8" />
        </g>
        <circle cx="15" cy="12" r="1.05" fill="#34d399" />
        <circle cx="17.9" cy="10" r="1.05" fill="#34d399" />
      </g>
    </svg>
  );
}
