import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBackgroundModeMeta,
  getNextBackgroundMode,
  type BackgroundMode,
} from './backgroundMode';

test('background mode cycles on -> paused -> off -> on across 3 presses', () => {
  let mode: BackgroundMode = 'on';

  // 1st press: pause
  mode = getNextBackgroundMode(mode);
  assert.equal(mode, 'paused');

  // 2nd press: turn off
  mode = getNextBackgroundMode(mode);
  assert.equal(mode, 'off');

  // 3rd press: turn on again
  mode = getNextBackgroundMode(mode);
  assert.equal(mode, 'on');
});

test('background mode metadata provides clear Slovak tooltip text for each state', () => {
  const onMeta = getBackgroundModeMeta('on');
  const pausedMeta = getBackgroundModeMeta('paused');
  const offMeta = getBackgroundModeMeta('off');

  assert.ok(onMeta.tooltipTitle.includes('Zapnuté'));
  assert.ok(onMeta.tooltipHint.includes('pozastaví'));
  assert.ok(pausedMeta.tooltipTitle.includes('Pozastavené'));
  assert.ok(pausedMeta.tooltipHint.includes('vypneš'));
  assert.ok(offMeta.tooltipTitle.includes('Vypnuté'));
  assert.ok(offMeta.tooltipHint.includes('zapneš'));
});
