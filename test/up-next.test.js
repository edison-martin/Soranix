// Up Next: right-click > Play keeps the list it came from (app.js menuPlay), and shuffle in
// YouTube Music / Spotify Free / Local player is drawn ahead so Up Next can show it (app.js SH).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const APP = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

test('right-click > Play on one song plays its list from there, not that song alone', () => {
  const src = /^function menuPlay\([\s\S]*?\n\}/m.exec(APP);
  assert.ok(src, 'menuPlay exists');
  const calls = [];
  const menuPlay = new Function('playList', 'playFromPl', src[0] + '\nreturn menuPlay;')(
    (t, i) => calls.push(['playList', t.length, i]), i => calls.push(['playFromPl', i]));
  const one = [{ type: 'track', uri: 'a' }], two = [...one, { type: 'track', uri: 'b' }];
  menuPlay(one, { from: 'lib', onPlay: () => calls.push(['onPlay']) });
  menuPlay(two, { from: 'lib', onPlay: () => calls.push(['onPlay']) });
  menuPlay(one, { from: 'pl', indices: [4] });
  menuPlay(one, { from: 'now' });
  assert.deepEqual(calls, [['onPlay'], ['playList', 2, 0], ['playFromPl', 4], ['playList', 1, 0]],
    'one song: its own list (onPlay); several picked: just those; playlist window: from that row');
});

test('library, Up Next and Queue menus pass their own Play', () => {
  assert.match(APP, /songMenu\(e, tracks, \{ from: 'lib', playlist: pl, onPlay: L\.sel\.size === 1 \? \(\) => activateRow\(i\) : null \}\)/);
  assert.match(APP, /songMenu\(e, \[UPN\.items\[\+r\.dataset\.i\]\], \{ from: 'lib', onPlay: \(\) => jumpUpNext\(\+r\.dataset\.i\) \}\)/);
  assert.match(APP, /songMenu\(e, \[QU\.items\[\+r\.dataset\.i\]\], \{ from: 'lib', onPlay: \(\) => jumpQueue\(\+r\.dataset\.i\) \}\)/);
});

const block = APP.slice(APP.indexOf('const SH = {'), APP.indexOf('const soranixPlays'));
const make = () => { const S = { now: [], plCur: 0 }; return { S, ...new Function('S', block + '; return { shufflePeek, shuffleNextIndex };')(S) }; };
const mk = n => Array.from({ length: n }, (_, i) => ({ id: i }));

test('shuffle: each song once a round, Up Next shows what really plays', () => {
  const { S, shufflePeek, shuffleNextIndex } = make();
  S.now = mk(20); S.plCur = 0; const played = [];
  for (let k = 0; k < 19; k++) {
    const peek = shufflePeek(5).map(r => r.id), i = shuffleNextIndex();
    assert.equal(S.now[i].id, peek[0]); assert.notEqual(i, S.plCur); S.plCur = i; played.push(i);
  }
  assert.equal(new Set(played).size, 19); assert.ok(!played.includes(0));
  for (let k = 0; k < 200; k++) { const i = shuffleNextIndex(); assert.notEqual(i, S.plCur, 'never twice in a row'); S.plCur = i; }
});

test('shuffle: stable between looks; a song you pick leaves the order otherwise alone; skips unplayable', () => {
  const { S, shufflePeek, shuffleNextIndex } = make();
  S.now = mk(10); S.plCur = 0;
  const before = shufflePeek(9).map(r => r.id);
  assert.deepEqual(shufflePeek(9).map(r => r.id), before);
  S.plCur = before[3];
  assert.deepEqual(shufflePeek(8).map(r => r.id), before.filter(x => x !== before[3]).slice(0, 8));
  S.now = mk(6); S.now[2].playable = false; S.plCur = 0;
  for (let k = 0; k < 30; k++) { const i = shuffleNextIndex(r => r.playable !== false); assert.notEqual(i, 2); S.plCur = i; }
  S.now = mk(1); S.plCur = 0; assert.equal(shuffleNextIndex(), 0);
});
