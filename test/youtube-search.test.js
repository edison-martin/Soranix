// Search on YouTube itself (main.js yt-web-search): videos come back like YouTube Music songs,
// type 'YT', so they play as they are (sound only) instead of a song looked up by name.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const MAIN = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
const YTM = fs.readFileSync(path.join(__dirname, '..', 'ytm.js'), 'utf8');
const parse = new Function(/^  function ytWebSearchParse\([\s\S]*?\n  \}/m.exec(MAIN)[0] + '\nreturn ytWebSearchParse;')();

const vr = (id, title, owner, len) => ({ videoRenderer: { videoId: id, title: { runs: [{ text: title }] }, ownerText: { runs: [{ text: owner }] },
  ...(len ? { lengthText: { simpleText: len } } : {}), thumbnail: { thumbnails: [{ url: 's.jpg' }, { url: 'l.jpg' }] } } });

test('videos, their channel and length; live has no length; the token for More; each video once', () => {
  const j = { contents: { sectionListRenderer: { contents: [
    { itemSectionRenderer: { contents: [vr('aaaaaaaaaaa', 'Talk', 'Chan', '1:02:03'), { shelfRenderer: {} }, vr('bbbbbbbbbbb', 'Live now', 'Chan2'), vr('aaaaaaaaaaa', 'Talk', 'Chan', '1:02:03')] } },
    { continuationItemRenderer: { continuationEndpoint: { continuationCommand: { token: 'TOK' } } } }] } } };
  const r = parse(j);
  assert.equal(r.next, 'TOK');
  assert.deepEqual(r.items.map(s => [s.videoId, s.title, s.artists[0], s.dur, s.type, s.kind]),
    [['aaaaaaaaaaa', 'Talk', 'Chan', 3723000, 'YT', 'track'], ['bbbbbbbbbbb', 'Live now', 'Chan2', 0, 'YT', 'track']]);
  assert.equal(r.items[0].imgLarge, 'l.jpg');
  assert.deepEqual(parse({}), { items: [], next: null });
});

test('the YouTube tab is offered in YouTube Music only, and its videos play as themselves', () => {
  assert.match(YTM, /\['youtube', 'YouTube'\]\];/);
  assert.match(YTM, /YT\.svc === 'ytm' \? YT_TABS : YT_TABS\.filter\(t => t\[0\] !== 'youtube'\)/);
  assert.match(YTM, /if \(t\.mvt === 'YT'\) return YT\.video && isShown\('lyr'\) \? self : \(await ytAudioId\(t\)\) \|\| self;/);
  assert.match(YTM, /f === 'youtube' \? window\.desktop\.ytWebSearch\(ask, nx\)/);
});
