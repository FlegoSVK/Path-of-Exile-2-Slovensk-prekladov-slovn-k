export type NoteTagColorId =
  | 'gold'
  | 'crimson'
  | 'sapphire'
  | 'emerald'
  | 'amethyst'
  | 'copper';

export interface NoteTagColorMeta {
  id: NoteTagColorId;
  label: string;
  swatchHex: string;
  chipClass: string;
  chipActiveClass: string;
  borderAccentClass: string;
}

export const NOTE_TAG_COLORS: NoteTagColorMeta[] = [
  {
    id: 'gold',
    label: 'Zlato',
    swatchHex: '#C8A25A',
    chipClass: 'border-[#5D4928] bg-[#241C12] text-[#E6CA8E]',
    chipActiveClass: 'border-[#C8A25A] bg-[#332717] text-[#FCE6B4]',
    borderAccentClass: 'border-[#C8A25A]/80',
  },
  {
    id: 'crimson',
    label: 'Rubín',
    swatchHex: '#C85A5A',
    chipClass: 'border-[#663030] bg-[#241313] text-[#E8AAAA]',
    chipActiveClass: 'border-[#C85A5A] bg-[#361A1A] text-[#FFD0D0]',
    borderAccentClass: 'border-[#C85A5A]/80',
  },
  {
    id: 'sapphire',
    label: 'Zafír',
    swatchHex: '#6C98C6',
    chipClass: 'border-[#334F6D] bg-[#131C26] text-[#B3D1F0]',
    chipActiveClass: 'border-[#6C98C6] bg-[#1B2A3A] text-[#DCEBFF]',
    borderAccentClass: 'border-[#6C98C6]/80',
  },
  {
    id: 'emerald',
    label: 'Smaragd',
    swatchHex: '#68A67D',
    chipClass: 'border-[#315C41] bg-[#122017] text-[#AFDDC0]',
    chipActiveClass: 'border-[#68A67D] bg-[#1A3122] text-[#D7F5E1]',
    borderAccentClass: 'border-[#68A67D]/80',
  },
  {
    id: 'amethyst',
    label: 'Ametyst',
    swatchHex: '#A374C8',
    chipClass: 'border-[#573B6E] bg-[#1D1425] text-[#D6B8EE]',
    chipActiveClass: 'border-[#A374C8] bg-[#2B1D38] text-[#EEDBFF]',
    borderAccentClass: 'border-[#A374C8]/80',
  },
  {
    id: 'copper',
    label: 'Meď',
    swatchHex: '#CC814A',
    chipClass: 'border-[#6B4224] bg-[#241810] text-[#ECC09D]',
    chipActiveClass: 'border-[#CC814A] bg-[#362215] text-[#FFE0C7]',
    borderAccentClass: 'border-[#CC814A]/80',
  },
];

export const NOTE_TAG_COLOR_MAP: Record<NoteTagColorId, NoteTagColorMeta> =
  NOTE_TAG_COLORS.reduce(
    (acc, meta) => {
      acc[meta.id] = meta;
      return acc;
    },
    {} as Record<NoteTagColorId, NoteTagColorMeta>
  );

export interface NoteTag {
  id: string;
  name: string;
  color: NoteTagColorId;
}

export interface EntryNoteRecord {
  text: string;
  tagIds: string[];
}

export type EntryNotesMap = Record<string, EntryNoteRecord>;

const ENTRY_NOTES_STORAGE_KEY = 'poe2_sk_glossary_entry_notes_v1';
const NOTE_TAGS_STORAGE_KEY = 'poe2_sk_glossary_note_tags_v1';

export const MAX_ENTRY_NOTE_LENGTH = 500;
export const MAX_TAG_NAME_LENGTH = 28;

export const DEFAULT_NOTE_TAGS: NoteTag[] = [
  { id: 'tag-core', name: 'Jadro buildu', color: 'gold' },
  { id: 'tag-boss', name: 'Na bossov', color: 'crimson' },
  { id: 'tag-clear', name: 'Čistenie máp', color: 'emerald' },
  { id: 'tag-leveling', name: 'Kampaň', color: 'sapphire' },
];

