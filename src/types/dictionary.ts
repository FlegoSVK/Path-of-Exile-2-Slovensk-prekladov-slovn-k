import type { EntryNotesMap, NoteTag } from '../utils/entryNotes';

export type SuperGroupId = 'skills' | 'classes' | 'items' | 'mechanics' | 'world';

export type VersionEra = 'all' | 'ea' | 'post-ea';

export type SearchDirection = 'both' | 'en' | 'sk';

export type SortMode = 'relevance' | 'order' | 'en-asc' | 'sk-asc';

export interface DictionarySection {
  id: number;
  rawTitle: string;
  title: string;
  shortTitle: string;
  versionLabel: string;
  era: 'ea' | 'post-ea';
  group: SuperGroupId;
  count: number;
}

export interface DictionaryEntry {
  id: string;
  order: number;
  en: string;
  sk: string;
  enNorm: string;
  skNorm: string;
  sectionId: number;
  sectionTitle: string;
  sectionShortTitle: string;
  versionLabel: string;
  era: 'ea' | 'post-ea';
  group: SuperGroupId;
}

export interface ParsedDictionary {
  meta: {
    version: string;
    source: string;
  };
  sections: DictionarySection[];
  entries: DictionaryEntry[];
}

export interface SearchOptions {
  query: string;
  direction: SearchDirection;
  sectionId: number | null;
  group: SuperGroupId | 'all';
  era: VersionEra;
  sort: SortMode;
  onlyPinned?: boolean;
  pinnedIds?: Set<string>;
  onlyWithNotes?: boolean;
  selectedTagIds?: string[];
  entryNotes?: EntryNotesMap;
  noteTags?: NoteTag[];
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export interface DecodedTextSegment {
  text: string;
  entry?: DictionaryEntry;
}

export interface BuildDecodeResult {
  segments: DecodedTextSegment[];
  matches: Array<{
    entry: DictionaryEntry;
    occurrences: number;
  }>;
  totalHits: number;
}

export interface SavedBuild {
  id: string;
  name: string;
  className: string;
  notes: string;
  entryIds: string[];
  checkedIds: string[];
  updatedAt: number;
}
