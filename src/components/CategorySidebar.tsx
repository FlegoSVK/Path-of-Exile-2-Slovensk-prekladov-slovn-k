import { useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import type { DictionarySection, SuperGroupId } from '../types/dictionary';
import { SUPER_GROUPS } from '../utils/dictionary';

interface CategorySidebarProps {
  sections: DictionarySection[];
  totalEntries: number;
  selectedGroup: SuperGroupId | 'all';
  selectedSectionId: number | null;
  onSelectAll: () => void;
  onSelectGroup: (group: SuperGroupId) => void;
  onSelectSection: (sectionId: number) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function CategorySidebar({
  sections,
  totalEntries,
  selectedGroup,
  selectedSectionId,
  onSelectAll,
  onSelectGroup,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: CategorySidebarProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<SuperGroupId, boolean>>({
    skills: true,
    classes: true,
    items: false,
    mechanics: false,
    world: false,
  });

  const toggleGroupExpand = (groupId: SuperGroupId) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleSelectAll = () => {
    onSelectAll();
    onCloseMobile();
  };

  const handleSelectGroup = (groupId: SuperGroupId) => {
    onSelectGroup(groupId);
    setExpandedGroups((prev) => ({ ...prev, [groupId]: true }));
    onCloseMobile();
  };

  const handleSelectSection = (sectionId: number) => {
    onSelectSection(sectionId);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#2A221A] px-4 py-3.5">
        <h2
          className="text-sm font-semibold tracking-[0.04em] text-[#E4C382]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Kategórie slovníka
        </h2>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Zavrieť kategórie"
          className="lg:hidden rounded p-1.5 text-[#A49888] hover:bg-[#241E18] hover:text-[#E8DFD1]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Kategórie slovníka"
        className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1"
      >
        <button
          type="button"
          onClick={handleSelectAll}
          className={`flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm transition-colors ${
            selectedGroup === 'all' && selectedSectionId === null
              ? 'bg-[#251E17] text-[#E4C382] font-semibold border border-[#4A3B2C]'
              : 'text-[#D6CBB9] hover:bg-[#1C1713] hover:text-[#F2EAE0] border border-transparent'
          }`}
        >
          <span className="truncate">Všetky pojmy</span>
          <span className="font-mono text-xs tabular-nums text-[#9B8E7C]">
            {totalEntries}
          </span>
        </button>

        <div className="my-2 h-px bg-[#261F18]" aria-hidden="true" />

        {SUPER_GROUPS.map((group) => {
          const groupSections = sections.filter((s) => s.group === group.id);
          const groupCount = groupSections.reduce((sum, s) => sum + s.count, 0);
          const isGroupSelected = selectedGroup === group.id && selectedSectionId === null;
          const isExpanded =
            expandedGroups[group.id] ||
            selectedGroup === group.id ||
            groupSections.some((s) => s.id === selectedSectionId);

          return (
            <div key={group.id} className="space-y-0.5">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroupExpand(group.id)}
                  aria-expanded={isExpanded}
                  aria-label={`${isExpanded ? 'Zbaliť' : 'Rozbaliť'} skupinu ${group.label}`}
                  className="rounded p-1.5 text-[#8E7F6E] hover:bg-[#1E1914] hover:text-[#E8DFD1] transition-colors shrink-0"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectGroup(group.id)}
                  className={`flex flex-1 min-w-0 items-center justify-between rounded px-2.5 py-1.5 text-left text-sm transition-colors ${
                    isGroupSelected
                      ? 'bg-[#251E17] text-[#E4C382] font-semibold border border-[#4A3B2C]'
                      : 'text-[#CFC3B0] hover:bg-[#1C1713] hover:text-[#F2EAE0] border border-transparent'
                  }`}
                >
                  <span className="truncate">{group.label}</span>
                  <span className="ml-2 font-mono text-xs tabular-nums text-[#8B7E6D] shrink-0">
                    {groupCount}
                  </span>
                </button>
              </div>

              {isExpanded && (
                <div className="ml-5 space-y-0.5 border-l border-[#261F18] pl-2.5 py-0.5">
                  {groupSections.map((section) => {
                    const isSecSelected = selectedSectionId === section.id;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => handleSelectSection(section.id)}
                        className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                          isSecSelected
                            ? 'bg-[#282018] text-[#E4C382] font-medium border border-[#4D3D2D]'
                            : 'text-[#9F9383] hover:bg-[#1B1612] hover:text-[#E8DFD1] border border-transparent'
                        }`}
                      >
                        <span className="truncate">{section.shortTitle}</span>
                        <span className="ml-2 font-mono text-[11px] tabular-nums text-[#7C7061] shrink-0">
                          {section.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[276px] shrink-0 border-r border-[#332920] bg-[#120E0B]/78">
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <button
            type="button"
            aria-label="Zavrieť pozadie kategórií"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/75"
          />
          <aside className="relative z-10 w-[300px] max-w-[85vw] h-full border-r border-[#3B2F23] bg-[#120E0B] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
