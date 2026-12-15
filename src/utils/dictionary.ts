import type {
  BuildDecodeResult,
  DecodedTextSegment,
  DictionaryEntry,
  DictionarySection,
  HighlightSegment,
  ParsedDictionary,
  SearchOptions,
  SuperGroupId,
} from '../types/dictionary';
import {
  hasEntryNoteContent,
  type EntryNotesMap,
  type NoteTag,
} from './entryNotes';

export interface SuperGroupMeta {
  id: SuperGroupId;
  label: string;
  accentClass: string;
}

export const SUPER_GROUPS: SuperGroupMeta[] = [
  { id: 'skills', label: 'Schopnosti a kúzla', accentClass: 'text-[#C85A5A]' },
  { id: 'classes', label: 'Triedy a Keystones', accentClass: 'text-[#E4C382]' },
  { id: 'items', label: 'Výstroj a platidlá', accentClass: 'text-[#C8A25A]' },
  { id: 'mechanics', label: 'Základy a mechaniky', accentClass: 'text-[#6C98C6]' },
  { id: 'world', label: 'Svet, bossovia a Endgame', accentClass: 'text-[#68A67D]' },
];

const SECTION_GROUP_MAP: Record<number, SuperGroupId> = {
  1: 'mechanics',
  2: 'mechanics',
  3: 'classes',
  4: 'items',
  5: 'skills',
  6: 'skills',
  7: 'skills',
  8: 'skills',
  9: 'skills',
  10: 'skills',
  11: 'skills',
  12: 'classes',
  13: 'skills',
  14: 'items',
  15: 'world',
  16: 'world',
  17: 'world',
  18: 'world',
  19: 'classes',
  20: 'items',
  21: 'skills',
  22: 'skills',
  23: 'skills',
  24: 'skills',
  25: 'skills',
  26: 'world',
  27: 'world',
  28: 'world',
};

const SECTION_SHORT_TITLES: Record<number, string> = {
  1: 'Základné pojmy a atribúty',
  2: 'Bojové mechaniky a stavy',
  3: 'Triedy a ascendencie (EA)',
  4: 'Zbrane, zbroj a talizmany',
  5: 'Bojovník — Kyjak a štít',
  6: 'Hraničiarka — Luk',
  7: 'Žoldnier — Kuša a granáty',
  8: 'Mních — Bojová palica',
  9: 'Čarodejka — Živelné kúzla',
  10: 'Čarodejnica — Okultné kúzla',
  11: 'Posilnenia ducha a meta',
  12: 'Keystones (Pasívny strom)',
  13: 'Kamene a podporné kamene',
  14: 'Platidlá, orby a remeslá',
  15: 'Lokality — Akty 1 až 3',
  16: 'Postavy a obchodníci (A1–3)',
  17: 'Bossovia kampane (A1–3)',
  18: 'Endgame — Atlas a bossovia',
  19: 'Nové triedy a ascendencie',
  20: 'Nové zbrane a výstroj',
  21: 'Lovkyňa — Kopija a zvieratá',
  22: 'Druid — Kúzla a premeny',
  23: 'Kalguurské kúzla',
  24: 'Šermiar — Meč a postoje',
  25: 'Tieň — Dýky a pasce',
  26: 'Ligy, rozšírenia a systémy',
  27: 'Lokality — Akty 4 až 6',
  28: 'Nové postavy a bossovia (A4–6)',
};

export interface SampleBuildPreset {
  id: string;
  title: string;
  subtitle: string;
  text: string;
}

