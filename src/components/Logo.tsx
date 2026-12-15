import type { Category } from '../data/questions'

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg
      className="logo-mark"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label="Benthic logo"
    >
      <rect x="1" y="1" width="62" height="62" rx="8" fill="#071220" stroke="#4de3ff" strokeWidth="2" />
      <path d="M8 8h6v6H8zM50 8h6v6h-6zM8 50h6v6H8zM50 50h6v6h-6z" fill="#4de3ff" opacity="0.45" />
      <circle cx="32" cy="27" r="11" fill="none" stroke="#4de3ff" strokeWidth="2" />
      <circle cx="32" cy="27" r="3.4" fill="#ff5d8f" />
      <path
        d="M32 14v4M32 36v4M19 27h4M41 27h4M22.8 17.8l2.8 2.8M38.4 33.4l2.8 2.8M41.2 17.8l-2.8 2.8M25.6 33.4l-2.8 2.8"
        stroke="#4de3ff"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <path
        d="M20 45h24M26 45v5l6 5 6-5v-5"
        fill="none"
        stroke="#ff5d8f"
        strokeWidth="2.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  )
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="wordmark">
      <strong>BENTHIC</strong>
      {compact ? null : <span>the engineering dive</span>}
    </span>
  )
}

export function CategoryGlyph({ category, size = 22 }: { category: Category; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    'aria-hidden': true,
  }

  switch (category) {
    case 'Mechanical':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
        </svg>
      )
    case 'Electrical':
      return (
        <svg {...common}>
          <path d="M13 2 5 13h6l-1 9 8-12h-6l1-8Z" />
        </svg>
      )
    case 'Civil':
      return (
        <svg {...common}>
          <path d="M2 18h20M4 18V9M20 18V9M2 9h20M7 9v9M12 9v9M17 9v9M7 9l5-5 5 5" />
        </svg>
      )
    case 'Materials':
      return (
        <svg {...common}>
          <path d="m12 2 8.5 5v10L12 22l-8.5-5V7L12 2Z" />
          <path d="m3.5 7 8.5 5 8.5-5M12 12v10" />
        </svg>
      )
    case 'Chemical':
      return (
        <svg {...common}>
          <path d="M9 2h6M10 2v6L5.2 19a1.8 1.8 0 0 0 1.6 2.5h10.4a1.8 1.8 0 0 0 1.6-2.5L14 8V2" />
          <path d="M7.4 15h9.2M10 18h.01M13.5 19h.01" />
        </svg>
      )
    case 'Systems':
      return (
        <svg {...common}>
          <rect x="6" y="6" width="12" height="12" />
          <path d="M10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3" />
          <rect x="10" y="10" width="4" height="4" />
        </svg>
      )
  }
}
