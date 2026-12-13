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
      <rect x="1.5" y="1.5" width="61" height="61" rx="18" fill="#071b2c" stroke="#2b5470" strokeWidth="2" />
      <circle cx="32" cy="29" r="11.5" fill="none" stroke="#7ef0d0" strokeWidth="2.4" />
      <ellipse
        cx="32"
        cy="29"
        rx="20"
        ry="6.4"
        fill="none"
        stroke="#ffd166"
        strokeWidth="2"
        opacity="0.9"
        transform="rotate(-28 32 29)"
      />
      <ellipse
        cx="32"
        cy="29"
        rx="20"
        ry="6.4"
        fill="none"
        stroke="#ff9b7a"
        strokeWidth="2"
        opacity="0.7"
        transform="rotate(34 32 29)"
      />
      <circle cx="32" cy="29" r="2.6" fill="#7ef0d0" />
      <path
        d="M32 45v7m-5-5.5 5 6 5-6"
        fill="none"
        stroke="#7ef0d0"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="wordmark">
      <strong>BENTHIC</strong>
      {compact ? null : <span>a STEM knowledge dive</span>}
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
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  switch (category) {
    case 'Physics':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2.2" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-28 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(32 12 12)" />
        </svg>
      )
    case 'Chemistry':
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v6L5.2 18a2 2 0 0 0 1.8 3h10a2 2 0 0 0 1.8-3L14 9V3" />
          <path d="M7.5 15h9" />
          <circle cx="10" cy="17.5" r="1" />
          <circle cx="14" cy="19" r="0.9" />
        </svg>
      )
    case 'Biology':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 3.5c2.8 3 2.8 5.2 0 8.5M20.5 12c-3 2.6-5.4 2.6-8.5 0M12 20.5c-2.8-3-2.8-5.2 0-8.5M3.5 12c3-2.6 5.4-2.6 8.5 0" />
        </svg>
      )
    case 'Mathematics':
      return (
        <svg {...common}>
          <path d="M5 5h14M5 19h14M9 9.5 15 19M15 9.5 9 19" />
        </svg>
      )
    case 'Engineering':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
        </svg>
      )
    case 'Science':
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v5.5L5.6 18a1.8 1.8 0 0 0 1.6 2.6h9.6a1.8 1.8 0 0 0 1.6-2.6L14 8.5V3" />
          <path d="M8.2 15.5h7.6M10 18.5h.01M13.4 17.6h.01" />
        </svg>
      )
  }
}
