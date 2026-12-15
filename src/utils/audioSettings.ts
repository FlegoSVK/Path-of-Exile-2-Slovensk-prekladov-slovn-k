export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

export type MusicPlaybackStatus = 'playing' | 'awaiting-interaction' | 'muted';

export interface AudioControlMeta {
  tooltipTitle: string;
  tooltipHint: string;
  ariaLabel: string;
}

export const THEME_MUSIC_URL =
  '/assets/aistudio/Path_of_Exile_2_-_The_Seed_Of_Corruption__Main_Login_Theme___Preview__2464f4d6.mp3';

export const THEME_MUSIC_TITLE = 'The Seed of Corruption';

const AUDIO_SETTINGS_STORAGE_KEY = 'poe2_sk_glossary_audio_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  musicEnabled: true,
  sfxEnabled: true,
};

export function toggleMusicSetting(settings: AudioSettings): AudioSettings {
  return {
    ...settings,
    musicEnabled: !settings.musicEnabled,
  };
}

export function toggleSfxSetting(settings: AudioSettings): AudioSettings {
  return {
    ...settings,
    sfxEnabled: !settings.sfxEnabled,
  };
}

export function getMusicControlMeta(
  musicEnabled: boolean,
  status: MusicPlaybackStatus
): AudioControlMeta {
  if (!musicEnabled) {
    return {
      tooltipTitle: 'Hudba v pozadí: Vypnutá',
      tooltipHint: `Kliknutím spustíš „${THEME_MUSIC_TITLE}“ v nekonečnej slučke`,
      ariaLabel: 'Hudba v pozadí je vypnutá — kliknutím zapneš hudbu Path of Exile 2',
    };
  }

  if (status === 'awaiting-interaction') {
    return {
      tooltipTitle: 'Hudba v pozadí: Pripravená',
      tooltipHint: `„${THEME_MUSIC_TITLE}“ sa spustí pri prvom kliknutí · kliknutím sem ju vypneš`,
      ariaLabel: 'Hudba v pozadí je zapnutá (čaká na interakciu) — kliknutím ju vypneš',
    };
  }

  return {
    tooltipTitle: 'Hudba v pozadí: Zapnutá',
    tooltipHint: `Hrá „${THEME_MUSIC_TITLE}“ (slučka) · kliknutím hudbu vypneš`,
    ariaLabel: 'Hudba v pozadí hrá — kliknutím vypneš hudbu Path of Exile 2',
  };
}

export function getSfxControlMeta(sfxEnabled: boolean): AudioControlMeta {
  if (sfxEnabled) {
    return {
      tooltipTitle: 'Zvukové efekty (UI SFX): Zapnuté',
      tooltipHint: 'Zvuky pri kopírovaní pojmov a prepínaní záložiek · kliknutím vypneš',
      ariaLabel: 'Zvukové efekty sú zapnuté — kliknutím ich vypneš',
    };
  }

  return {
    tooltipTitle: 'Zvukové efekty (UI SFX): Vypnuté',
    tooltipHint: 'Kliknutím zapneš zvuky pri kopírovaní a prepínaní záložiek',
    ariaLabel: 'Zvukové efekty sú vypnuté — kliknutím ich zapneš',
  };
}

export function loadAudioSettings(storage?: Pick<Storage, 'getItem'>): AudioSettings {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return { ...DEFAULT_AUDIO_SETTINGS };

    const raw = store.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_AUDIO_SETTINGS };
    }

    const record = parsed as Record<string, unknown>;
    return {
      musicEnabled:
        typeof record.musicEnabled === 'boolean'
          ? record.musicEnabled
          : DEFAULT_AUDIO_SETTINGS.musicEnabled,
      sfxEnabled:
        typeof record.sfxEnabled === 'boolean'
          ? record.sfxEnabled
          : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function persistAudioSettings(
  settings: AudioSettings,
  storage?: Pick<Storage, 'setItem'>
): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
