import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseDictionaryText } from './dictionary';
import { getOrbIconPath, ITEM_ICON_BY_EN } from './orbIcons';

const rawDictionaryPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Slovnik_path_of_exile_2_sk_feba8690.txt'
);
const parsed = parseDictionaryText(fs.readFileSync(rawDictionaryPath, 'utf8'));

test('section 14 (Platidla, orby, runy, esencie a remesla) has icons for all 14 orbs and 47/48 total items', () => {
  const section14Entries = parsed.entries.filter((e) => e.sectionId === 14);
  const section14Orbs = section14Entries.filter((e) => /\borb\b/i.test(e.en));
  assert.equal(section14Orbs.length, 14);

  for (const orb of section14Orbs) {
    assert.ok(getOrbIconPath(orb.en), `Missing orb icon mapping for '${orb.en}'`);
  }

  const withIcons = section14Entries.filter((e) => Boolean(getOrbIconPath(e.en)));
  assert.equal(withIcons.length, 47);
});

test('all mapped skill, spell, passive, class, and currency icon files exist on disk as valid WebP images', () => {
  const entries = Object.entries(ITEM_ICON_BY_EN);
  assert.ok(entries.length >= 430, `Expected >= 430 mapped icons, got ${entries.length}`);

  for (const [name, publicPath] of entries) {
    const diskPath = path.resolve(process.cwd(), 'public', publicPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing file on disk for '${name}': ${diskPath}`);
    const buf = fs.readFileSync(diskPath);
    assert.ok(buf.length > 200, `Icon file too small for '${name}'`);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP');
  }
});

test('key skills, spells, supports, keystones, classes, and currencies resolve to their dedicated icons', () => {
  assert.equal(getOrbIconPath('Divine Orb'), '/assets/orbs/divine-orb.webp');
  assert.equal(getOrbIconPath('Artificer’s Orb'), '/assets/orbs/artificers-orb.webp');
  assert.equal(getOrbIconPath('Mirror of Kalandra'), '/assets/items/mirror-of-kalandra.webp');
  assert.ok(getOrbIconPath('Spark')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Orb of Storms')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Lightning Arrow')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Hammer of the Gods')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Chaos Inoculation')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Mind Over Matter')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Controlled Destruction')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Stormweaver')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Whirling Slash')?.startsWith('/assets/skills/'));
  assert.ok(getOrbIconPath('Volcano')?.startsWith('/assets/skills/'));
});
