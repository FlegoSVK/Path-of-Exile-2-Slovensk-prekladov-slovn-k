export type BackgroundMode = 'on' | 'paused' | 'off';

const BG_MODE_STORAGE_KEY = 'poe2_sk_glossary_bg_mode_v1';

export interface BackgroundModeMeta {
  stateLabel: string;
  nextActionLabel: string;
  tooltipTitle: string;
  tooltipHint: string;
  ariaLabel: string;
}

/**
 * Cycles background state in the exact 3-step sequence:
 * 1st press: on -> paused (freezes wave animation)
 * 2nd press: paused -> off (disables 3D WebGL background)
 * 3rd press: off -> on (re-enables animated 3D background)
 */
export function getNextBackgroundMode(current: BackgroundMode): BackgroundMode {
  if (current === 'on') return 'paused';
  if (current === 'paused') return 'off';
  return 'on';
}

export function getBackgroundModeMeta(mode: BackgroundMode): BackgroundModeMeta {
  switch (mode) {
    case 'on':
      return {
        stateLabel: 'Zapnuté',
        nextActionLabel: 'Pozastaviť pozadie',
        tooltipTitle: 'Animované pozadie: Zapnuté',
        tooltipHint: '1. klik pozastaví · 2. vypne · 3. zapne',
        ariaLabel: 'Pozadie je zapnuté — kliknutím pozastavíš animáciu pozadia',
      };
    case 'paused':
      return {
        stateLabel: 'Pozastavené',
        nextActionLabel: 'Vypnúť pozadie',
        tooltipTitle: 'Animované pozadie: Pozastavené',
        tooltipHint: 'Kliknutím pozadie úplne vypneš',
        ariaLabel: 'Pozadie je pozastavené — kliknutím pozadie úplne vypneš',
      };
    case 'off':
      return {
        stateLabel: 'Vypnuté',
        nextActionLabel: 'Zapnúť pozadie',
        tooltipTitle: 'Animované pozadie: Vypnuté',
        tooltipHint: 'Kliknutím animované pozadie znova zapneš',
        ariaLabel: 'Pozadie je vypnuté — kliknutím znova zapneš animované pozadie',
      };
  }
}

export function loadBackgroundMode(): BackgroundMode {
  try {
    const stored = window.localStorage.getItem(BG_MODE_STORAGE_KEY);
    if (stored === 'on' || stored === 'paused' || stored === 'off') {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return 'on';
}

export function persistBackgroundMode(mode: BackgroundMode): void {
  try {
    window.localStorage.setItem(BG_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}