export function isValidTagColor(value: unknown): value is NoteTagColorId {
  return typeof value === 'string' && value in NOTE_TAG_COLOR_MAP;
}

function normalizeTagCompare(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Cleans user note text while preserving readable single-line / short spacing.
 */
export function normalizeNoteText(rawText: string): string {
  return rawText
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_ENTRY_NOTE_LENGTH);
}

/**
 * Cleans custom tag name input.
 */
export function normalizeTagName(rawName: string): string {
  return rawName
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TAG_NAME_LENGTH);
}

/**
 * Checks whether an entry note record has either non-empty text or at least one tag.
 */
export function hasEntryNoteContent(record: EntryNoteRecord | undefined): boolean {
  if (!record) return false;
  return record.text.trim().length > 0 || record.tagIds.length > 0;
}

/**
 * Creates a new custom colored tag with validation against empty or duplicate names.
 */
export function createNoteTag(
  existingTags: NoteTag[],
  rawName: string,
  color: NoteTagColorId
): { tags: NoteTag[]; created: NoteTag | null; error?: string } {
  const name = normalizeTagName(rawName);
  if (!name) {
    return { tags: existingTags, created: null, error: 'Zadaj názov tagu.' };
  }

  const normalizedKey = normalizeTagCompare(name);
  if (existingTags.some((t) => normalizeTagCompare(t.name) === normalizedKey)) {
    return {
      tags: existingTags,
      created: null,
      error: 'Tag s týmto názvom už existuje.',
    };
  }

  const safeColor: NoteTagColorId = isValidTagColor(color) ? color : 'gold';
  const created: NoteTag = {
    id: `tag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    color: safeColor,
  };

  return {
    tags: [...existingTags, created],
    created,
  };
}

/**
 * Deletes a custom tag and strips it from all entry notes (removing tag-only notes that become empty).
 */
export function deleteNoteTag(
  existingTags: NoteTag[],
  notes: EntryNotesMap,
  tagId: string
): { tags: NoteTag[]; notes: EntryNotesMap } {
  const nextTags = existingTags.filter((t) => t.id !== tagId);
  let notesChanged = false;
  const nextNotes: EntryNotesMap = {};

  for (const [entryId, record] of Object.entries(notes)) {
    if (!record.tagIds.includes(tagId)) {
      nextNotes[entryId] = record;
      continue;
    }
    notesChanged = true;
    const filteredTagIds = record.tagIds.filter((id) => id !== tagId);
    if (record.text.trim().length > 0 || filteredTagIds.length > 0) {
      nextNotes[entryId] = {
        text: record.text,
        tagIds: filteredTagIds,
      };
    }
  }

  return {
    tags: nextTags,
    notes: notesChanged ? nextNotes : notes,
  };
}

/**
 * Returns a new notes map with the entry note text and tags updated, or removed if both are empty.
 */
export function upsertEntryNote(
  notes: EntryNotesMap,
  entryId: string,
  rawText: string,
  tagIds?: string[]
): EntryNotesMap {
  const cleanedText = normalizeNoteText(rawText);
  const existing = notes[entryId];
  const resolvedTagIds = Array.from(
    new Set(
      (tagIds ?? existing?.tagIds ?? []).filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      )
    )
  );

  if (!cleanedText && resolvedTagIds.length === 0) {
    return deleteEntryNote(notes, entryId);
  }

  if (
    existing &&
    existing.text === cleanedText &&
    existing.tagIds.length === resolvedTagIds.length &&
    existing.tagIds.every((id, idx) => id === resolvedTagIds[idx])
  ) {
    return notes;
  }

  return {
    ...notes,
    [entryId]: {
      text: cleanedText,
      tagIds: resolvedTagIds,
    },
  };
}

/**
 * Toggles a single tag on an entry note record.
 */
export function toggleEntryTag(
  notes: EntryNotesMap,
  entryId: string,
  tagId: string
): EntryNotesMap {
  const existing = notes[entryId];
  const currentTags = existing?.tagIds ?? [];
  const nextTags = currentTags.includes(tagId)
    ? currentTags.filter((id) => id !== tagId)
    : [...currentTags, tagId];

  return upsertEntryNote(notes, entryId, existing?.text ?? '', nextTags);
}

/**
 * Returns a new notes map without the given entryId.
 */
export function deleteEntryNote(
  notes: EntryNotesMap,
  entryId: string
): EntryNotesMap {
  if (!(entryId in notes)) {
    return notes;
  }
  const next: EntryNotesMap = { ...notes };
  delete next[entryId];
  return next;
}

/**
 * Counts how many dictionary entries currently have a note or at least one tag.
 */
export function countEntryNotes(notes: EntryNotesMap): number {
  let count = 0;
  for (const record of Object.values(notes)) {
    if (hasEntryNoteContent(record)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Counts how many entries carry each tagId.
 */
export function countNotesByTag(notes: EntryNotesMap): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const record of Object.values(notes)) {
    for (const tagId of record.tagIds) {
      counts[tagId] = (counts[tagId] ?? 0) + 1;
    }
  }
  return counts;
}

/**
 * Parses raw stored JSON for entry notes, seamlessly migrating legacy string notes into EntryNoteRecord.
 */
export function parseStoredEntryNotes(raw: unknown): EntryNotesMap {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const cleanMap: EntryNotesMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof key !== 'string' || !key) continue;

    // Legacy v1 string format migration
    if (typeof val === 'string') {
      const cleaned = normalizeNoteText(val);
      if (cleaned) {
        cleanMap[key] = { text: cleaned, tagIds: [] };
      }
      continue;
    }

    // Structured EntryNoteRecord format
    if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
      const rec = val as Record<string, unknown>;
      const text = typeof rec.text === 'string' ? normalizeNoteText(rec.text) : '';
      const tagIds = Array.isArray(rec.tagIds)
        ? Array.from(
            new Set(
              rec.tagIds.filter(
                (id): id is string => typeof id === 'string' && id.trim().length > 0
              )
            )
          )
        : [];
      if (text || tagIds.length > 0) {
        cleanMap[key] = { text, tagIds };
      }
    }
  }
  return cleanMap;
}

/**
 * Loads saved per-entry user notes from localStorage with defensive validation and legacy migration.
 */
export function loadEntryNotes(): EntryNotesMap {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {};
    }
    const raw = window.localStorage.getItem(ENTRY_NOTES_STORAGE_KEY);
    if (!raw) return {};
    return parseStoredEntryNotes(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

/**
 * Persists per-entry user notes to localStorage.
 */
export function persistEntryNotes(notes: EntryNotesMap): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(ENTRY_NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

/**
 * Loads saved custom colored tags from localStorage, falling back to PoE 2 defaults when uninitialized.
 */
export function loadNoteTags(): NoteTag[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [...DEFAULT_NOTE_TAGS];
    }
    const raw = window.localStorage.getItem(NOTE_TAGS_STORAGE_KEY);
    if (!raw) {
      return [...DEFAULT_NOTE_TAGS];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [...DEFAULT_NOTE_TAGS];
    }
    const validTags: NoteTag[] = [];
    const seenIds = new Set<string>();
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) continue;
      const candidate = item as Record<string, unknown>;
      if (typeof candidate.id !== 'string' || !candidate.id || seenIds.has(candidate.id)) {
        continue;
      }
      const name = typeof candidate.name === 'string' ? normalizeTagName(candidate.name) : '';
      if (!name) continue;
      const color: NoteTagColorId = isValidTagColor(candidate.color)
        ? candidate.color
        : 'gold';
      seenIds.add(candidate.id);
      validTags.push({ id: candidate.id, name, color });
    }
    return validTags;
  } catch {
    return [...DEFAULT_NOTE_TAGS];
  }
}

/**
 * Persists custom colored tags to localStorage.
 */
export function persistNoteTags(tags: NoteTag[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(NOTE_TAGS_STORAGE_KEY, JSON.stringify(tags));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}
