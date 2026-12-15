import { useState } from 'react';
import { getOrbIconPath } from '../utils/orbIcons';

interface OrbIconSlotProps {
  enName: string;
  size?: 'sm' | 'md';
}

export function OrbIconSlot({ enName, size = 'md' }: OrbIconSlotProps) {
  const iconPath = getOrbIconPath(enName);
  const [failed, setFailed] = useState(false);

  if (!iconPath || failed) {
    return null;
  }

  const sizeClass = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';

  return (
    <span
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-[4px] border border-[#4A3B2C]/80 bg-[#0D0A08] p-0.5 shadow-inner group-hover:border-[#C8A25A]/75 transition-colors`}
    >
      <img
        src={iconPath}
        alt={`Ikona ${enName}`}
        width={32}
        height={32}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain select-none"
      />
    </span>
  );
}