export const SAMPLE_BUILDS: SampleBuildPreset[] = [
  {
    id: 'stormweaver-spark',
    title: 'Stormweaver Spark Archmage',
    subtitle: 'Čarodejka · Bleskové kúzla a Mana',
    text: `Class: Sorceress -> Stormweaver
Core Skills: Spark + Arcane Tempo + Controlled Destruction + Inspiration + Spell Echo
Secondary: Flame Wall + Orb of Storms + Mana Tempest + Conductivity + Lightning Conduit
Spirit & Meta: Archmage, Cast on Shock, Blink, Grim Feast
Keystones: Mind Over Matter, Eldritch Battery, Chaos Inoculation
Stats to scale: Maximum Mana, Mana Regeneration, Cast Speed, Lightning Damage, Shock, Energy Shield`,
  },
  {
    id: 'deadeye-lightning',
    title: 'Deadeye Lightning Arrow',
    subtitle: 'Hraničiarka · Luk a blesky',
    text: `Class: Ranger -> Deadeye
Main Clear: Lightning Arrow + Scattershot + Martial Tempo + Lightning Penetration + Primal Strikes
Boss Setup: Lightning Rod + Barrage + Orb of Storms + Voltaic Mark + Freezing Salvo
Spirit Buffs: Herald of Thunder, Herald of Ice, Wind Dancer, Ghost Dance
Keystones & Defences: Acrobatics, Evasion Rating, Deflect, Frenzy Charge, Critical Hit Chance, Attack Speed`,
  },
  {
    id: 'titan-slam',
    title: 'Titan Hammer & Armour Break',
    subtitle: 'Bojovník · Obojručný kyjak a ťažké omráčenie',
    text: `Class: Warrior -> Titan
Main Skills: Rolling Slam, Boneshatter, Armour Breaker, Sunder, Hammer of the Gods
Warcries & Totems: Seismic Cry, Infernal Cry, Ancestral Warrior Totem, Shockwave Totem
Supports: Fist of War, Brutality, Heft, Concentrated Effect, Overpower, Aftershock
Keystones: Giant's Blood, Resolute Technique, Unwavering Stance
Mechanics: Heavy Stun, Broken Armour, Bleed, Maximum Life, Armour, Fire Resistance`,
  },
  {
    id: 'monk-invoker',
    title: 'Invoker Ice Strike & Tempest Bell',
    subtitle: 'Mních · Bojová palica a živly',
    text: `Class: Monk -> Invoker
Core Combo: Ice Strike + Tempest Bell + Charged Staff + Killing Palm + Flicker Strike
Spirit Gems: Herald of Ice, Herald of Thunder, Combat Frenzy, Ghost Dance, Cast on Freeze
Supports: Martial Tempo, Close Combat, Cold Penetration, Pinpoint Critical, Concentrated Effect
Mechanics: Power Charge, Freeze, Chill, Shock, Energy Shield, Evasion, Critical Damage Bonus`,
  },
];

/**
 * Normalizes Slovak and English text for diacritic-insensitive, case-insensitive search.
 */
export function normalizeForSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function toNaturalTitleCase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  // Convert shouting uppercase Slovak section titles into natural sentence/title case
  const lower = trimmed.toLocaleLowerCase('sk');
  const capitalized = lower.charAt(0).toLocaleUpperCase('sk') + lower.slice(1);
  // Restore well-known proper nouns / acronyms
  return capitalized
    .replace(/\bkeystones\b/gi, 'Keystones')
    .replace(/\bearly access\b/gi, 'Early Access')
    .replace(/\bendgame\b/gi, 'Endgame')
    .replace(/\batlas\b/gi, 'Atlas')
    .replace(/\bbojovníka\b/gi, 'Bojovníka')
    .replace(/\bhraničiarky\b/gi, 'Hraničiarky')
    .replace(/\bžoldniera\b/gi, 'Žoldniera')
    .replace(/\bmnícha\b/gi, 'Mnícha')
    .replace(/\bčarodejky\b/gi, 'Čarodejky')
    .replace(/\bčarodejnice\b/gi, 'Čarodejnice')
    .replace(/\blovkyne\b/gi, 'Lovkyne')
    .replace(/\bdruida\b/gi, 'Druida')
    .replace(/\bšermiara\b/gi, 'Šermiara')
    .replace(/\btieňa\b/gi, 'Tieňa')
    .replace(/\bakty\b/gi, 'Akty');
}

