import { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  Plus,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type { DictionaryEntry, SavedBuild } from '../types/dictionary';
import { formatEntriesCheatSheet } from '../utils/dictionary';
import {
  hasEntryNoteContent,
  NOTE_TAG_COLOR_MAP,
  type EntryNotesMap,
  type NoteTag,
} from '../utils/entryNotes';
import { OrnamentalRule } from './GothicOrnaments';
import { OrbIconSlot } from './OrbIconSlot';

interface MyBuildViewProps {
  builds: SavedBuild[];
  activeBuild: SavedBuild;
  entryMap: Map<string, DictionaryEntry>;
  entryNotes: EntryNotesMap;
  noteTags: NoteTag[];
  onSelectBuild: (buildId: string) => void;
  onCreateBuild: (name: string) => void;
  onDeleteBuild: (buildId: string) => void;
  onUpdateBuildNotes: (notes: string) => void;
  onToggleChecked: (entryId: string) => void;
  onRemoveEntry: (entryId: string) => void;
  onClearBuildEntries: () => void;
  onExportBuildCsv: () => void;
  onNavigateToDictionary: () => void;
  onNavigateToDecoder: () => void;
  copiedKey: string | null;
  onCopyText: (text: string, key: string) => void;
}

export function MyBuildView({
  builds,
  activeBuild,
  entryMap,
  entryNotes,
  noteTags,
  onSelectBuild,
  onCreateBuild,
  onDeleteBuild,
  onUpdateBuildNotes,
  onToggleChecked,
  onRemoveEntry,
  onClearBuildEntries,
  onExportBuildCsv,
  onNavigateToDictionary,
  onNavigateToDecoder,
  copiedKey,
  onCopyText,
}: MyBuildViewProps) {
  const [creating, setCreating] = useState(false);
  const [newBuildName, setNewBuildName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  const buildEntries: DictionaryEntry[] = activeBuild.entryIds
    .map((id) => entryMap.get(id))
    .filter((item): item is DictionaryEntry => Boolean(item));

  const checkedSet = new Set(activeBuild.checkedIds);
  const acquiredCount = buildEntries.filter((e) => checkedSet.has(e.id)).length;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newBuildName.trim();
    if (!trimmed) {
      setNameError('Zadaj názov buildu.');
      return;
    }
    onCreateBuild(trimmed);
    setNewBuildName('');
    setNameError(null);
    setCreating(false);
  };

  return (
    <section className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1
              className="text-2xl sm:text-3xl font-semibold tracking-[0.03em] text-[#E8D09B] text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Môj build — Herný ťahák
            </h1>
            <p className="text-sm text-[#A49888]">
              <span>Pripnuté schopnosti, podporné kamene a pasívky uložené v prehliadači</span>
              <span className="mx-2 text-[#5A4B3C]" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#E4C382]">
                {acquiredCount} / {buildEntries.length}
              </span>
              <span> získaných</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCreating((prev) => !prev);
                setNameError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#5A4733] bg-[#211B14] px-3.5 py-2 text-xs font-medium text-[#E4C382] hover:border-[#C8A25A] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nový build</span>
            </button>
          </div>
        </div>
        <OrnamentalRule />
      </div>

      {/* Build Switcher & Optional New Build Form */}
      <div className="poe-surface rounded-md p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Uložené buildy">
            {builds.map((b) => {
              const isSelected = b.id === activeBuild.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectBuild(b.id)}
                  className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-[#C8A25A] bg-[#2A2116] text-[#F4DBA4]'
                      : 'border-[#2E261E] bg-[#0F0D0B] text-[#A49888] hover:border-[#4A3B2C] hover:text-[#E8DFD1]'
                  }`}
                >
                  <span>{b.name}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-75">
                    {b.entryIds.length}
                  </span>
                </button>
              );
            })}
          </div>

          {builds.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteBuild(activeBuild.id)}
              className="inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs text-[#C85A5A] hover:bg-[#2A1717] transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Zmazať build</span>
            </button>
          )}
        </div>

        {creating && (
          <form onSubmit={handleCreateSubmit} className="flex flex-wrap items-start gap-2.5 pt-2 border-t border-[#2A221A]">
            <div className="flex-1 min-w-[220px]">
              <label htmlFor="new-build-name" className="sr-only">
                Názov nového buildu
              </label>
              <input
                id="new-build-name"
                type="text"
                value={newBuildName}
                onChange={(e) => {
                  setNewBuildName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Napr. Liga 1 — Deadeye Lightning Arrow"
                className="w-full rounded border border-[#3B2F23] bg-[#0F0D0B] px-3 py-2 text-sm text-[#F2EAE0] placeholder:text-[#786D5F] focus:border-[#C8A25A] focus:outline-none"
              />
              {nameError && (
                <p className="mt-1 text-xs text-[#C85A5A]">{nameError}</p>
              )}
            </div>
            <button
              type="submit"
              className="rounded border border-[#C8A25A] bg-[#2B2217] px-4 py-2 text-xs font-semibold text-[#F4DBA4] hover:bg-[#362B1D] transition-colors"
            >
              Vytvoriť
            </button>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setNameError(null);
              }}
              className="rounded border border-[#2E261E] px-3 py-2 text-xs text-[#A49888] hover:text-[#E8DFD1] transition-colors"
            >
              Zrušiť
            </button>
          </form>
        )}

        {/* Build Notes */}
        <div className="pt-1">
          <label htmlFor="build-notes-input" className="block text-xs text-[#8F8373] mb-1.5">
            Poznámky k buildu (napr. prioritné staty, postup v kampani):
          </label>
          <input
            id="build-notes-input"
            type="text"
            value={activeBuild.notes}
            onChange={(e) => onUpdateBuildNotes(e.target.value)}
            placeholder="Napr. Hľadať +2 úroveň bleskových kúziel na prútiku, odolnosť proti blesku..."
            className="w-full rounded border border-[#2A221A] bg-[#0F0D0B] px-3 py-2 text-sm text-[#E8DFD1] placeholder:text-[#665C50] focus:border-[#C8A25A] focus:outline-none"
          />
        </div>
      </div>

      {/* Empty State vs Populated Cheat Sheet */}
      {buildEntries.length === 0 ? (
        <div className="poe-surface rounded-md px-6 py-14 text-center space-y-4">
          <p
            className="text-lg font-semibold text-[#E4C382]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Zatiaľ nemáš pripnuté žiadne pojmy
          </p>
          <p className="mx-auto max-w-lg text-sm text-[#9B8E7C]">
            Pripni si schopnosti a pasívky priamo v tabuľke slovníka pomocou ikony záložky, alebo vlož celý anglický build do Prekladača buildu a ulož ho jedným kliknutím.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onNavigateToDictionary}
              className="inline-flex items-center gap-2 rounded border border-[#C8A25A] bg-[#2A2116] px-4 py-2 text-sm font-medium text-[#F4DBA4] hover:bg-[#35291B] transition-colors"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Prejsť do slovníka</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToDecoder}
              className="inline-flex items-center gap-2 rounded border border-[#3E3226] bg-[#181411] px-4 py-2 text-sm font-medium text-[#D6CBB9] hover:border-[#C8A25A] hover:text-[#E4C382] transition-colors"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Otvoriť prekladač buildu</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="poe-surface rounded-md overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2E261E] bg-[#191512] px-4 py-3">
            <div className="text-xs text-[#9B8E7C]">
              Zaškrtni pojmy, ktoré už máš v hre získané alebo nasadené.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onCopyText(
                    formatEntriesCheatSheet(buildEntries, activeBuild.name, entryNotes, noteTags),
                    'copy-build-sheet'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded border border-[#4A3B2C] bg-[#211B14] px-3 py-1.5 text-xs font-medium text-[#E4C382] hover:border-[#C8A25A] transition-colors"
              >
                {copiedKey === 'copy-build-sheet' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#68A67D]" aria-hidden="true" />
                    <span>Skopírované</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Skopírovať ťahák</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onExportBuildCsv}
                className="inline-flex items-center gap-1.5 rounded border border-[#3B2F23] bg-[#16120F] px-3 py-1.5 text-xs font-medium text-[#D6CBB9] hover:border-[#C8A25A] hover:text-[#E4C382] transition-colors"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={onClearBuildEntries}
                className="inline-flex items-center gap-1.5 rounded border border-[#3B2424] px-2.5 py-1.5 text-xs text-[#C85A5A] hover:bg-[#2A1717] transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Vyprázdniť</span>
              </button>
            </div>
          </div>

          {/* Checklist Table */}
          <div className="hidden md:grid md:grid-cols-[44px_minmax(0,1.15fr)_minmax(0,1.25fr)_minmax(0,1fr)_52px] items-center gap-4 border-b border-[#342A20] bg-[#16120F] px-4 py-2 text-xs font-semibold text-[#B89D6D]">
            <div>Stav</div>
            <div>Originál (EN)</div>
            <div>Slovenský preklad (SK)</div>
            <div>Kategória</div>
            <div className="text-right">Odobrať</div>
          </div>

          <div className="divide-y divide-[#241E18]">
            {buildEntries.map((entry) => {
              const isChecked = checkedSet.has(entry.id);
              const skCopyKey = `build-sk-${entry.id}`;
              const noteRecord = entryNotes[entry.id];
              const hasNote = hasEntryNoteContent(noteRecord);
              const resolvedTags = (noteRecord?.tagIds ?? [])
                .map((id) => noteTags.find((t) => t.id === id))
                .filter((t): t is NoteTag => Boolean(t));
              const primaryTagColor =
                resolvedTags.length > 0 ? NOTE_TAG_COLOR_MAP[resolvedTags[0].color] : null;

              return (
                <div
                  key={entry.id}
                  className={`grid grid-cols-[28px_minmax(0,1fr)_36px] md:grid-cols-[44px_minmax(0,1.15fr)_minmax(0,1.25fr)_minmax(0,1fr)_52px] items-center gap-x-3 gap-y-1 md:gap-x-4 md:gap-y-1.5 px-4 py-3 md:py-2.5 transition-colors ${
                    isChecked ? 'bg-[#121410]/70 opacity-75' : 'hover:bg-[#1C1713]'
                  }`}
                >
                  <div className="row-span-3 md:row-span-1 flex items-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleChecked(entry.id)}
                      aria-label={`Označiť '${entry.en}' ako získané`}
                      className="h-4 w-4 rounded border-[#4A3B2C] bg-[#0F0D0B] accent-[#C8A25A] cursor-pointer"
                    />
                  </div>

                  <div
                    className={`flex items-center gap-2 min-w-0 text-sm font-medium ${
                      isChecked ? 'line-through text-[#8B8071]' : 'text-[#EFE7DA]'
                    }`}
                  >
                    <OrbIconSlot enName={entry.en} size="sm" />
                    <span className="truncate">{entry.en}</span>
                  </div>

                  <div className="row-span-3 md:row-span-1 md:order-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onRemoveEntry(entry.id)}
                      aria-label={`Odstrániť '${entry.en}' z buildu`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded text-[#857968] hover:bg-[#2A1717] hover:text-[#C85A5A] transition-colors"
                    >
                      <X className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 min-w-0 md:order-3">
                    <button
                      type="button"
                      onClick={() => onCopyText(entry.sk, skCopyKey)}
                      aria-label={`Skopírovať '${entry.sk}'`}
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold truncate ${
                        isChecked ? 'line-through text-[#947F56]' : 'text-[#E4C382] hover:text-[#F4DBA4]'
                      }`}
                    >
                      <span className="truncate">{entry.sk}</span>
                      {copiedKey === skCopyKey && (
                        <Check className="h-3.5 w-3.5 text-[#68A67D] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="text-xs text-[#988C7B] truncate md:order-4">
                    {entry.sectionShortTitle}
                  </div>

                  {hasNote && (
                    <div
                      className={`col-span-3 md:col-span-5 md:order-6 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-r border-l-2 ${
                        primaryTagColor?.borderAccentClass ?? 'border-[#C8A25A]/65'
                      } bg-[#14100C]/85 px-3 py-1.5 text-xs text-[#D8CCB8]`}
                    >
                      <StickyNote className="h-3.5 w-3.5 shrink-0 text-[#C8A25A]" aria-hidden="true" />
                      {resolvedTags.map((tag) => {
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
                            <span>{tag.name}</span>
                          </span>
                        );
                      })}
                      {noteRecord?.text && (
                        <span className="break-words">{noteRecord.text}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
