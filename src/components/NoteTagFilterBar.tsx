import { useState } from 'react';
import { Check, Plus, Tag, X } from 'lucide-react';
import {
  MAX_TAG_NAME_LENGTH,
  NOTE_TAG_COLOR_MAP,
  NOTE_TAG_COLORS,
  type NoteTag,
  type NoteTagColorId,
} from '../utils/entryNotes';

interface NoteTagFilterBarProps {
  tags: NoteTag[];
  tagCounts: Record<string, number>;
  selectedTagIds: string[];
  onToggleFilterTag: (tagId: string) => void;
  onClearSelectedTags: () => void;
  onCreateTag: (name: string, color: NoteTagColorId) => { ok: boolean; error?: string };
  onDeleteTag: (tagId: string) => void;
}

export function NoteTagFilterBar({
  tags,
  tagCounts,
  selectedTagIds,
  onToggleFilterTag,
  onClearSelectedTags,
  onCreateTag,
  onDeleteTag,
}: NoteTagFilterBarProps) {
  const [managerOpen, setManagerOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState<NoteTagColorId>('gold');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmitNewTag = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onCreateTag(newTagName, newTagColor);
    if (!res.ok) {
      setFormError(res.error ?? 'Nepodarilo sa vytvoriť tag.');
      return;
    }
    setNewTagName('');
    setFormError(null);
  };

  return (
    <div className="border-t border-[#261F18] pt-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#8D8070] mr-1">
          <Tag className="h-3.5 w-3.5 text-[#A78B59]" aria-hidden="true" />
          <span>Tagy poznámok:</span>
        </span>

        {tags.map((tag) => {
          const isSelected = selectedTagIds.includes(tag.id);
          const count = tagCounts[tag.id] ?? 0;
          const colorMeta = NOTE_TAG_COLOR_MAP[tag.color] ?? NOTE_TAG_COLOR_MAP.gold;

          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggleFilterTag(tag.id)}
              title={
                isSelected
                  ? `Zrušiť filter tagu '${tag.name}'`
                  : `Filtrovať poznámky podľa tagu '${tag.name}'`
              }
              className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C8A25A] ${
                isSelected
                  ? colorMeta.chipActiveClass
                  : 'border-[#2E261E] bg-[#0F0D0B] text-[#B5A896] hover:border-[#4A3B2C] hover:text-[#EFE7DA]'
              }`}
            >
              <span
                className="h-2 w-2 rotate-45 shrink-0"
                style={{ backgroundColor: colorMeta.swatchHex }}
                aria-hidden="true"
              />
              <span>{tag.name}</span>
              {count > 0 && (
                <span className="font-mono text-[11px] tabular-nums opacity-80">
                  ({count})
                </span>
              )}
            </button>
          );
        })}

        {selectedTagIds.length > 0 && (
          <button
            type="button"
            onClick={onClearSelectedTags}
            className="inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-xs text-[#A89A87] hover:text-[#E4C382] transition-colors whitespace-nowrap shrink-0"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Všetky tagy</span>
          </button>
        )}

        <button
          type="button"
          aria-expanded={managerOpen}
          onClick={() => {
            setManagerOpen((prev) => !prev);
            setFormError(null);
          }}
          className={`inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ml-auto ${
            managerOpen
              ? 'border-[#C8A25A] bg-[#2B2217] text-[#F4DBA4]'
              : 'border-[#382D22] bg-[#16120E] text-[#C8A25A] hover:border-[#C8A25A] hover:bg-[#221B14]'
          }`}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Nový tag</span>
        </button>
      </div>

      {/* Inline Custom Tag Creator & Manager */}
      {managerOpen && (
        <div className="rounded border border-[#3E3225] bg-[#110E0B] p-3 space-y-3">
          <form onSubmit={handleSubmitNewTag} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex-1 min-w-0">
                <label htmlFor="new-note-tag-name" className="sr-only">
                  Názov nového tagu
                </label>
                <input
                  id="new-note-tag-name"
                  type="text"
                  maxLength={MAX_TAG_NAME_LENGTH}
                  value={newTagName}
                  onChange={(e) => {
                    setNewTagName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Vlastný tag (napr. Endgame Atlas, Liga 1, Obrana)..."
                  className="w-full rounded border border-[#3B2F23] bg-[#0B0907] px-3 py-1.5 text-xs sm:text-sm text-[#F2EAE0] placeholder:text-[#75695B] focus:border-[#C8A25A] focus:outline-none focus:ring-1 focus:ring-[#C8A25A]/60"
                />
              </div>

              <div
                role="radiogroup"
                aria-label="Farba tagu"
                className="flex items-center gap-1.5 shrink-0"
              >
                {NOTE_TAG_COLORS.map((color) => {
                  const active = newTagColor === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`Farba tagu: ${color.label}`}
                      title={color.label}
                      onClick={() => setNewTagColor(color.id)}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A] ${
                        active
                          ? 'border-[#F4DBA4] bg-[#2A2116]'
                          : 'border-[#2E261E] bg-[#15110D] hover:border-[#5A4733]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rotate-45 flex items-center justify-center"
                        style={{ backgroundColor: color.swatchHex }}
                      >
                        {active && (
                          <Check className="h-2.5 w-2.5 -rotate-45 text-[#0E0B08]" strokeWidth={3} aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded border border-[#C8A25A] bg-[#2B2217] px-3 py-1.5 text-xs font-semibold text-[#F4DBA4] hover:bg-[#382C1D] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pridať tag</span>
              </button>
            </div>

            {formError && (
              <p className="text-xs text-[#E07A7A]" role="alert">
                {formError}
              </p>
            )}
          </form>

          {/* Existing Tags with Quick Delete */}
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#241D16]">
              <span className="text-[11px] text-[#847768] mr-1">Spravovať tagy:</span>
              {tags.map((tag) => {
                const colorMeta = NOTE_TAG_COLOR_MAP[tag.color] ?? NOTE_TAG_COLOR_MAP.gold;
                return (
                  <span
                    key={tag.id}
                    className={`inline-flex items-center gap-1.5 rounded-[3px] border pl-2 pr-1 py-0.5 text-[11px] ${colorMeta.chipClass}`}
                  >
                    <span
                      className="h-1.5 w-1.5 rotate-45 shrink-0"
                      style={{ backgroundColor: colorMeta.swatchHex }}
                      aria-hidden="true"
                    />
                    <span>{tag.name}</span>
                    <button
                      type="button"
                      onClick={() => onDeleteTag(tag.id)}
                      aria-label={`Zmazať tag '${tag.name}'`}
                      title={`Zmazať tag '${tag.name}'`}
                      className="inline-flex h-4 w-4 items-center justify-center rounded hover:bg-black/30 hover:text-[#FFD0D0] transition-colors"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