function extractVersionInfo(headerBody: string): {
  cleanTitle: string;
  versionLabel: string;
  era: 'ea' | 'post-ea';
} {
  // Match parenthesized version like (v0.1.0) or (v0.2 – v1.0.0)
  const parenMatch = headerBody.match(/\s*\((v[^)]+)\)\s*$/i);
  if (parenMatch) {
    const versionLabel = parenMatch[1].trim();
    const cleanTitle = headerBody.slice(0, parenMatch.index).trim();
    const era: 'ea' | 'post-ea' = versionLabel === 'v0.1.0' ? 'ea' : 'post-ea';
    return { cleanTitle, versionLabel, era };
  }

  // Match trailing unparenthesized version like "v0.2 – v1.0.0"
  const trailingMatch = headerBody.match(/\s+(v\d+\.\d+(?:\.\d+)?(?:\s*[–-]\s*v\d+\.\d+(?:\.\d+)?)?)\s*$/i);
  if (trailingMatch) {
    const versionLabel = trailingMatch[1].trim();
    const cleanTitle = headerBody.slice(0, trailingMatch.index).trim();
    const era: 'ea' | 'post-ea' = versionLabel === 'v0.1.0' ? 'ea' : 'post-ea';
    return { cleanTitle, versionLabel, era };
  }

  return { cleanTitle: headerBody.trim(), versionLabel: 'v1.0.0', era: 'post-ea' };
}

/**
 * Parses the raw Path of Exile 2 Slovak dictionary .txt file into structured sections and entries.
 */
export function parseDictionaryText(rawText: string): ParsedDictionary {
  const lines = rawText.split(/\r?\n/);
  const sections: DictionarySection[] = [];
  const entries: DictionaryEntry[] = [];

  let version = 'v1.0.0';
  let source = 'Early Access (v0.1–v0.5) + Plná verzia v1.0.0 Conquerors of Wraeclast';

  let currentSection: DictionarySection | null = null;
  let order = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#')) {
      if (line.includes('Verzia dát:')) {
        const verMatch = line.match(/Verzia dát:\s*([^|]+)/i);
        if (verMatch) version = verMatch[1].trim();
      }
      if (line.includes('Zdroj:')) {
        const srcMatch = line.match(/Zdroj:\s*(.+)$/i);
        if (srcMatch) source = srcMatch[1].trim();
      }

      const secMatch = line.match(/^#\s*---\s*(\d+)\.\s*(.+?)\s*---\s*$/);
      if (secMatch) {
        const secId = Number.parseInt(secMatch[1], 10);
        const rawBody = secMatch[2].trim();
        const { cleanTitle, versionLabel, era } = extractVersionInfo(rawBody);
        const group: SuperGroupId = SECTION_GROUP_MAP[secId] ?? 'mechanics';
        const title = toNaturalTitleCase(cleanTitle);
        const shortTitle = SECTION_SHORT_TITLES[secId] ?? title;

        currentSection = {
          id: secId,
          rawTitle: rawBody,
          title,
          shortTitle,
          versionLabel,
          era,
          group,
          count: 0,
        };
        sections.push(currentSection);
      }
      continue;
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;

    const en = line.slice(0, eqIdx).trim();
    const sk = line.slice(eqIdx + 1).trim();
    if (!en || !sk) continue;

    if (!currentSection) {
      currentSection = {
        id: 0,
        rawTitle: 'Všeobecné',
        title: 'Všeobecné',
        shortTitle: 'Všeobecné',
        versionLabel: 'v1.0.0',
        era: 'ea',
        group: 'mechanics',
        count: 0,
      };
      sections.push(currentSection);
    }

    order += 1;
    currentSection.count += 1;

    entries.push({
      id: `${currentSection.id}-${order}`,
      order,
      en,
      sk,
      enNorm: normalizeForSearch(en),
      skNorm: normalizeForSearch(sk),
      sectionId: currentSection.id,
      sectionTitle: currentSection.title,
      sectionShortTitle: currentSection.shortTitle,
      versionLabel: currentSection.versionLabel,
      era: currentSection.era,
      group: currentSection.group,
    });
  }

  return {
    meta: { version, source },
    sections,
    entries,
  };
}

