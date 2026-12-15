import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countEntryNotes,
  countNotesByTag,
  createNoteTag,
  DEFAULT_NOTE_TAGS,
  deleteEntryNote,
  deleteNoteTag,
  MAX_ENTRY_NOTE_LENGTH,
  normalizeNoteText,
  parseStoredEntryNotes,
  toggleEntryTag,
  upsertEntryNote,
} from './entryNotes';

test('normalizeNoteText trims, collapses whitespace/newlines, and enforces max length', () => {
  assert.equal(normalizeNoteText('  Hlavné   kúzlo\nna clear  '), 'Hlavné kúzlo na clear');
  assert.equal(normalizeNoteText('   \n\t  '), '');

  const veryLong = 'a'.repeat(MAX_ENTRY_NOTE_LENGTH + 50);
  assert.equal(normalizeNoteText(veryLong).length, MAX_ENTRY_NOTE_LENGTH);
});

test('upsertEntryNote inserts, updates text and tags, supports tag-only notes, and deletes when cleared', () => {
  const empty = {};
  const added = upsertEntryNote(empty, '9-1', '  Skvelé s Archmage  ', ['tag-core']);
  assert.deepEqual(added, {
    '9-1': { text: 'Skvelé s Archmage', tagIds: ['tag-core'] },
  });
  assert.equal(countEntryNotes(added), 1);

  // No-op returns same reference
  assert.equal(upsertEntryNote(added, '9-1', 'Skvelé s Archmage', ['tag-core']), added);

  // Tag-only note persists even when text is empty
  const tagOnly = upsertEntryNote(added, '9-1', '   ', ['tag-boss']);
  assert.deepEqual(tagOnly, {
    '9-1': { text: '', tagIds: ['tag-boss'] },
  });
  assert.equal(countEntryNotes(tagOnly), 1);

  // Clearing both text and tags removes the key cleanly
  const cleared = upsertEntryNote(tagOnly, '9-1', '   ', []);
  assert.deepEqual(cleared, {});
  assert.equal(countEntryNotes(cleared), 0);
});

test('createNoteTag validates empty and duplicate names (diacritic-insensitive) and assigns color', () => {
  const emptyRes = createNoteTag(DEFAULT_NOTE_TAGS, '   ', 'amethyst');
  assert.equal(emptyRes.created, null);
  assert.ok(emptyRes.error);

  const dupRes = createNoteTag(DEFAULT_NOTE_TAGS, 'cistenie map', 'emerald');
  assert.equal(dupRes.created, null);
  assert.ok(dupRes.error);

  const okRes = createNoteTag(DEFAULT_NOTE_TAGS, 'Endgame Atlas', 'amethyst');
  assert.ok(okRes.created);
  assert.equal(okRes.created.name, 'Endgame Atlas');
  assert.equal(okRes.created.color, 'amethyst');
  assert.equal(okRes.tags.length, DEFAULT_NOTE_TAGS.length + 1);
});

test('deleteNoteTag removes tag and cleans up references from entry notes', () => {
  const notes = {
    '1-1': { text: 'Má text aj tag', tagIds: ['tag-core', 'tag-boss'] },
    '2-2': { text: '', tagIds: ['tag-boss'] },
  };

  assert.deepEqual(countNotesByTag(notes), { 'tag-core': 1, 'tag-boss': 2 });

  const result = deleteNoteTag(DEFAULT_NOTE_TAGS, notes, 'tag-boss');
  assert.ok(!result.tags.some((t) => t.id === 'tag-boss'));
  assert.deepEqual(result.notes, {
    '1-1': { text: 'Má text aj tag', tagIds: ['tag-core'] },
  });
});

test('toggleEntryTag and deleteEntryNote update notes cleanly', () => {
  const withTag = toggleEntryTag({}, '5-1', 'tag-core');
  assert.deepEqual(withTag, { '5-1': { text: '', tagIds: ['tag-core'] } });

  const toggledOff = toggleEntryTag(withTag, '5-1', 'tag-core');
  assert.deepEqual(toggledOff, {});

  const two = {
    '1-1': { text: 'A', tagIds: [] },
    '2-2': { text: 'B', tagIds: ['tag-clear'] },
  };
  assert.equal(deleteEntryNote(two, 'missing'), two);
  assert.deepEqual(deleteEntryNote(two, '1-1'), {
    '2-2': { text: 'B', tagIds: ['tag-clear'] },
  });
});

test('parseStoredEntryNotes migrates legacy string notes and loads structured records', () => {
  const migrated = parseStoredEntryNotes({
    '1-1': 'Stará poznámka v string formáte',
    '2-2': { text: 'Nová poznámka', tagIds: ['tag-core', 'tag-core'] },
    '3-3': '   ',
  });

  assert.deepEqual(migrated, {
    '1-1': { text: 'Stará poznámka v string formáte', tagIds: [] },
    '2-2': { text: 'Nová poznámka', tagIds: ['tag-core'] },
  });
});
