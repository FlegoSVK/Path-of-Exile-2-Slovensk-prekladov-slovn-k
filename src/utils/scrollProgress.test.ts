import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateScrollProgress, formatScrollPercent } from './scrollProgress';

test('calculateScrollProgress returns 0 at top, 0.5 at midpoint, and 1 at bottom', () => {
  assert.equal(calculateScrollProgress(0, 3000, 1000), 0);
  assert.equal(calculateScrollProgress(1000, 3000, 1000), 0.5);
  assert.equal(calculateScrollProgress(2000, 3000, 1000), 1);
});

test('calculateScrollProgress returns 0 when page cannot scroll', () => {
  assert.equal(calculateScrollProgress(0, 900, 900), 0);
  assert.equal(calculateScrollProgress(0, 600, 900), 0);
});

test('calculateScrollProgress clamps negative overscroll, past-bottom bounce, and invalid values', () => {
  assert.equal(calculateScrollProgress(-40, 2500, 900), 0);
  assert.equal(calculateScrollProgress(2200, 2500, 900), 1);
  assert.equal(calculateScrollProgress(Number.NaN, 2500, 900), 0);
  assert.equal(calculateScrollProgress(100, Number.POSITIVE_INFINITY, 900), 0);
});

test('formatScrollPercent rounds clamped progress to integer 0..100', () => {
  assert.equal(formatScrollPercent(0), 0);
  assert.equal(formatScrollPercent(0.376), 38);
  assert.equal(formatScrollPercent(1), 100);
  assert.equal(formatScrollPercent(1.4), 100);
  assert.equal(formatScrollPercent(-0.2), 0);
});
