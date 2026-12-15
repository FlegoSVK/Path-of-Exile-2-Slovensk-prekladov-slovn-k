import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Search,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DictionaryEntry,
  DictionarySection,
  SearchDirection,
  SortMode,
  SuperGroupId,
  VersionEra,
} from '../types/dictionary';
import { getHighlightSegments, SUPER_GROUPS } from '../utils/dictionary';
import {
  hasEntryNoteContent,
  MAX_ENTRY_NOTE_LENGTH,
  NOTE_TAG_COLOR_MAP,
  type EntryNotesMap,
  type NoteTag,
  type NoteTagColorId,
} from '../utils/entryNotes';
import { OrnamentalRule } from './GothicOrnaments';
import { NoteTagFilterBar } from './NoteTagFilterBar';
import { OrbIconSlot } from './OrbIconSlot';

interface DictionaryTableProps {
  entries: DictionaryEntry[];
  totalEntries: number;
  activeSection: DictionarySection | null;
  activeGroup: SuperGroupId | 'all';
  query: string;
  onQueryChange: (value: string) => void;
  direction: SearchDirection;
  onDirectionChange: (dir: SearchDirection) => void;
  era: VersionEra;
  onEraChange: (era: VersionEra) => void;
  sort: SortMode;
  onSortChange: (sort: SortMode) => void;
  onlyPinned: boolean;
  onOnlyPinnedChange: (val: boolean) => void;
  onlyWithNotes: boolean;
  onOnlyWithNotesChange: (val: boolean) => void;
  entryNotes: EntryNotesMap;
  notesCount: number;
  noteTags: NoteTag[];
  tagCounts: Record<string, number>;
  selectedTagIds: string[];
  onToggleFilterTag: (tagId: string) => void;
  onClearSelectedTags: () => void;
  onCreateTag: (name: string, color: NoteTagColorId) => { ok: boolean; error?: string };
  onDeleteTag: (tagId: string) => void;
  onSaveEntryNote: (entryId: string, note: string, tagIds: string[]) => void;
  onDeleteEntryNote: (entryId: string) => void;
  pinnedIds: Set<string>;
  onTogglePin: (entryId: string) => void;
  onSelectSection: (sectionId: number) => void;
  onResetFilters: () => void;
  onOpenMobileCategories: () => void;
  copiedKey: string | null;
  onCopyText: (text: string, key: string) => void;
}

