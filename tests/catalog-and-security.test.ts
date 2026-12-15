import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALL_GENRES, CATALOG, getTitleById } from '../src/data/catalog.ts';
import { DIRTY_DOZEN_TESTS } from '../firestore.rules.test.ts';

const SAFE_TITLE_ID = /^[a-zA-Z0-9_-]{1,64}$/;

test('catalog contains licensed movies and multi-episode TV series with valid IDs', () => {
  assert.ok(CATALOG.length >= 10, 'Expected at least 10 titles in catalog');
  const movies = CATALOG.filter((item) => item.mediaType === 'movie');
  const series = CATALOG.filter((item) => item.mediaType === 'series');
  assert.ok(movies.length >= 6, 'Expected at least 6 movies');
  assert.ok(series.length >= 2, 'Expected at least 2 TV series');

  const seenIds = new Set<string>();
  for (const item of CATALOG) {
    assert.match(item.id, SAFE_TITLE_ID, `Invalid title ID: ${item.id}`);
    assert.ok(!seenIds.has(item.id), `Duplicate title ID: ${item.id}`);
    seenIds.add(item.id);

    assert.ok(item.title.length >= 1 && item.title.length <= 160);
    assert.ok(item.videoUrl.startsWith('https://'), `Non-HTTPS URL on ${item.id}`);
    assert.ok(item.durationSeconds > 0, `Non-positive duration on ${item.id}`);
    assert.ok(
      item.license.includes('CC BY') || item.license.includes('Public Domain'),
      `Missing open license on ${item.id}: ${item.license}`
    );

    for (const genre of item.genres) {
      assert.ok(ALL_GENRES.includes(genre), `Unknown genre ${genre} on ${item.id}`);
    }

    if (item.mediaType === 'series') {
      assert.ok(item.episodes && item.episodes.length >= 2, `Series ${item.id} needs episodes`);
      for (const ep of item.episodes) {
        assert.match(ep.id, SAFE_TITLE_ID, `Invalid episode ID: ${ep.id}`);
        assert.ok(ep.videoUrl.startsWith('https://'), `Non-HTTPS episode URL on ${ep.id}`);
        assert.ok(ep.durationSeconds > 0, `Non-positive episode duration on ${ep.id}`);
      }
    }
  }
});

test('every genre in ALL_GENRES has at least one catalog title', () => {
  for (const genre of ALL_GENRES) {
    const matches = CATALOG.filter((item) => item.genres.includes(genre));
    assert.ok(matches.length >= 1, `No catalog items found for genre: ${genre}`);
  }
});

test('getTitleById resolves valid items and returns undefined for unknown IDs', () => {
  assert.equal(getTitleById('tears_of_steel')?.title, 'Tears of Steel');
  assert.equal(getTitleById('non_existent_title'), undefined);
});

test('security rules enforce default-deny, email verification, and Dirty Dozen invariants', () => {
  assert.equal(DIRTY_DOZEN_TESTS.length, 12, 'Expected 12 adversarial test cases');
  const rulesText = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /hasUserProfile\(userId\)/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
});
