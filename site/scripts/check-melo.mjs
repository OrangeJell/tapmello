import assert from 'node:assert/strict';
import { words } from '../public/assets/melo/words.js';
import worker, { MeloCounts } from '../worker.mjs';

// No live counts or player data are used by the build.
const counts = new Map();
const storage = {
  get: (key) => counts.get(key),
  put: (key, value) => counts.set(key, value),
  transaction: (work) => work(storage),
  getAlarm: () => 1,
};
const instance = new MeloCounts({ storage });
const env = { MELO: { idFromName: (name) => name, get: () => instance } };
const origin = 'https://tapmelo.com';
async function post(path, fields, from = origin) {
  const body = JSON.stringify(fields);
  const headers = {
    Origin: from,
    'Content-Type': 'application/json',
    'Content-Length': String(Buffer.byteLength(body)),
  };
  return worker.fetch(new Request(origin + '/api/' + path, { method: 'POST', body, headers }), env);
}
const token = crypto.randomUUID();
assert.deepEqual(await (await post('vote', { choice: 0, token })).json(), [1, 0]);
assert.deepEqual(await (await post('vote', { choice: 1, token })).json(), [1, 0]);
assert.deepEqual(await (await post('vote', { choice: 1, token: crypto.randomUUID() })).json(), [1, 1]);
assert.equal((await post('vote', { choice: 2, token })).status, 400);
assert.equal((await post('vote', { choice: 0, token }, 'https://example.org')).status, 400);
assert.equal((await post('feedback', { choice: 2, id: 'mahjong' })).status, 200);
assert.deepEqual(counts.get('feedback:mahjong'), [0, 0, 1]);
assert.equal((await post('feedback', { choice: 1, id: '' })).status, 400);
for (const lang of ['en', 'zh', 'fr', 'hi', 'ja', 'ko']) {
  const translations = words(lang);
  for (const [key, source] of Object.entries(words('en'))) {
    assert.ok(translations[key]?.trim(), lang + ' ' + key);
    if (['hats', 'caps', 'colors', 'prints', 'themes', 'moods', 'badges', 'tasks', 'boxes', 'issues', 'fur', 'personas', 'roles', 'mottos'].includes(key))
      assert.equal(translations[key].split(',').length, source.split(',').length, lang + ' ' + key);
  }
}

// All play-time thresholds are cumulative. Replaying a click cannot mint or spend twice.
const { inventory, progress, transact } = await import('../public/assets/melo/rewards.js');
const labels = words('en');
for (const [group, names] of Object.entries({
  hat: [labels.hats, labels.helmet, labels.caps],
  fur: [labels.fur, labels.colors],
  world: [labels.themes, labels.prints],
})) assert.equal(names.join(',').split(',').length, inventory[group].length);
const keys = Object.values(inventory).flat().map(([key]) => key);
assert.equal(new Set(keys).size, keys.length);
let day = 5;
const local = {
  week: [
    { day: 4, ms: 1800000 },
    { day: 5, ms: 299999 },
  ],
};
const ctx = {
  day: () => day,
  get: (key, fallback) => structuredClone(local[key] ?? fallback),
  put: (key, v) => {
    local[key] = structuredClone(v);
    return true;
  },
};
assert.deepEqual(progress(ctx).available, [true, false, false, false]);
assert.equal(transact(ctx, { day, task: 0 }), true);
assert.equal(transact(ctx, { day, task: 0 }), false);
assert.equal(transact(ctx, { day, group: 'hat', index: 4 }), false);
assert.equal(transact(ctx, { day, group: 'hat', index: 3 }), true);
assert.equal(transact(ctx, { day, group: 'hat', index: 3 }), true);
assert.equal(local.wardrobe.balance, 0);
local.week.push({ day, ms: 1 });
assert.deepEqual(progress(ctx).available, [false, true, false, false]);
local.week.push({ day, ms: 1500000 });
for (const task of [1, 2, 3]) assert.equal(transact(ctx, { day, task }), true);
assert.equal(local.wardrobe.balance, 60);
day++;
assert.equal(transact(ctx, { day: 5, task: 0 }), false);
assert.deepEqual(progress(ctx).available, [true, false, false, false]);
assert.equal(transact(ctx, { day, task: 0 }), true);
assert.equal(transact(ctx, { day, group: 'world', index: 5 }), true);
assert.equal(local.wardrobe.balance, 10);
assert.deepEqual(local.wardrobe.owned, ['specs', 'neon']);

// The personality card only counts known games and positive launch counts.
const { classify } = await import('../public/assets/melo/persona.js');
const catalog = new Map(['puzzle', 'driving', 'simulation', 'adventure'].map(key =>
  [key, { categories: [key], genreName: key }]));
assert.equal(classify(catalog, { missing: 10, puzzle: -1, driving: '5' }), null);
assert.equal(classify(catalog, { puzzle: 1 }).role, 0);
assert.equal(classify(catalog, { driving: 3, adventure: 1 }).role, 1);
assert.equal(classify(catalog, { simulation: 2 }).role, 2);
assert.equal(classify(catalog, { puzzle: 1, driving: 1, simulation: 1, adventure: 1 }).role, 3);
assert.equal(classify(catalog, { puzzle: 5, adventure: 1 }).role, 4);
assert.equal(classify(catalog, { adventure: 4 }).role, 5);
assert.equal(words('en').roles.split(',').length, 6);
assert.equal(words('en').mottos.split(',').length, 6);