function scoreFieldMatch(fieldNorm: string, queryNorm: string, tokens: string[]): number {
  if (!queryNorm) return 1;
  if (fieldNorm === queryNorm) return 1000;
  if (fieldNorm.startsWith(queryNorm)) return 750 - Math.min(fieldNorm.length, 100);

  const wordBoundaryIdx = fieldNorm.indexOf(` ${queryNorm}`);
  if (wordBoundaryIdx !== -1) return 550 - Math.min(wordBoundaryIdx, 100);

  const subIdx = fieldNorm.indexOf(queryNorm);
  if (subIdx !== -1) return 400 - Math.min(subIdx, 100);

  // Multi-word token matching (all tokens must appear in any order)
  if (tokens.length > 1) {
    let allPresent = true;
    let tokenScore = 0;
    for (const token of tokens) {
      const idx = fieldNorm.indexOf(token);
      if (idx === -1) {
        allPresent = false;
        break;
      }
      tokenScore += idx === 0 || fieldNorm[idx - 1] === ' ' ? 90 : 50;
    }
    if (allPresent) return 200 + tokenScore;
  }

  // Gentle subsequence fallback for queries >= 4 chars (helps with minor typos/abbreviations like "ltng")
  if (queryNorm.length >= 4 && tokens.length === 1) {
    let qi = 0;
    for (let i = 0; i < fieldNorm.length && qi < queryNorm.length; i += 1) {
      if (fieldNorm[i] === queryNorm[qi]) qi += 1;
    }
    if (qi === queryNorm.length) {
      const compactness = queryNorm.length / Math.max(fieldNorm.length, 1);
      if (compactness >= 0.45) {
        return Math.round(100 * compactness);
      }
    }
  }

  return 0;
}

/**
 * Filters, scores, and sorts dictionary entries based on query, direction, category, era, and pinned state.
 */
export function searchEntries(
  entries: DictionaryEntry[],
  options: SearchOptions
): DictionaryEntry[] {
  const queryNorm = normalizeForSearch(options.query);
  const tokens = queryNorm ? queryNorm.split(' ').filter(Boolean) : [];

  const selectedTagIds = options.selectedTagIds ?? [];
  const tagNameMap = new Map<string, string>();
  if (options.noteTags) {
    for (const tag of options.noteTags) {
      tagNameMap.set(tag.id, tag.name);
    }
  }

  const scored: Array<{ entry: DictionaryEntry; score: number }> = [];

  for (const entry of entries) {
    if (options.sectionId !== null && entry.sectionId !== options.sectionId) continue;
    if (options.group !== 'all' && entry.group !== options.group) continue;
    if (options.era !== 'all' && entry.era !== options.era) continue;
    if (options.onlyPinned && (!options.pinnedIds || !options.pinnedIds.has(entry.id))) {
      continue;
    }

    const noteRecord = options.entryNotes?.[entry.id];
    const hasNote = hasEntryNoteContent(noteRecord);
    if (options.onlyWithNotes && !hasNote) {
      continue;
    }

    if (selectedTagIds.length > 0) {
      const entryTagIds = noteRecord?.tagIds ?? [];
      if (!selectedTagIds.some((tagId) => entryTagIds.includes(tagId))) {
        continue;
      }
    }

    if (!queryNorm) {
      scored.push({ entry, score: 1 });
      continue;
    }

    let score = 0;
    if (options.direction === 'en' || options.direction === 'both') {
      score = Math.max(score, scoreFieldMatch(entry.enNorm, queryNorm, tokens));
    }
    if (options.direction === 'sk' || options.direction === 'both') {
      score = Math.max(score, scoreFieldMatch(entry.skNorm, queryNorm, tokens));
    }

    // Also allow combined EN + SK multi-token searches in 'both' mode
    if (score === 0 && options.direction === 'both' && tokens.length > 1) {
      const combined = `${entry.enNorm} ${entry.skNorm}`;
      if (tokens.every((t) => combined.includes(t))) {
        score = 180;
      }
    }

    // Allow finding entries by user-written notes or attached tag names (ranked below EN/SK matches)
    if (score === 0 && noteRecord && hasNote) {
      const tagNamesText = noteRecord.tagIds
        .map((id) => tagNameMap.get(id) ?? '')
        .filter(Boolean)
        .join(' ');
      const searchableNote = `${noteRecord.text} ${tagNamesText}`.trim();
      if (searchableNote) {
        const noteNorm = normalizeForSearch(searchableNote);
        const noteScore = scoreFieldMatch(noteNorm, queryNorm, tokens);
        if (noteScore > 0) {
          score = Math.max(50, Math.round(noteScore * 0.35));
        }
      }
    }

    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => {
    if (options.sort === 'en-asc') {
      return a.entry.en.localeCompare(b.entry.en, 'en');
    }
    if (options.sort === 'sk-asc') {
      return a.entry.sk.localeCompare(b.entry.sk, 'sk');
    }
    if (options.sort === 'order') {
      return a.entry.order - b.entry.order;
    }
    // Relevance mode (default)
    if (queryNorm && b.score !== a.score) {
      return b.score - a.score;
    }
    return a.entry.order - b.entry.order;
  });

  return scored.map((item) => item.entry);
}

