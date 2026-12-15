import type { SavedBuild } from '../types/dictionary';

const BUILDS_STORAGE_KEY = 'poe2_sk_glossary_builds_v1';
const ACTIVE_BUILD_STORAGE_KEY = 'poe2_sk_glossary_active_build_v1';

export function createDefaultBuild(): SavedBuild {
  return {
    id: 'default-build',
    name: 'Môj hlavný build',
    className: '',
    notes: '',
    entryIds: [],
    checkedIds: [],
    updatedAt: Date.now(),
  };
}

export function loadSavedBuilds(): { builds: SavedBuild[]; activeBuildId: string } {
  try {
    const raw = window.localStorage.getItem(BUILDS_STORAGE_KEY);
    if (!raw) {
      const def = createDefaultBuild();
      return { builds: [def], activeBuildId: def.id };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const def = createDefaultBuild();
      return { builds: [def], activeBuildId: def.id };
    }

    const validBuilds: SavedBuild[] = parsed
      .filter((item): item is SavedBuild => {
        return (
          typeof item === 'object' &&
          item !== null &&
          typeof (item as SavedBuild).id === 'string' &&
          typeof (item as SavedBuild).name === 'string' &&
          Array.isArray((item as SavedBuild).entryIds)
        );
      })
      .map((b) => ({
        id: b.id,
        name: b.name,
        className: typeof b.className === 'string' ? b.className : '',
        notes: typeof b.notes === 'string' ? b.notes : '',
        entryIds: b.entryIds.filter((id): id is string => typeof id === 'string'),
        checkedIds: Array.isArray(b.checkedIds)
          ? b.checkedIds.filter((id): id is string => typeof id === 'string')
          : [],
        updatedAt: typeof b.updatedAt === 'number' ? b.updatedAt : Date.now(),
      }));

    if (validBuilds.length === 0) {
      const def = createDefaultBuild();
      return { builds: [def], activeBuildId: def.id };
    }

    const storedActive = window.localStorage.getItem(ACTIVE_BUILD_STORAGE_KEY);
    const activeBuildId =
      storedActive && validBuilds.some((b) => b.id === storedActive)
        ? storedActive
        : validBuilds[0].id;

    return { builds: validBuilds, activeBuildId };
  } catch {
    const def = createDefaultBuild();
    return { builds: [def], activeBuildId: def.id };
  }
}

export function persistBuilds(builds: SavedBuild[], activeBuildId: string): void {
  try {
    window.localStorage.setItem(BUILDS_STORAGE_KEY, JSON.stringify(builds));
    window.localStorage.setItem(ACTIVE_BUILD_STORAGE_KEY, activeBuildId);
  } catch {
    // Ignore storage quota errors in private browsing contexts
  }
}