const QUICK_SEARCH_EXAMPLES = [
  'Lightning Arrow',
  'Spark',
  'Chaos Inoculation',
  'Hammer of the Gods',
  'Cast on Shock',
  'Divine Orb',
];

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = getHighlightSegments(text, query);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.match ? (
          <mark
            key={idx}
            className="rounded-[2px] bg-[#C8A25A]/28 px-0.5 text-[#FCE8BE] font-semibold"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

export function DictionaryTable({
  entries,
  totalEntries,
  activeSection,
  activeGroup,
  query,
  onQueryChange,
  direction,
  onDirectionChange,
  era,
  onEraChange,
  sort,
  onSortChange,
  onlyPinned,
  onOnlyPinnedChange,
  onlyWithNotes,
  onOnlyWithNotesChange,
  entryNotes,
  notesCount,
  noteTags,
  tagCounts,
  selectedTagIds,
  onToggleFilterTag,
  onClearSelectedTags,
  onCreateTag,
  onDeleteTag,
  onSaveEntryNote,
  onDeleteEntryNote,
  pinnedIds,
  onTogglePin,
  onSelectSection,
  onResetFilters,
  onOpenMobileCategories,
  copiedKey,
  onCopyText,
}: DictionaryTableProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const noteInputRef = useRef<HTMLInputElement>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(80);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<string>('');
  const [draftTagIds, setDraftTagIds] = useState<string[]>([]);

  const tagMap = new Map<string, NoteTag>();
  for (const tag of noteTags) {
    tagMap.set(tag.id, tag);
  }

  // Reset pagination window whenever filters or query change
  useEffect(() => {
    setVisibleLimit(80);
  }, [
    query,
    direction,
    era,
    sort,
    onlyPinned,
    onlyWithNotes,
    selectedTagIds,
    activeSection?.id,
    activeGroup,
  ]);

  // Auto-focus inline note editor whenever a row is opened for editing
  useEffect(() => {
    if (editingNoteId) {
      const el = noteInputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }
  }, [editingNoteId]);

  const handleOpenNoteEditor = (entryId: string) => {
    if (editingNoteId === entryId) {
      setEditingNoteId(null);
      setDraftNote('');
      setDraftTagIds([]);
      return;
    }
    const existing = entryNotes[entryId];
    setEditingNoteId(entryId);
    setDraftNote(existing?.text ?? '');
    setDraftTagIds(existing?.tagIds ?? []);
  };

  const handleCancelNoteEditor = () => {
    setEditingNoteId(null);
    setDraftNote('');
    setDraftTagIds([]);
  };

  const handleToggleDraftTag = (tagId: string) => {
    setDraftTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSaveNoteSubmit = (e: React.FormEvent, entryId: string) => {
    e.preventDefault();
    onSaveEntryNote(entryId, draftNote, draftTagIds);
    setEditingNoteId(null);
    setDraftNote('');
    setDraftTagIds([]);
  };

  // Global keyboard shortcuts: '/' or Ctrl+K focuses search, Esc clears query when focused
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.key === '/' && !isEditable) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (query) {
          onQueryChange('');
        } else {
          searchInputRef.current?.blur();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query, onQueryChange]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    activeSection !== null ||
    activeGroup !== 'all' ||
    era !== 'all' ||
    onlyPinned ||
    onlyWithNotes ||
    selectedTagIds.length > 0;

  const headingTitle = activeSection
    ? activeSection.title
    : activeGroup !== 'all'
      ? SUPER_GROUPS.find((g) => g.id === activeGroup)?.label ?? 'Prekladový slovník'
      : 'Slovenský prekladový slovník';

  const visibleEntries = entries.slice(0, visibleLimit);
  const remainingCount = Math.max(0, entries.length - visibleEntries.length);

  return (
    <section className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
      <div className="mx-auto max-w-[1100px] space-y-6">
        {/* Hero / Contextual Section Header */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <h1
                className="text-2xl sm:text-3xl font-semibold tracking-[0.03em] text-[#E8D09B] text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {headingTitle}
              </h1>
              <p className="text-sm text-[#A49888]">
                <span>Komunitný preklad Path of Exile 2</span>
                <span className="mx-2 text-[#5A4B3C]" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#C9B9A3]">
                  {entries.length}
                </span>
                <span> z </span>
                <span className="font-mono tabular-nums">{totalEntries}</span>
                <span> pojmov</span>
                {activeSection && (
                  <>
                    <span className="mx-2 text-[#5A4B3C]" aria-hidden="true">·</span>
                    <span className="font-mono text-xs text-[#C8A25A]">{activeSection.versionLabel}</span>
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenMobileCategories}
              className="lg:hidden inline-flex items-center gap-2 rounded border border-[#3E3226] bg-[#191512] px-3.5 py-2 text-xs font-medium text-[#E4C382] hover:border-[#C8A25A] transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kategórie</span>
            </button>
          </div>

          <OrnamentalRule />
        </div>

        {/* Search & Filter Control Panel */}
        <div className="poe-surface rounded-md p-4 space-y-3.5">
          {/* Primary Search Field */}
          <div className="relative">
            <label htmlFor="dictionary-search-input" className="sr-only">
              Vyhľadať anglický alebo slovenský pojem
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C8A25A]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="dictionary-search-input"
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Hľadaj EN alebo SK pojem (aj bez diakritiky, napr. Spark, bleskovy sip)..."
              className="w-full rounded border border-[#3B2F23] bg-[#0F0D0B] py-3 pl-10 pr-11 sm:pr-14 text-sm sm:text-[15px] text-[#F2EAE0] placeholder:text-[#786D5F] focus:border-[#C8A25A] focus:outline-none focus:ring-1 focus:ring-[#C8A25A]/70 transition-colors"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    onQueryChange('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Vymazať vyhľadávanie"
                  className="inline-flex h-7 w-7 items-center justify-center rounded text-[#A49888] hover:bg-[#241E18] hover:text-[#F2EAE0] transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-block rounded border border-[#342A20] bg-[#181410] px-1.5 py-0.5 font-mono text-[11px] text-[#8A7D6C]">
                  /
                </kbd>
              )}
            </div>
          </div>

          {/* Filter & Sort Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Search Direction Segmented Control */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Smer vyhľadávania"
                className="inline-flex rounded border border-[#2E261E] bg-[#0F0D0B] p-0.5"
              >
                {(
                  [
                    { id: 'both', label: 'EN ↔ SK' },
                    { id: 'en', label: 'Originál (EN)' },
                    { id: 'sk', label: 'Preklad (SK)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={direction === opt.id}
                    onClick={() => onDirectionChange(opt.id)}
                    className={`rounded-[3px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      direction === opt.id
                        ? 'bg-[#292119] text-[#E4C382]'
                        : 'text-[#9A8E7E] hover:text-[#E8DFD1]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Era Segmented Control */}
              <div
                role="group"
                aria-label="Filter verzie hry"
                className="inline-flex rounded border border-[#2E261E] bg-[#0F0D0B] p-0.5"
              >
                {(
                  [
                    { id: 'all', label: 'Všetky verzie' },
                    { id: 'ea', label: 'v0.1 EA' },
                    { id: 'post-ea', label: 'v0.2–v1.0' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={era === opt.id}
                    onClick={() => onEraChange(opt.id)}
                    className={`rounded-[3px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      era === opt.id
                        ? 'bg-[#292119] text-[#E4C382]'
                        : 'text-[#9A8E7E] hover:text-[#E8DFD1]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Controls: Pinned filter, Notes filter, Sort, Reset */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={onlyPinned}
                onClick={() => onOnlyPinnedChange(!onlyPinned)}
                className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  onlyPinned
                    ? 'border-[#C8A25A] bg-[#2B2217] text-[#E4C382]'
                    : 'border-[#2E261E] bg-[#0F0D0B] text-[#A49888] hover:border-[#4A3B2C] hover:text-[#E8DFD1]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${onlyPinned ? 'fill-[#C8A25A] text-[#C8A25A]' : ''}`}
                  aria-hidden="true"
                />
                <span>Len pripnuté</span>
              </button>

              <button
                type="button"
                aria-pressed={onlyWithNotes}
                onClick={() => onOnlyWithNotesChange(!onlyWithNotes)}
                className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  onlyWithNotes
                    ? 'border-[#C8A25A] bg-[#2B2217] text-[#E4C382]'
                    : 'border-[#2E261E] bg-[#0F0D0B] text-[#A49888] hover:border-[#4A3B2C] hover:text-[#E8DFD1]'
                }`}
              >
                <StickyNote
                  className={`h-3.5 w-3.5 ${onlyWithNotes ? 'text-[#E4C382]' : ''}`}
                  aria-hidden="true"
                />
                <span>S poznámkou</span>
                {notesCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums opacity-85">
                    ({notesCount})
                  </span>
                )}
              </button>

              <label htmlFor="sort-mode-select" className="sr-only">
                Zoradiť výsledky
              </label>
              <select
                id="sort-mode-select"
                value={sort}
                onChange={(e) => onSortChange(e.target.value as SortMode)}
                className="rounded border border-[#2E261E] bg-[#0F0D0B] px-2.5 py-1.5 text-xs text-[#D6CBB9] focus:border-[#C8A25A] focus:outline-none"
              >
                <option value="relevance">Zoradenie: Relevantnosť</option>
                <option value="order">Zoradenie: Poradie v slovníku</option>
                <option value="en-asc">Zoradenie: Originál A–Z</option>
                <option value="sk-asc">Zoradenie: Preklad A–Z</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 rounded border border-[#3B2F23] px-2.5 py-1.5 text-xs text-[#C8A25A] hover:bg-[#221B14] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Custom Colored Note Tag Filter & Manager Bar */}
          <NoteTagFilterBar
            tags={noteTags}
            tagCounts={tagCounts}
            selectedTagIds={selectedTagIds}
            onToggleFilterTag={onToggleFilterTag}
            onClearSelectedTags={onClearSelectedTags}
            onCreateTag={onCreateTag}
            onDeleteTag={onDeleteTag}
          />

          {/* Subtle Quick Search Prompts (only when search is empty) */}
          {!query && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs text-[#887C6C]">
              <span>Časté hľadania:</span>
              {QUICK_SEARCH_EXAMPLES.map((term, index) => (
                <span key={term} className="inline-flex items-center gap-2">
                  {index > 0 && <span className="text-[#493D30]" aria-hidden="true">/</span>}
                  <button
                    type="button"
                    onClick={() => onQueryChange(term)}
                    className="text-[#B8A78E] hover:text-[#E4C382] underline decoration-[#4A3B2C] underline-offset-4 hover:decoration-[#C8A25A] transition-colors"
                  >
                    {term}
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Dictionary Table */}
        {entries.length === 0 ? (
          <div className="poe-surface rounded-md px-6 py-14 text-center space-y-3">
            <p
              className="text-lg font-semibold text-[#E4C382]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Žiadny pojem nezodpovedá hľadaniu
            </p>
            <p className="mx-auto max-w-md text-sm text-[#9B8E7C]">
              Skús zadať kratšiu časť názvu, prepnúť smer vyhľadávania na EN ↔ SK alebo zrušiť aktívny filter kategórie.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-2 rounded border border-[#5A4733] bg-[#211B14] px-4 py-2 text-sm font-medium text-[#E4C382] hover:border-[#C8A25A] hover:bg-[#2A2219] transition-colors"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Vymazať všetky filtre</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="poe-surface rounded-md overflow-hidden">
            {/* Desktop Table Header */}
            <div className="hidden md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.2fr)_minmax(0,1fr)_124px] items-center gap-4 border-b border-[#342A20] bg-[#1A1612] px-4 py-2.5 text-xs font-semibold tracking-[0.04em] text-[#B89D6D]">
              <div>Originál (EN)</div>
              <div>Slovenský preklad (SK)</div>
              <div>Kategória</div>
              <div className="text-right">Akcie</div>
            </div>

            {/* Rows */}
            <div role="list" aria-label="Výsledky prekladového slovníka" className="divide-y divide-[#241E18]">
              {visibleEntries.map((entry) => {
                const isPinned = pinnedIds.has(entry.id);
                const noteRecord = entryNotes[entry.id];
                const existingNoteText = noteRecord?.text ?? '';
                const entryResolvedTags: NoteTag[] = (noteRecord?.tagIds ?? [])
                  .map((id) => tagMap.get(id))
                  .filter((t): t is NoteTag => Boolean(t));
                const hasNote = hasEntryNoteContent(noteRecord);
                const primaryTagColor =
                  entryResolvedTags.length > 0
                    ? NOTE_TAG_COLOR_MAP[entryResolvedTags[0].color]
                    : null;
                const isEditingNote = editingNoteId === entry.id;
                const enCopyKey = `${entry.id}-en`;
                const skCopyKey = `${entry.id}-sk`;
                const enCopied = copiedKey === enCopyKey;
                const skCopied = copiedKey === skCopyKey;

                return (
                  <div
                    key={entry.id}
                    role="listitem"
                    className={`group grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.2fr)_minmax(0,1fr)_124px] items-start md:items-center gap-2 md:gap-x-4 md:gap-y-2 px-4 py-3 md:py-2.5 transition-colors ${
                      isEditingNote ? 'bg-[#1B1611]' : 'hover:bg-[#1C1713]'
                    }`}
                  >
                    {/* Original EN */}
                    <div className="flex items-center justify-between md:justify-start gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <OrbIconSlot enName={entry.en} size="md" />
                        <button
                          type="button"
                          onClick={() => onCopyText(entry.en, enCopyKey)}
                          aria-label={`Skopírovať anglický originál '${entry.en}'`}
                          title="Kliknutím skopíruješ anglický názov"
                          className="group/copy inline-flex items-center gap-2 min-w-0 text-left text-[15px] font-medium text-[#EFE7DA] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]/70 rounded"
                        >
                          <span className="truncate">
                            <HighlightedText text={entry.en} query={direction === 'sk' ? '' : query} />
                          </span>
                          <span className="shrink-0 text-[#7C7061] group-hover/copy:text-[#C8A25A] transition-colors">
                            {enCopied ? (
                              <Check className="h-3.5 w-3.5 text-[#68A67D]" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 group-focus-within/copy:opacity-100 transition-opacity" aria-hidden="true" />
                            )}
                          </span>
                        </button>
                      </div>
                      {enCopied && (
                        <span className="text-[11px] text-[#68A67D] whitespace-nowrap shrink-0">
                          Skopírované
                        </span>
                      )}
                    </div>

                    {/* Slovak Translation SK */}
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onCopyText(entry.sk, skCopyKey)}
                        aria-label={`Skopírovať slovenský preklad '${entry.sk}'`}
                        title="Kliknutím skopíruješ slovenský preklad (vhodné pre Ctrl+F v hre)"
                        className="group/copy inline-flex items-center gap-2 min-w-0 text-left text-[15px] font-semibold text-[#E4C382] hover:text-[#F4DBA4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]/70 rounded"
                      >
                        <span className="truncate">
                          <HighlightedText text={entry.sk} query={direction === 'en' ? '' : query} />
                        </span>
                        <span className="shrink-0 text-[#8E7343] group-hover/copy:text-[#E4C382] transition-colors">
                          {skCopied ? (
                            <Check className="h-3.5 w-3.5 text-[#68A67D]" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 group-focus-within/copy:opacity-100 transition-opacity" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                      {skCopied && (
                        <span className="text-[11px] text-[#68A67D] whitespace-nowrap shrink-0">
                          Skopírované
                        </span>
                      )}
                    </div>

                    {/* Category & Version (Clean unboxed metadata) */}
                    <div className="flex items-center gap-1.5 min-w-0 text-xs text-[#988C7B]">
                      <button
                        type="button"
                        onClick={() => onSelectSection(entry.sectionId)}
                        className="truncate hover:text-[#E4C382] transition-colors text-left"
                        title={`Filtrovať kategóriu: ${entry.sectionTitle}`}
                      >
                        {entry.sectionShortTitle}
                      </button>
                      <span className="text-[#4F4234] shrink-0" aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] tabular-nums text-[#7C7061] shrink-0">
                        {entry.versionLabel}
                      </span>
                    </div>

                    {/* Responsive Single-Instance Row Actions */}
                    <div className="flex items-center justify-end gap-1.5 shrink-0 pt-1 md:pt-0">
                      <button
                        type="button"
                        onClick={() => handleOpenNoteEditor(entry.id)}
                        aria-expanded={isEditingNote}
                        aria-label={
                          hasNote
                            ? `Upraviť poznámku k '${entry.en}'`
                            : `Pridať poznámku k '${entry.en}'`
                        }
                        title={
                          hasNote
                            ? 'Upraviť poznámku k pojmu'
                            : 'Pridať vlastnú poznámku k pojmu'
                        }
                        className={`inline-flex h-9 w-9 md:h-8 md:w-8 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A] ${
                          hasNote || isEditingNote
                            ? 'border-[#C8A25A]/70 bg-[#2B2217] text-[#E4C382]'
                            : 'border-[#2E261E] md:border-transparent text-[#857968] hover:border-[#3D3125] hover:bg-[#221C16] hover:text-[#E8DFD1]'
                        }`}
                      >
                        <StickyNote className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onTogglePin(entry.id)}
                        aria-pressed={isPinned}
                        aria-label={
                          isPinned
                            ? `Odopnúť '${entry.en}' z môjho buildu`
                            : `Pripnúť '${entry.en}' do môjho buildu`
                        }
                        title={isPinned ? 'Odobrať z Môj build' : 'Pripnúť do Môj build'}
                        className={`inline-flex h-9 w-9 md:h-8 md:w-8 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A] ${
                          isPinned
                            ? 'border-[#C8A25A]/70 bg-[#2B2217] text-[#E4C382]'
                            : 'border-[#2E261E] md:border-transparent text-[#857968] hover:border-[#3D3125] hover:bg-[#221C16] hover:text-[#E8DFD1]'
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 md:h-3.5 md:w-3.5 ${isPinned ? 'fill-[#C8A25A]' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      <a
                        href={`https://poe2db.tw/us/search?q=${encodeURIComponent(entry.en)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Otvoriť '${entry.en}' na PoE2DB`}
                        title="Pozrieť detail na PoE2DB"
                        className="inline-flex h-9 w-9 md:h-8 md:w-8 items-center justify-center rounded border border-[#2E261E] md:border-transparent text-[#7D7162] hover:border-[#3D3125] hover:bg-[#221C16] hover:text-[#E4C382] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]"
                      >
                        <ExternalLink className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                      </a>
                    </div>

                    {/* Inline Quick Note Editor */}
                    {isEditingNote && (
                      <form
                        onSubmit={(e) => handleSaveNoteSubmit(e, entry.id)}
                        className="md:col-span-4 mt-1 rounded border border-[#5A4733] bg-[#120F0C] p-2.5 space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <label htmlFor={`note-input-${entry.id}`} className="sr-only">
                            Poznámka k pojmu &apos;{entry.en}&apos;
                          </label>
                          <div className="relative flex-1 min-w-0">
                            <StickyNote
                              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C8A25A]"
                              aria-hidden="true"
                            />
                            <input
                              ref={noteInputRef}
                              id={`note-input-${entry.id}`}
                              type="text"
                              maxLength={MAX_ENTRY_NOTE_LENGTH}
                              value={draftNote}
                              onChange={(e) => setDraftNote(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  e.preventDefault();
                                  handleCancelNoteEditor();
                                }
                              }}
                              placeholder="Rýchla poznámka k pojmu (napr. kombo, build, kde padá)..."
                              className="w-full rounded border border-[#3B2F23] bg-[#0B0907] py-1.5 pl-8 pr-3 text-xs sm:text-sm text-[#F2EAE0] placeholder:text-[#75695B] focus:border-[#C8A25A] focus:outline-none focus:ring-1 focus:ring-[#C8A25A]/60"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-1.5 shrink-0">
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 rounded border border-[#C8A25A] bg-[#2B2217] px-3 py-1.5 text-xs font-medium text-[#F4DBA4] hover:bg-[#382C1D] transition-colors whitespace-nowrap"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Uložiť</span>
                            </button>

                            <button
                              type="button"
                              onClick={handleCancelNoteEditor}
                              className="inline-flex items-center rounded border border-[#322920] bg-[#181410] px-2.5 py-1.5 text-xs text-[#A49888] hover:border-[#4A3B2C] hover:text-[#E8DFD1] transition-colors whitespace-nowrap"
                            >
                              Zrušiť
                            </button>

                            {hasNote && (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteEntryNote(entry.id);
                                  handleCancelNoteEditor();
                                }}
                                aria-label={`Vymazať poznámku k '${entry.en}'`}
                                title="Vymazať poznámku"
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#3B2424] bg-[#1B1212] text-[#C85A5A] hover:bg-[#2A1717] transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Inline Colored Tag Selector */}
                        {noteTags.length > 0 && (
                          <div
                            role="group"
                            aria-label={`Farebné tagy pre '${entry.en}'`}
                            className="flex flex-wrap items-center gap-1.5 pt-0.5"
                          >
                            <span className="text-[11px] text-[#8E8170] mr-0.5">Tagy:</span>
                            {noteTags.map((tag) => {
                              const isSelected = draftTagIds.includes(tag.id);
                              const colorMeta =
                                NOTE_TAG_COLOR_MAP[tag.color] ?? NOTE_TAG_COLOR_MAP.gold;

                              return (
                                <button
                                  key={tag.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  aria-label={`Tag '${tag.name}' pre '${entry.en}'`}
                                  onClick={() => handleToggleDraftTag(tag.id)}
                                  className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C8A25A] ${
                                    isSelected
                                      ? colorMeta.chipActiveClass
                                      : 'border-[#2E261E] bg-[#0F0D0B] text-[#9A8E7E] hover:border-[#4A3B2C] hover:text-[#E8DFD1]'
                                  }`}
                                >
                                  <span
                                    className="h-2 w-2 rotate-45 shrink-0"
                                    style={{ backgroundColor: colorMeta.swatchHex }}
                                    aria-hidden="true"
                                  />
                                  <span>{tag.name}</span>
                                  {isSelected && (
                                    <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[11px] text-[#847768]">
                          <span>Enter uloží · Esc zruší</span>
                          <span className="font-mono tabular-nums">
                            {draftNote.length}/{MAX_ENTRY_NOTE_LENGTH}
                          </span>
                        </div>
                      </form>
                    )}

                    {/* Inline Saved Note & Colored Tags Display */}
                    {hasNote && !isEditingNote && (
                      <div
                        className={`md:col-span-4 mt-0.5 flex items-start justify-between gap-2 rounded-r border-l-2 ${
                          primaryTagColor?.borderAccentClass ?? 'border-[#C8A25A]/75'
                        } bg-[#14100C]/90 px-3 py-1.5`}
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenNoteEditor(entry.id)}
                          aria-label={`Upraviť text poznámky k '${entry.en}'`}
                          title="Kliknutím upravíš poznámku alebo tagy"
                          className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 flex-1 text-left text-xs leading-relaxed text-[#D8CCB8] hover:text-[#F4DBA4] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C8A25A] rounded"
                        >
                          <StickyNote
                            className="h-3.5 w-3.5 shrink-0 text-[#C8A25A]"
                            aria-hidden="true"
                          />

                          {entryResolvedTags.length > 0 && (
                            <span className="inline-flex flex-wrap items-center gap-1">
                              {entryResolvedTags.map((tag) => {
                                const colorMeta =
                                  NOTE_TAG_COLOR_MAP[tag.color] ?? NOTE_TAG_COLOR_MAP.gold;
                                return (
                                  <span
                                    key={tag.id}
                                    className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[11px] font-medium leading-none ${colorMeta.chipClass}`}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 rotate-45 shrink-0"
                                      style={{ backgroundColor: colorMeta.swatchHex }}
                                      aria-hidden="true"
                                    />
                                    <span>
                                      <HighlightedText text={tag.name} query={query} />
                                    </span>
                                  </span>
                                );
                              })}
                            </span>
                          )}

                          {existingNoteText && (
                            <span className="break-words">
                              <HighlightedText text={existingNoteText} query={query} />
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteEntryNote(entry.id)}
                          aria-label={`Vymazať poznámku k '${entry.en}'`}
                          title="Vymazať poznámku a tagy"
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#857968] md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#2A1717] hover:text-[#C85A5A] transition-all"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            {remainingCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2C241C] bg-[#13100E] px-4 py-3 text-xs text-[#9B8E7C]">
                <span>
                  Zobrazených{' '}
                  <span className="font-mono tabular-nums text-[#E8DFD1]">
                    {visibleEntries.length}
                  </span>{' '}
                  z{' '}
                  <span className="font-mono tabular-nums text-[#E8DFD1]">
                    {entries.length}
                  </span>{' '}
                  pojmov
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + 120)}
                    className="rounded border border-[#4A3B2C] bg-[#201A14] px-3 py-1.5 font-medium text-[#E4C382] hover:border-[#C8A25A] transition-colors"
                  >
                    Načítať ďalších {Math.min(120, remainingCount)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleLimit(entries.length)}
                    className="rounded border border-[#2E261E] px-3 py-1.5 text-[#B4A795] hover:border-[#4A3B2C] hover:text-[#E8DFD1] transition-colors"
                  >
                    Zobraziť všetko ({entries.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
