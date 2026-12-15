import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  decodeBuildText,
  exportEntriesToCsv,
  getHighlightSegments,
  normalizeForSearch,
  parseDictionaryText,
  searchEntries,
} from './dictionary';

const rawDictionaryPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Slovnik_path_of_exile_2_sk_feba8690.txt'
);
const rawText = fs.readFileSync(rawDictionaryPath, 'utf8');
const parsed = parseDictionaryText(rawText);

test('parses all 28 sections and all EN = SK entries from the attached dictionary file', () => {
  assert.equal(parsed.sections.length, 28);
  assert.ok(parsed.entries.length > 850, `Expected > 850 entries, got ${parsed.entries.length}`);

  const totalSectionCounts = parsed.sections.reduce((sum, s) => sum + s.count, 0);
  assert.equal(totalSectionCounts, parsed.entries.length);

  // Spot check first and last entries and tricky section 26 (unparenthesized version)
  assert.equal(parsed.entries[0].en, 'Path of Exile 2');
  assert.equal(parsed.entries[parsed.entries.length - 1].en, 'Kitava');

  const sec26 = parsed.sections.find((s) => s.id === 26);
  assert.ok(sec26);
  assert.equal(sec26.versionLabel, 'v0.2 – v1.0.0');
  assert.equal(sec26.era, 'post-ea');
});

test('normalizeForSearch removes Slovak diacritics and normalizes case', () => {
  assert.equal(normalizeForSearch('Bleskový šíp'), 'bleskovy sip');
  assert.equal(normalizeForSearch('Ľadová kaskáda — Čarodejka'), 'ladova kaskada — carodejka');
  assert.equal(normalizeForSearch("Sniper's Mark"), "sniper's mark");
});

test('searchEntries finds diacritic-insensitive SK and EN matches and ranks exact matches first', () => {
  const results = searchEntries(parsed.entries, {
    query: 'bleskovy sip',
    direction: 'both',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
  });

  assert.ok(results.length >= 1);
  assert.equal(results[0].en, 'Lightning Arrow');
  assert.equal(results[0].sk, 'Bleskový šíp');

  const enOnly = searchEntries(parsed.entries, {
    query: 'bleskovy sip',
    direction: 'en',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
  });
  assert.equal(enOnly.length, 0);

  const exactEn = searchEntries(parsed.entries, {
    query: 'Spark',
    direction: 'en',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
  });
  assert.equal(exactEn[0].en, 'Spark');
  assert.equal(exactEn[0].sk, 'Iskra');
});

test('getHighlightSegments maps normalized matches back to accented Slovak characters', () => {
  const segments = getHighlightSegments('Bleskový šíp', 'bleskovy');
  assert.equal(segments.length, 2);
  assert.deepEqual(segments[0], { text: 'Bleskový', match: true });
  assert.deepEqual(segments[1], { text: ' šíp', match: false });
});

test('decodeBuildText performs longest-match-first translation with strict word boundaries', () => {
  const sample =
    'Stormweaver uses Spark + Arcane Tempo + Lightning Arrow, Mind Over Matter, and March of time.';
  const result = decodeBuildText(sample, parsed.entries);

  const matchedEn = result.matches.map((m) => m.entry.en);
  assert.ok(matchedEn.includes('Stormweaver'));
  assert.ok(matchedEn.includes('Spark'));
  assert.ok(matchedEn.includes('Arcane Tempo'));
  assert.ok(matchedEn.includes('Lightning Arrow'));
  assert.ok(matchedEn.includes('Mind Over Matter'));
  // Ensure "Arc" did NOT falsely match inside "March"
  assert.ok(!matchedEn.includes('Arc'));
  assert.equal(result.totalHits, 5);
});

test('exportEntriesToCsv escapes quotes and includes UTF-8 BOM', () => {
  const csv = exportEntriesToCsv(parsed.entries.slice(0, 3));
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Originál (EN),Slovenský preklad (SK),Kategória,Verzia'));
  assert.ok(csv.includes('Exile,Vyhnanec'));

  const firstId = parsed.entries[0].id;
  const csvWithNotes = exportEntriesToCsv(
    parsed.entries.slice(0, 3),
    {
      [firstId]: { text: 'Hlavná hra, "komunitný preklad"', tagIds: ['tag-core'] },
    },
    [{ id: 'tag-core', name: 'Jadro buildu', color: 'gold' }]
  );
  assert.ok(csvWithNotes.includes('Originál (EN),Slovenský preklad (SK),Kategória,Verzia,Tagy,Poznámka'));
  assert.ok(csvWithNotes.includes('Jadro buildu,"Hlavná hra, ""komunitný preklad"""'));
});

test('searchEntries filters by onlyWithNotes, selectedTagIds, and matches text inside notes and tag names', () => {
  const spark = parsed.entries.find((e) => e.en === 'Spark');
  const arrow = parsed.entries.find((e) => e.en === 'Lightning Arrow');
  assert.ok(spark && arrow);

  const tags = [
    { id: 'tag-core', name: 'Jadro buildu', color: 'gold' as const },
    { id: 'tag-boss', name: 'Na bossov', color: 'crimson' as const },
  ];
  const notes = {
    [spark.id]: { text: 'Použiť s Archmage v akte 2 na rýchly clear', tagIds: ['tag-core'] },
    [arrow.id]: { text: '', tagIds: ['tag-boss'] },
  };

  const onlyNoted = searchEntries(parsed.entries, {
    query: '',
    direction: 'both',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
    onlyWithNotes: true,
    entryNotes: notes,
    noteTags: tags,
  });
  assert.equal(onlyNoted.length, 2);

  const onlyBossTag = searchEntries(parsed.entries, {
    query: '',
    direction: 'both',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
    selectedTagIds: ['tag-boss'],
    entryNotes: notes,
    noteTags: tags,
  });
  assert.equal(onlyBossTag.length, 1);
  assert.equal(onlyBossTag[0].id, arrow.id);

  const byNoteText = searchEntries(parsed.entries, {
    query: 'rychly clear',
    direction: 'both',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
    entryNotes: notes,
    noteTags: tags,
  });
  assert.ok(byNoteText.some((e) => e.id === spark.id));

  const byTagName = searchEntries(parsed.entries, {
    query: 'bossov',
    direction: 'both',
    sectionId: null,
    group: 'all',
    era: 'all',
    sort: 'relevance',
    entryNotes: notes,
    noteTags: tags,
  });
  assert.ok(byTagName.some((e) => e.id === arrow.id));
});
