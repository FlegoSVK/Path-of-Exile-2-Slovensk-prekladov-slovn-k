import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_AUDIO_SETTINGS,
  THEME_MUSIC_TITLE,
  THEME_MUSIC_URL,
  getMusicControlMeta,
  getSfxControlMeta,
  loadAudioSettings,
  persistAudioSettings,
  toggleMusicSetting,
  toggleSfxSetting,
} from './audioSettings';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

test('default audio settings enable both background music and UI SFX', () => {
  assert.deepEqual(DEFAULT_AUDIO_SETTINGS, {
    musicEnabled: true,
    sfxEnabled: true,
  });
});

test('toggling music and SFX works independently', () => {
  const step1 = toggleMusicSetting(DEFAULT_AUDIO_SETTINGS);
  assert.deepEqual(step1, { musicEnabled: false, sfxEnabled: true });

  const step2 = toggleSfxSetting(step1);
  assert.deepEqual(step2, { musicEnabled: false, sfxEnabled: false });

  const step3 = toggleMusicSetting(step2);
  assert.deepEqual(step3, { musicEnabled: true, sfxEnabled: false });
});

test('audio settings persist and reload cleanly from storage with safe fallbacks', () => {
  const storage = new MemoryStorage();
  assert.deepEqual(loadAudioSettings(storage), DEFAULT_AUDIO_SETTINGS);

  persistAudioSettings({ musicEnabled: false, sfxEnabled: true }, storage);
  assert.deepEqual(loadAudioSettings(storage), { musicEnabled: false, sfxEnabled: true });

  // Corrupt JSON falls back gracefully to defaults
  storage.setItem('poe2_sk_glossary_audio_v1', '{invalid json');
  assert.deepEqual(loadAudioSettings(storage), DEFAULT_AUDIO_SETTINGS);
});

test('Slovak tooltip and ARIA metadata reflect all music and SFX states', () => {
  const playingMeta = getMusicControlMeta(true, 'playing');
  assert.match(playingMeta.tooltipTitle, /Zapnutá/);
  assert.ok(playingMeta.tooltipHint.includes(THEME_MUSIC_TITLE));

  const awaitingMeta = getMusicControlMeta(true, 'awaiting-interaction');
  assert.match(awaitingMeta.tooltipTitle, /Pripravená/);
  assert.match(awaitingMeta.tooltipHint, /prvom kliknutí/);

  const mutedMeta = getMusicControlMeta(false, 'muted');
  assert.match(mutedMeta.tooltipTitle, /Vypnutá/);
  assert.ok(mutedMeta.tooltipHint.includes(THEME_MUSIC_TITLE));

  const sfxOn = getSfxControlMeta(true);
  assert.match(sfxOn.tooltipTitle, /Zapnuté/);
  assert.match(sfxOn.tooltipHint, /kopírovaní/);

  const sfxOff = getSfxControlMeta(false);
  assert.match(sfxOff.tooltipTitle, /Vypnuté/);
});

test('The Seed of Corruption MP3 asset exists locally in public/ and is non-empty', () => {
  const relativePath = THEME_MUSIC_URL.replace(/^\//, '');
  const diskPath = path.join(process.cwd(), 'public', relativePath);
  assert.ok(fs.existsSync(diskPath), `Missing audio asset at ${diskPath}`);
  const stat = fs.statSync(diskPath);
  assert.ok(stat.size > 100_000, `Expected full MP3 file, got ${stat.size} bytes`);
});