/**
 * Produces highlight segments for diacritic-insensitive search matches inside original text.
 */
export function getHighlightSegments(text: string, query: string): HighlightSegment[] {
  const queryNorm = normalizeForSearch(query);
  if (!queryNorm) return [{ text, match: false }];

  // Build index map from normalized characters back to original UTF-16 code units
  const origChars = Array.from(text);
  const normChars: string[] = [];
  const normToOrigStart: number[] = [];
  const normToOrigEnd: number[] = [];

  let offset = 0;
  for (const ch of origChars) {
    const chLen = ch.length;
    const stripped = ch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[’'`]/g, "'");
    for (const nc of stripped) {
      normChars.push(nc);
      normToOrigStart.push(offset);
      normToOrigEnd.push(offset + chLen);
    }
    offset += chLen;
  }

  const normStr = normChars.join('');
  const tokens = queryNorm.split(' ').filter((t) => t.length >= 2);
  const searchNeedles = normStr.includes(queryNorm)
    ? [queryNorm]
    : tokens.length > 0
      ? tokens
      : [queryNorm];

  const ranges: Array<[number, number]> = [];
  for (const needle of searchNeedles) {
    let startIdx = 0;
    while (startIdx < normStr.length) {
      const found = normStr.indexOf(needle, startIdx);
      if (found === -1) break;
      const origStart = normToOrigStart[found];
      const origEnd = normToOrigEnd[found + needle.length - 1];
      if (origStart !== undefined && origEnd !== undefined) {
        ranges.push([origStart, origEnd]);
      }
      startIdx = found + needle.length;
    }
  }

  if (ranges.length === 0) return [{ text, match: false }];

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const prev = merged[merged.length - 1];
    if (!prev || range[0] > prev[1]) {
      merged.push([...range]);
    } else {
      prev[1] = Math.max(prev[1], range[1]);
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), match: false });
    }
    segments.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }

  return segments;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return /[\p{L}\p{N}]/u.test(ch);
}

/**
 * Decodes an English Path of Exile 2 build guide snippet using deterministic
 * longest-match-first matching against the official community glossary.
 */
export function decodeBuildText(
  inputText: string,
  entries: DictionaryEntry[]
): BuildDecodeResult {
  if (!inputText.trim() || entries.length === 0) {
    return { segments: inputText ? [{ text: inputText }] : [], matches: [], totalHits: 0 };
  }

  // Deduplicate by lowercase English term (preferring earlier/more specific skill/mechanic order)
  const termMap = new Map<string, DictionaryEntry>();
  for (const entry of entries) {
    const key = entry.en.toLowerCase();
    // Skip very short generic single words that could cause noise only if <= 2 chars (none in PoE2 dict except Sin/Rog/Una — keep >= 3)
    if (key.length < 3) continue;
    if (!termMap.has(key)) {
      termMap.set(key, entry);
    }
  }

  // Sort longest English phrases first so "Lightning Arrow" matches before "Arrow" or "Lightning"
  const sortedKeys = Array.from(termMap.keys()).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(sortedKeys.map(escapeRegExp).join('|'), 'gi');

  const segments: DecodedTextSegment[] = [];
  const counts = new Map<string, { entry: DictionaryEntry; occurrences: number }>();

  let lastIndex = 0;
  let totalHits = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(inputText)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const prevChar = start > 0 ? inputText[start - 1] : undefined;
    const nextChar = end < inputText.length ? inputText[end] : undefined;

    // Enforce Unicode word boundaries so "Arc" never matches inside "March" or "Archmage"
    if (isWordChar(prevChar) || isWordChar(nextChar)) {
      continue;
    }

    const entry = termMap.get(match[0].toLowerCase());
    if (!entry) continue;

    if (start > lastIndex) {
      segments.push({ text: inputText.slice(lastIndex, start) });
    }
    segments.push({ text: match[0], entry });
    lastIndex = end;
    totalHits += 1;

    const existing = counts.get(entry.id);
    if (existing) {
      existing.occurrences += 1;
    } else {
      counts.set(entry.id, { entry, occurrences: 1 });
    }
  }

  if (lastIndex < inputText.length) {
    segments.push({ text: inputText.slice(lastIndex) });
  }

  return {
    segments,
    matches: Array.from(counts.values()),
    totalHits,
  };
}

