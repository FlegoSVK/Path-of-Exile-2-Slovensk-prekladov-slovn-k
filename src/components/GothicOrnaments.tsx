export function CrestEmblem({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16 2.5L27.5 16L16 29.5L4.5 16L16 2.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M16 6.5L23.5 16L16 25.5L8.5 16L16 6.5Z"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.6"
      />
      <path
        d="M16 11L19.5 16L16 21L12.5 16L16 11Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
    </svg>
  );
}

export function OrnamentalRule({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#4A3B2C] to-[#C8A25A]/50" />
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[#C8A25A]/75 shrink-0">
        <path d="M7 1L13 7L7 13L1 7L7 1Z" stroke="currentColor" strokeWidth="1" />
        <path d="M7 4.2L9.8 7L7 9.8L4.2 7L7 4.2Z" fill="currentColor" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#4A3B2C] to-[#C8A25A]/50" />
    </div>
  );
}
