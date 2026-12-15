import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  DictionaryEntry,
  ParsedDictionary,
  SavedBuild,
  SearchDirection,
  SortMode,
  SuperGroupId,
  VersionEra,
} from './types/dictionary';
import {
  exportEntriesToCsv,
  parseDictionaryText,
  searchEntries,
} from './utils/dictionary';
import {
  createDefaultBuild,
  loadSavedBuilds,
  persistBuilds,
} from './utils/storage';
import { TopBar, type ActiveTab } from './components/TopBar';
import { CategorySidebar } from './components/CategorySidebar';
import { DictionaryTable } from './components/DictionaryTable';
import { BuildDecoderView } from './components/BuildDecoderView';
import { MyBuildView } from './components/MyBuildView';
import { VantaWavesBackground } from './components/VantaWavesBackground';
import {
  getNextBackgroundMode,
  loadBackgroundMode,
  persistBackgroundMode,
  type BackgroundMode,
} from './utils/backgroundMode';
import {
  countEntryNotes,
  countNotesByTag,
  createNoteTag,
  deleteEntryNote,
  deleteNoteTag,
  loadEntryNotes,
  loadNoteTags,
  persistEntryNotes,
  persistNoteTags,
  upsertEntryNote,
  type EntryNotesMap,
  type NoteTag,
  type NoteTagColorId,
} from './utils/entryNotes';
import {
  loadAudioSettings,
  persistAudioSettings,
  toggleMusicSetting,
  toggleSfxSetting,
  type AudioSettings,
  type MusicPlaybackStatus,
} from './utils/audioSettings';
import { poeAudioEngine } from './utils/audioEngine';

const DICTIONARY_URL = '/assets/aistudio/Slovnik_path_of_exile_2_sk_feba8690.txt';

