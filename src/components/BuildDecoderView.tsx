import { useMemo, useState } from 'react';
import { Bookmark, BookmarkPlus, Check, Copy, Trash2 } from 'lucide-react';
import type { DictionaryEntry } from '../types/dictionary';
import { decodeBuildText, SAMPLE_BUILDS } from '../utils/dictionary';
import { OrnamentalRule } from './GothicOrnaments';
import { OrbIconSlot } from './OrbIconSlot';

type DecoderDisplayMode = 'bilingual' | 'sk' | 'en-highlight';

interface BuildDecoderViewProps {
  entries: DictionaryEntry[];
  pinnedIds: Set<string>;
  onTogglePin: (entryId: string) => void;
  onAddMultipleToBuild: (entryIds: string[], buildTitleHint?: string) => void;
  copiedKey: string | null;
  onCopyText: (text: string, key: string) => void;
}

export function BuildDecoderView({
  entries,
  pinnedIds,
  onTogglePin,
  onAddMultipleToBuild,
  copiedKey,
  onCopyText,
}: BuildDecoderViewProps) {
  const [inputText, setInputText] = useState<string>(SAMPLE_BUILDS[0].text);
  const [displayMode, setDisplayMode] = useState<DecoderDisplayMode>('bilingual');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [activePresetTitle, setActivePresetTitle] = useState<string | undefined>(
    SAMPLE_BUILDS[0].title
  );

  const decoded = useMemo(() => decodeBuildText(inputText, entries), [inputText, entries]);

  const plainTranslatedText = useMemo(() => {
    return decoded.segments
      .map((seg) => {
        if (!seg.entry) return seg.text;
        if (displayMode === 'sk') return seg.entry.sk;
        return `${seg.text} (${seg.entry.sk})`;
      })
      .join('');
  }, [decoded.segments, displayMode]);

  const handleSaveAllDetected = () => {
    if (decoded.matches.length === 0) return;
    const ids = decoded.matches.map((m) => m.entry.id);
    onAddMultipleToBuild(ids, activePresetTitle);
    setSavedNotice(`Pridaných ${ids.length} pojmov do Môj build`);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-2.5">
        <div className="space-y-1.5">
          <h1
            className="text-2xl sm:text-3xl font-semibold tracking-[0.03em] text-[#E8D09B] text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Prekladač buildu
          </h1>
          <p className="max-w-3xl text-sm text-[#A49888]">
            Vlož anglický popis buildu z Maxrollu, Mobalytics, YouTube alebo Redditu. Nástroj okamžite rozpozná všetky schopnosti, podporné kamene, keystony a mechaniky z komunitného slovníka a ukáže ich presný slovenský preklad.
          </p>
        </div>
        <OrnamentalRule />
      </div>

      {/* Preset Build Selectors */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#9B8E7C]">
          Rýchle ukážkové buildy na vyskúšanie:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {SAMPLE_BUILDS.map((preset) => {
            const isSelected = inputText.trim() === preset.text.trim();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setInputText(preset.text);
                  setActivePresetTitle(preset.title);
                }}
                className={`rounded border px-3.5 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#C8A25A] bg-[#241C14]'
                    : 'border-[#2E261E] bg-[#151210] hover:border-[#4A3B2C] hover:bg-[#1B1612]'
                }`}
              >
                <div className="text-sm font-semibold text-[#E8DFD1] truncate">
                  {preset.title}
                </div>
                <div className="text-xs text-[#988C7B] truncate mt-0.5">
                  {preset.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Column Input & Live Decoded Output */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Input Column */}
        <div className="poe-surface rounded-md flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-[#2C241C] bg-[#191512] px-4 py-2.5">
            <label
              htmlFor="build-decoder-input"
              className="text-xs font-semibold tracking-[0.04em] text-[#C8A25A]"
            >
              Anglický text buildu
            </label>
            <button
              type="button"
              onClick={() => {
                setInputText('');
                setActivePresetTitle(undefined);
              }}
              disabled={!inputText}
              className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-[#9B8E7C] hover:bg-[#251E18] hover:text-[#E8DFD1] disabled:opacity-40 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Vymazať</span>
            </button>
          </div>
          <textarea
            id="build-decoder-input"
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setActivePresetTitle(undefined);
            }}
            rows={11}
            placeholder="Vlož sem anglický zoznam schopností, gem linkov alebo pasívok (napr. Spark + Arcane Tempo + Spell Echo, Mind Over Matter)..."
            className="flex-1 w-full resize-y bg-[#0F0D0B] p-4 font-mono text-[13px] leading-relaxed text-[#ECE4D7] placeholder:text-[#6E6356] focus:outline-none"
          />
        </div>

        {/* Live Translated Output Column */}
        <div className="poe-surface rounded-md flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C241C] bg-[#191512] px-4 py-2">
            <div
              role="group"
              aria-label="Režim zobrazenia prekladu"
              className="inline-flex rounded border border-[#2E261E] bg-[#0F0D0B] p-0.5"
            >
              {(
                [
                  { id: 'bilingual', label: 'Dvojjazyčne' },
                  { id: 'sk', label: 'Slovenský text' },
                  { id: 'en-highlight', label: 'Zvýraznený originál' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={displayMode === mode.id}
                  onClick={() => setDisplayMode(mode.id)}
                  className={`rounded-[3px] px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    displayMode === mode.id
                      ? 'bg-[#292119] text-[#E4C382]'
                      : 'text-[#9A8E7E] hover:text-[#E8DFD1]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={decoded.matches.length === 0}
              onClick={() => onCopyText(plainTranslatedText, 'decoder-full-output')}
              className="inline-flex items-center gap-1.5 rounded border border-[#3E3226] bg-[#201A14] px-2.5 py-1 text-xs font-medium text-[#E4C382] hover:border-[#C8A25A] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedKey === 'decoder-full-output' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#68A67D]" aria-hidden="true" />
                  <span>Skopírované</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Skopírovať výstup</span>
                </>
              )}
            </button>
          </div>

          <div
            data-testid="decoded-output"
            className="flex-1 overflow-y-auto bg-[#110F0D] p-4 text-sm leading-7 text-[#D2C7B7] whitespace-pre-wrap"
          >
            {inputText.trim().length === 0 ? (
              <p className="text-[#786D5F]">
                Po vložení anglického textu sa tu zobrazí preklad s klikateľnými pojmami.
              </p>
            ) : (
              decoded.segments.map((seg, idx) => {
                if (!seg.entry) {
                  return <span key={idx}>{seg.text}</span>;
                }
                const segCopyKey = `dec-${idx}-${seg.entry.id}`;
                const isCopied = copiedKey === segCopyKey;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onCopyText(seg.entry!.sk, segCopyKey)}
                    title={`${seg.entry.en} = ${seg.entry.sk} (${seg.entry.sectionShortTitle}) — klikni pre skopírovanie SK`}
                    className="inline rounded-[3px] border border-[#4F3F2E] bg-[#251D15] px-1.5 py-0.5 mx-0.5 text-left align-baseline hover:border-[#C8A25A] hover:bg-[#2F251A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]"
                  >
                    {displayMode === 'sk' && (
                      <span className="font-semibold text-[#E8C987]">{seg.entry.sk}</span>
                    )}
                    {displayMode === 'en-highlight' && (
                      <span className="font-medium text-[#F2EAE0]">{seg.text}</span>
                    )}
                    {displayMode === 'bilingual' && (
                      <>
                        <span className="text-[#CFC3B0]">{seg.text}</span>
                        <span className="mx-1 text-[#7D6A4E]" aria-hidden="true">→</span>
                        <span className="font-semibold text-[#E8C987]">{seg.entry.sk}</span>
                      </>
                    )}
                    {isCopied && (
                      <span className="ml-1 text-[11px] text-[#68A67D]">✓</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Extracted Terms Table */}
      <div className="poe-surface rounded-md overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2E261E] bg-[#191512] px-4 py-3">
          <div className="text-sm text-[#D6CBB9]">
            <span className="font-semibold text-[#E4C382]">Rozpoznané pojmy z buildu</span>
            <span className="mx-2 text-[#5A4B3C]" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#E8DFD1]">
              {decoded.matches.length}
            </span>
            <span className="text-[#9B8E7C]"> jedinečných pojmov (</span>
            <span className="font-mono tabular-nums text-[#C9B9A3]">{decoded.totalHits}</span>
            <span className="text-[#9B8E7C]"> výskytov)</span>
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="text-xs font-medium text-[#68A67D]">{savedNotice}</span>
            )}
            <button
              type="button"
              disabled={decoded.matches.length === 0}
              onClick={handleSaveAllDetected}
              className="inline-flex items-center gap-2 rounded border border-[#C8A25A] bg-[#2A2116] px-3.5 py-1.5 text-xs font-semibold text-[#F4DBA4] hover:bg-[#35291B] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Uložiť nájdené do Môj build</span>
            </button>
          </div>
        </div>

        {decoded.matches.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-[#8F8373]">
            V texte sa zatiaľ nenašli žiadne známe anglické pojmy zo slovníka Path of Exile 2.
          </div>
        ) : (
          <div className="divide-y divide-[#241E18]">
            <div className="hidden md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)_80px_60px] gap-4 bg-[#16120F] px-4 py-2 text-xs font-semibold text-[#B89D6D]">
              <div>Originál (EN)</div>
              <div>Slovenský preklad (SK)</div>
              <div>Kategória</div>
              <div className="text-right">Výskyt</div>
              <div className="text-right">Build</div>
            </div>
            {decoded.matches.map(({ entry, occurrences }) => {
              const isPinned = pinnedIds.has(entry.id);
              const copyKey = `dec-row-${entry.id}`;
              return (
                <div
                  key={entry.id}
                  className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1fr)_80px_60px] items-center gap-2 md:gap-4 px-4 py-2.5 hover:bg-[#1C1713] transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0 text-sm font-medium text-[#EFE7DA]">
                    <OrbIconSlot enName={entry.en} size="sm" />
                    <span className="truncate">{entry.en}</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => onCopyText(entry.sk, copyKey)}
                      aria-label={`Skopírovať '${entry.sk}'`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E4C382] hover:text-[#F4DBA4] truncate"
                    >
                      <span className="truncate">{entry.sk}</span>
                      {copiedKey === copyKey && (
                        <Check className="h-3.5 w-3.5 text-[#68A67D] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <div className="text-xs text-[#988C7B] truncate">{entry.sectionShortTitle}</div>
                  <div className="text-left md:text-right font-mono text-xs tabular-nums text-[#8F8373]">
                    {occurrences}×
                  </div>
                  <div className="flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => onTogglePin(entry.id)}
                      aria-pressed={isPinned}
                      aria-label={
                        isPinned
                          ? `Odopnúť '${entry.en}' z môjho buildu`
                          : `Pripnúť '${entry.en}' do môjho buildu`
                      }
                      className={`inline-flex h-8 w-8 items-center justify-center rounded border transition-colors ${
                        isPinned
                          ? 'border-[#C8A25A]/70 bg-[#2B2217] text-[#E4C382]'
                          : 'border-transparent text-[#857968] hover:border-[#3D3125] hover:bg-[#221C16] hover:text-[#E8DFD1]'
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${isPinned ? 'fill-[#C8A25A]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
