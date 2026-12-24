import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const videos = JSON.parse(read('data/videos.json'));
function fixture() {
  class Observer {
    observe() {}
  }
  const env = {
    videos,
    IntersectionObserver: Observer,
    MutationObserver: Observer,
    document: {
      addEventListener() {},
      querySelectorAll() {
        return [];
      },
    },
    idOf: (k) => 'H:' + k,
    attr: (s) => s,
    byId: new Map([['H:Solar_Orb', { id: 'H:Solar_Orb', kind: 'H', u: 'Solar_Orb' }]]),
  };
  runInNewContext(read('src/videos.js') + '\nmergeVideos(videos);', env);
  return (expr) => runInNewContext(expr, env);
}
test('The video index uses CDN file stems and preserves special spellings', () => {
  const run = fixture();
  assert.ok(Object.keys(videos).length >= 195);
  assert.ok(run('Object.values(videos).every(validTutorial)'));
  assert.equal(videos.Twister, 'Twisters');
  assert.equal(videos.Wave_of_Frost, 'Wave of Frost');
  assert.equal(videos.Ember_Fusillade, 'EmberFusilade');
  assert.ok(run("hasTutorial({kind:'G',u:'Twister'})"));
  assert.ok(!run("hasTutorial({kind:'S',u:'Twister'})"));
});
test('Equipment surfaces its granted skill previews only', () => {
  const run = fixture();
  assert.ok(run("hasTutorial({kind:'I',keys:['Unknown','Solar_Orb']})"));
  assert.ok(!run("hasTutorial({kind:'I',keys:[]})"));
  assert.match(run("videoSlot({kind:'I',keys:['Solar_Orb']})"), /data-preview="H:Solar_Orb"/);
});
test('New videos become visible without allowing off-site URLs or markup', () => {
  const run = fixture();
  run("mergeVideos({New_Skill:'NewSkill',Bad:'https://example.org/video',Markup:'<script>',Other:'../x'})");
  assert.ok(run("hasTutorial({kind:'G',u:'New_Skill'})"));
  assert.ok(
    run("!videoIndex.Bad && !videoIndex.Markup && !videoIndex.Other && videoIndex.Twister==='Twisters'"),
  );
});