/**
 * Generates an RFC-4180 compliant CSV string with UTF-8 BOM for Slovak characters in Excel.
 */
export function exportEntriesToCsv(
  entries: DictionaryEntry[],
  entryNotes?: EntryNotesMap,
  noteTags?: NoteTag[]
): string {
  const escapeCell = (val: string) => {
    const safe = val.replace(/"/g, '""');
    return /[",\n\r;]/.test(safe) ? `"${safe}"` : safe;
  };

  const tagNameMap = new Map<string, string>();
  if (noteTags) {
    for (const tag of noteTags) {
      tagNameMap.set(tag.id, tag.name);
    }
  }

  const hasAnyNotes =
    Boolean(entryNotes) &&
    entries.some((e) => hasEntryNoteContent(entryNotes?.[e.id]));

  const hasAnyTags =
    Boolean(entryNotes) &&
    entries.some((e) => (entryNotes?.[e.id]?.tagIds.length ?? 0) > 0);

  const headerCols = ['Originál (EN)', 'Slovenský preklad (SK)', 'Kategória', 'Verzia'];
  if (hasAnyTags) {
    headerCols.push('Tagy');
  }
  if (hasAnyNotes) {
    headerCols.push('Poznámka');
  }
  const header = headerCols.join(',');

  const rows = entries.map((e) => {
    const noteRecord = entryNotes?.[e.id];
    const cols = [
      escapeCell(e.en),
      escapeCell(e.sk),
      escapeCell(e.sectionShortTitle),
      escapeCell(e.versionLabel),
    ];
    if (hasAnyTags) {
      const tagLabels = (noteRecord?.tagIds ?? [])
        .map((id) => tagNameMap.get(id) ?? id)
        .join(', ');
      cols.push(escapeCell(tagLabels));
    }
    if (hasAnyNotes) {
      cols.push(escapeCell(noteRecord?.text ?? ''));
    }
    return cols.join(',');
  });

  return `\uFEFF${[header, ...rows].join('\n')}`;
}

/**
 * Formats entries as a clean copyable text cheat sheet (EN = SK).
 */
export function formatEntriesCheatSheet(
  entries: DictionaryEntry[],
  title?: string,
  entryNotes?: EntryNotesMap,
  noteTags?: NoteTag[]
): string {
  const tagNameMap = new Map<string, string>();
  if (noteTags) {
    for (const tag of noteTags) {
      tagNameMap.set(tag.id, tag.name);
    }
  }

  const lines: string[] = [];
  if (title) {
    lines.push(`=== ${title} (Path of Exile 2 SK) ===`);
    lines.push('');
  }
  for (const entry of entries) {
    const noteRecord = entryNotes?.[entry.id];
    const base = `${entry.en} = ${entry.sk}  [${entry.sectionShortTitle}]`;
    const tagLabels = (noteRecord?.tagIds ?? [])
      .map((id) => tagNameMap.get(id))
      .filter((n): n is string => Boolean(n));
    const tagPrefix = tagLabels.length > 0 ? `(${tagLabels.join(', ')})` : '';
    const noteText = noteRecord?.text?.trim() ?? '';
    const suffix = [tagPrefix, noteText].filter(Boolean).join(' ');
    lines.push(suffix ? `${base} — ${suffix}` : base);
  }
  return lines.join('\n');
}