function downloadCsvFile(csvContent: string, filename: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [dictionary, setDictionary] = useState<ParsedDictionary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dictionary');
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState<boolean>(false);

  // Dictionary filter state
  const [query, setQuery] = useState<string>('');
  const [direction, setDirection] = useState<SearchDirection>('both');
  const [selectedGroup, setSelectedGroup] = useState<SuperGroupId | 'all'>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [era, setEra] = useState<VersionEra>('all');
  const [sort, setSort] = useState<SortMode>('relevance');
  const [onlyPinned, setOnlyPinned] = useState<boolean>(false);
  const [onlyWithNotes, setOnlyWithNotes] = useState<boolean>(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  // Per-entry user notes & custom colored tags (localStorage)
  const [entryNotes, setEntryNotes] = useState<EntryNotesMap>(() => loadEntryNotes());
  const [noteTags, setNoteTags] = useState<NoteTag[]>(() => loadNoteTags());

  // Saved user builds state (localStorage)
  const [buildsState, setBuildsState] = useState<{
    builds: SavedBuild[];
    activeBuildId: string;
  }>(() => loadSavedBuilds());

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 3-state animated background control: on -> paused -> off -> on
  const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>(() =>
    loadBackgroundMode()
  );

  // Audio controls: looping login theme ("The Seed of Corruption") + UI SFX
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    loadAudioSettings()
  );
  const [musicStatus, setMusicStatus] = useState<MusicPlaybackStatus>(() =>
    poeAudioEngine.getStatus()
  );

  useEffect(() => {
    persistBackgroundMode(backgroundMode);
  }, [backgroundMode]);

  useEffect(() => {
    persistAudioSettings(audioSettings);
  }, [audioSettings]);

  useEffect(() => {
    const unsubscribe = poeAudioEngine.subscribeStatus(setMusicStatus);
    poeAudioEngine.setSfxEnabled(audioSettings.sfxEnabled);
    poeAudioEngine.setMusicEnabled(audioSettings.musicEnabled);
    return () => {
      unsubscribe();
    };
    // Initial mount sync only; subsequent changes are invoked synchronously in click handlers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleMusic = useCallback(() => {
    const next = toggleMusicSetting(audioSettings);
    setAudioSettings(next);
    poeAudioEngine.setMusicEnabled(next.musicEnabled);
  }, [audioSettings]);

  const handleToggleSfx = useCallback(() => {
    const next = toggleSfxSetting(audioSettings);
    setAudioSettings(next);
    poeAudioEngine.setSfxEnabled(next.sfxEnabled);
  }, [audioSettings]);

  const handleTabChange = useCallback(
    (nextTab: ActiveTab) => {
      if (activeTab !== nextTab) {
        poeAudioEngine.playTabSwitchSfx();
      }
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  const handleCycleBackgroundMode = useCallback(() => {
    setBackgroundMode((prev) => getNextBackgroundMode(prev));
  }, []);

  const loadDictionary = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(DICTIONARY_URL, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const rawText = await response.text();
      const parsed = parseDictionaryText(rawText);
      if (parsed.entries.length === 0) {
        throw new Error('Slovník neobsahuje žiadne platné záznamy.');
      }
      setDictionary(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Neznáma chyba';
      setLoadError(`Nepodarilo sa načítať prekladový slovník (${msg}).`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDictionary();
  }, [loadDictionary]);

  // Persist user builds whenever they change
  useEffect(() => {
    persistBuilds(buildsState.builds, buildsState.activeBuildId);
  }, [buildsState]);

  // Persist per-entry user notes whenever they change
  useEffect(() => {
    persistEntryNotes(entryNotes);
  }, [entryNotes]);

  // Persist custom colored note tags whenever they change
  useEffect(() => {
    persistNoteTags(noteTags);
  }, [noteTags]);

  const notesCount = useMemo(() => countEntryNotes(entryNotes), [entryNotes]);
  const tagCounts = useMemo(() => countNotesByTag(entryNotes), [entryNotes]);

  const handleSaveEntryNote = useCallback(
    (entryId: string, rawText: string, tagIds: string[]) => {
      setEntryNotes((prev) => upsertEntryNote(prev, entryId, rawText, tagIds));
    },
    []
  );

  const handleDeleteEntryNote = useCallback((entryId: string) => {
    setEntryNotes((prev) => deleteEntryNote(prev, entryId));
  }, []);

  const handleToggleFilterTag = useCallback((tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  }, []);

  const handleClearSelectedTags = useCallback(() => {
    setSelectedTagIds([]);
  }, []);

  const handleCreateTag = useCallback(
    (name: string, color: NoteTagColorId): { ok: boolean; error?: string } => {
      const res = createNoteTag(noteTags, name, color);
      if (!res.created) {
        return { ok: false, error: res.error };
      }
      setNoteTags(res.tags);
      return { ok: true };
    },
    [noteTags]
  );

  const handleDeleteTag = useCallback(
    (tagId: string) => {
      const cleaned = deleteNoteTag(noteTags, entryNotes, tagId);
      setNoteTags(cleaned.tags);
      setEntryNotes(cleaned.notes);
      setSelectedTagIds((prev) => prev.filter((id) => id !== tagId));
    },
    [noteTags, entryNotes]
  );

  const activeBuild = useMemo(() => {
    return (
      buildsState.builds.find((b) => b.id === buildsState.activeBuildId) ??
      buildsState.builds[0] ??
      createDefaultBuild()
    );
  }, [buildsState]);

  const pinnedIds = useMemo(() => new Set(activeBuild.entryIds), [activeBuild.entryIds]);

  const entryMap = useMemo(() => {
    const map = new Map<string, DictionaryEntry>();
    if (dictionary) {
      for (const entry of dictionary.entries) {
        map.set(entry.id, entry);
      }
    }
    return map;
  }, [dictionary]);

  const filteredEntries = useMemo(() => {
    if (!dictionary) return [];
    return searchEntries(dictionary.entries, {
      query,
      direction,
      sectionId: selectedSectionId,
      group: selectedGroup,
      era,
      sort,
      onlyPinned,
      pinnedIds,
      onlyWithNotes,
      selectedTagIds,
      entryNotes,
      noteTags,
    });
  }, [
    dictionary,
    query,
    direction,
    selectedSectionId,
    selectedGroup,
    era,
    sort,
    onlyPinned,
    pinnedIds,
    onlyWithNotes,
    selectedTagIds,
    entryNotes,
    noteTags,
  ]);

  const activeSection = useMemo(() => {
    if (!dictionary || selectedSectionId === null) return null;
    return dictionary.sections.find((s) => s.id === selectedSectionId) ?? null;
  }, [dictionary, selectedSectionId]);

  const handleCopyText = useCallback((text: string, key: string) => {
    poeAudioEngine.playCopySfx();
    const finish = () => {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(finish).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        finish();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      finish();
    }
  }, []);

  const handleTogglePin = useCallback((entryId: string) => {
    setBuildsState((prev) => ({
      ...prev,
      builds: prev.builds.map((b) => {
        if (b.id !== prev.activeBuildId) return b;
        const exists = b.entryIds.includes(entryId);
        return {
          ...b,
          entryIds: exists
            ? b.entryIds.filter((id) => id !== entryId)
            : [...b.entryIds, entryId],
          checkedIds: exists
            ? b.checkedIds.filter((id) => id !== entryId)
            : b.checkedIds,
          updatedAt: Date.now(),
        };
      }),
    }));
  }, []);

  const handleAddMultipleToBuild = useCallback(
    (entryIds: string[], buildTitleHint?: string) => {
      if (entryIds.length === 0) return;
      setBuildsState((prev) => ({
        ...prev,
        builds: prev.builds.map((b) => {
          if (b.id !== prev.activeBuildId) return b;
          const merged = Array.from(new Set([...b.entryIds, ...entryIds]));
          const shouldSuggestName =
            buildTitleHint &&
            b.id === 'default-build' &&
            b.name === 'Môj hlavný build' &&
            b.entryIds.length === 0;
          return {
            ...b,
            name: shouldSuggestName ? buildTitleHint : b.name,
            entryIds: merged,
            updatedAt: Date.now(),
          };
        }),
      }));
    },
    []
  );

  const handleCreateBuild = useCallback((name: string) => {
    const newBuild: SavedBuild = {
      id: `build-${Date.now()}`,
      name,
      className: '',
      notes: '',
      entryIds: [],
      checkedIds: [],
      updatedAt: Date.now(),
    };
    setBuildsState((prev) => ({
      builds: [...prev.builds, newBuild],
      activeBuildId: newBuild.id,
    }));
  }, []);

  const handleDeleteBuild = useCallback((buildId: string) => {
    setBuildsState((prev) => {
      if (prev.builds.length <= 1) return prev;
      const remaining = prev.builds.filter((b) => b.id !== buildId);
      const nextActive =
        prev.activeBuildId === buildId ? remaining[0].id : prev.activeBuildId;
      return {
        builds: remaining,
        activeBuildId: nextActive,
      };
    });
  }, []);

  const handleUpdateBuildNotes = useCallback((notes: string) => {
    setBuildsState((prev) => ({
      ...prev,
      builds: prev.builds.map((b) =>
        b.id === prev.activeBuildId ? { ...b, notes, updatedAt: Date.now() } : b
      ),
    }));
  }, []);

  const handleToggleChecked = useCallback((entryId: string) => {
    setBuildsState((prev) => ({
      ...prev,
      builds: prev.builds.map((b) => {
        if (b.id !== prev.activeBuildId) return b;
        const checked = b.checkedIds.includes(entryId);
        return {
          ...b,
          checkedIds: checked
            ? b.checkedIds.filter((id) => id !== entryId)
            : [...b.checkedIds, entryId],
          updatedAt: Date.now(),
        };
      }),
    }));
  }, []);

  const handleClearBuildEntries = useCallback(() => {
    setBuildsState((prev) => ({
      ...prev,
      builds: prev.builds.map((b) =>
        b.id === prev.activeBuildId
          ? { ...b, entryIds: [], checkedIds: [], updatedAt: Date.now() }
          : b
      ),
    }));
  }, []);

  const handleExportCurrentCsv = useCallback(() => {
    if (!dictionary) return;
    if (activeTab === 'my-build') {
      const list = activeBuild.entryIds
        .map((id) => entryMap.get(id))
        .filter((e): e is DictionaryEntry => Boolean(e));
      const csv = exportEntriesToCsv(
        list.length > 0 ? list : dictionary.entries,
        entryNotes,
        noteTags
      );
      downloadCsvFile(csv, 'poe2-moj-build-sk.csv');
      return;
    }
    const target = filteredEntries.length > 0 ? filteredEntries : dictionary.entries;
    const csv = exportEntriesToCsv(target, entryNotes, noteTags);
    downloadCsvFile(csv, 'poe2-slovnik-sk.csv');
  }, [
    activeTab,
    activeBuild.entryIds,
    dictionary,
    entryMap,
    entryNotes,
    noteTags,
    filteredEntries,
  ]);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setDirection('both');
    setSelectedGroup('all');
    setSelectedSectionId(null);
    setEra('all');
    setSort('relevance');
    setOnlyPinned(false);
    setOnlyWithNotes(false);
    setSelectedTagIds([]);
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col text-[#E8DFD1]">
      {backgroundMode === 'off' ? (
        <div
          data-testid="vanta-waves-bg"
          data-ready="false"
          data-mode="off"
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none bg-[#120E0B]"
        />
      ) : (
        <VantaWavesBackground
          color={0x2d241d}
          shininess={19.0}
          waveHeight={10.5}
          waveSpeed={0.75}
          zoom={0.8565450643776824}
          mouseControls={true}
          touchControls={true}
          gyroControls={false}
          minHeight={200.0}
          minWidth={200.0}
          scale={1.0}
          scaleMobile={1.0}
          backgroundAlpha={1}
          paused={backgroundMode === 'paused'}
        />
      )}

      <div className="relative z-10 flex min-h-screen flex-col">
        <TopBar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          pinnedCount={activeBuild.entryIds.length}
          onExportCsv={handleExportCurrentCsv}
          backgroundMode={backgroundMode}
          onCycleBackgroundMode={handleCycleBackgroundMode}
          musicEnabled={audioSettings.musicEnabled}
          musicStatus={musicStatus}
          onToggleMusic={handleToggleMusic}
          sfxEnabled={audioSettings.sfxEnabled}
          onToggleSfx={handleToggleSfx}
        />

      <main className="flex-1 flex flex-col">
        {loading ? (
          <div className="mx-auto w-full max-w-[1440px] flex flex-1">
            <div className="hidden lg:block w-[276px] border-r border-[#2A221A] bg-[#12100E] p-4 space-y-3">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="h-8 rounded bg-[#1B1713] animate-pulse" />
              ))}
            </div>
            <div className="flex-1 p-6 sm:p-8 space-y-5 max-w-[1100px] mx-auto">
              <div className="h-9 w-72 rounded bg-[#1B1713] animate-pulse" />
              <div className="h-28 rounded bg-[#151210] border border-[#2C241C] animate-pulse" />
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div key={idx} className="h-11 rounded bg-[#151210] animate-pulse" />
                ))}
              </div>
            </div>
          </div>
        ) : loadError || !dictionary ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="poe-surface max-w-md w-full rounded-md p-6 text-center space-y-4">
              <h1
                className="text-xl font-semibold text-[#E4C382]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Chyba pri načítaní slovníka
              </h1>
              <p className="text-sm text-[#A49888]">
                {loadError ?? 'Slovník sa nepodarilo spracovať.'}
              </p>
              <button
                type="button"
                onClick={() => void loadDictionary()}
                className="inline-flex items-center gap-2 rounded border border-[#C8A25A] bg-[#2A2116] px-4 py-2 text-sm font-medium text-[#F4DBA4] hover:bg-[#35291B] transition-colors"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Skúsiť znova</span>
              </button>
            </div>
          </div>
        ) : activeTab === 'dictionary' ? (
          <div className="mx-auto w-full max-w-[1440px] flex flex-1">
            <CategorySidebar
              sections={dictionary.sections}
              totalEntries={dictionary.entries.length}
              selectedGroup={selectedGroup}
              selectedSectionId={selectedSectionId}
              onSelectAll={() => {
                setSelectedGroup('all');
                setSelectedSectionId(null);
              }}
              onSelectGroup={(group) => {
                setSelectedGroup(group);
                setSelectedSectionId(null);
              }}
              onSelectSection={(secId) => {
                setSelectedSectionId(secId);
                setSelectedGroup('all');
              }}
              mobileOpen={mobileCategoriesOpen}
              onCloseMobile={() => setMobileCategoriesOpen(false)}
            />
            <DictionaryTable
              entries={filteredEntries}
              totalEntries={dictionary.entries.length}
              activeSection={activeSection}
              activeGroup={selectedGroup}
              query={query}
              onQueryChange={setQuery}
              direction={direction}
              onDirectionChange={setDirection}
              era={era}
              onEraChange={setEra}
              sort={sort}
              onSortChange={setSort}
              onlyPinned={onlyPinned}
              onOnlyPinnedChange={setOnlyPinned}
              onlyWithNotes={onlyWithNotes}
              onOnlyWithNotesChange={setOnlyWithNotes}
              entryNotes={entryNotes}
              notesCount={notesCount}
              noteTags={noteTags}
              tagCounts={tagCounts}
              selectedTagIds={selectedTagIds}
              onToggleFilterTag={handleToggleFilterTag}
              onClearSelectedTags={handleClearSelectedTags}
              onCreateTag={handleCreateTag}
              onDeleteTag={handleDeleteTag}
              onSaveEntryNote={handleSaveEntryNote}
              onDeleteEntryNote={handleDeleteEntryNote}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              onSelectSection={(secId) => {
                setSelectedSectionId(secId);
                setSelectedGroup('all');
              }}
              onResetFilters={handleResetFilters}
              onOpenMobileCategories={() => setMobileCategoriesOpen(true)}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
            />
          </div>
        ) : activeTab === 'decoder' ? (
          <BuildDecoderView
            entries={dictionary.entries}
            pinnedIds={pinnedIds}
            onTogglePin={handleTogglePin}
            onAddMultipleToBuild={handleAddMultipleToBuild}
            copiedKey={copiedKey}
            onCopyText={handleCopyText}
          />
        ) : (
          <MyBuildView
            builds={buildsState.builds}
            activeBuild={activeBuild}
            entryMap={entryMap}
            entryNotes={entryNotes}
            noteTags={noteTags}
            onSelectBuild={(buildId) =>
              setBuildsState((prev) => ({ ...prev, activeBuildId: buildId }))
            }
            onCreateBuild={handleCreateBuild}
            onDeleteBuild={handleDeleteBuild}
            onUpdateBuildNotes={handleUpdateBuildNotes}
            onToggleChecked={handleToggleChecked}
            onRemoveEntry={handleTogglePin}
            onClearBuildEntries={handleClearBuildEntries}
            onExportBuildCsv={handleExportCurrentCsv}
            onNavigateToDictionary={() => handleTabChange('dictionary')}
            onNavigateToDecoder={() => handleTabChange('decoder')}
            copiedKey={copiedKey}
            onCopyText={handleCopyText}
          />
        )}
      </main>

      <footer className="border-t border-[#2E251C] bg-[#100D0A]/86">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3.5 text-xs text-[#8C7F6F]">
          <div>
            <span>Slovenský komunitný preklad Path of Exile 2</span>
            {dictionary && (
              <>
                <span className="mx-2 text-[#45392C]" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{dictionary.meta.version}</span>
                <span className="mx-2 text-[#45392C]" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{dictionary.entries.length}</span>
                <span> pojmov</span>
              </>
            )}
          </div>
          <div>
            <span>Klávesové skratky: </span>
            <kbd className="rounded border border-[#342A20] bg-[#16120F] px-1.5 py-0.5 font-mono text-[11px] text-[#A49888]">
              /
            </kbd>
            <span> hľadať</span>
            <span className="mx-2 text-[#45392C]" aria-hidden="true">·</span>
            <span>Kliknutím na pojem ho okamžite skopíruješ do hry</span>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
