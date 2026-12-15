export function PixelSub({ size = 84 }: { size?: number }) {
  return (
    <svg
      className="pixel-sub"
      viewBox="0 0 80 80"
      width={size}
      height={size}
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path d="M39 35 24 26v8l15 7v-6Z" fill="#ffd166" opacity="0.55" />
      <path d="M39 35 24 46v-8l15-7v4Z" fill="#ffd166" opacity="0.2" />
      <rect x="13" y="25" width="7" height="26" fill="#2b5470" />
      <rect x="20" y="20" width="38" height="38" rx="8" fill="#10253d" stroke="#4de3ff" strokeWidth="2" />
      <rect x="26" y="26" width="18" height="18" rx="4" fill="#071220" stroke="#8fd6f0" strokeWidth="2" />
      <rect x="31" y="31" width="8" height="8" fill="#4de3ff" />
      <rect x="48" y="28" width="5" height="7" fill="#ff5d8f" />
      <rect x="48" y="42" width="5" height="7" fill="#ff5d8f" />
      <rect x="58" y="32" width="6" height="14" fill="#ffd166" />
      <rect x="64" y="28" width="3" height="6" fill="#ffd166" opacity="0.7" />
      <rect x="64" y="44" width="3" height="6" fill="#ffd166" opacity="0.7" />
      <rect x="28" y="18" width="2" height="8" fill="#7d93b8" />
      <rect x="24" y="14" width="10" height="2" fill="#7d93b8" />
      <rect x="20" y="54" width="10" height="5" fill="#2b5470" />
      <rect x="42" y="54" width="10" height="5" fill="#2b5470" />
      <rect x="18" y="32" width="8" height="18" fill="#3a6b8f" opacity="0.7" />
    </svg>
  )
}
