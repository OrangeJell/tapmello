import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rankGames} from '../src/ranking.mjs';
const now=Date.parse('2026-12-13T13:00:00Z');
const row={id:'demo',day:'2026-12-06',loads:'20',ready:'20',loadMs:'20000'};
test('seven complete days, minimum sample, BigQuery number strings',()=>{
  assert.deepEqual(rankGames([row],now).demo,{quality:100,trend:2000,fast:true});
  assert.deepEqual(rankGames([{...row,loads:19},{...row,day:'2026-12-05'},{...row,day:'2026-12-13'}],now),{});
});
test('missing gameplay metrics are excluded and failures reduce ranking',()=>{
  const score=rankGames([row,{...row,ready:0,day:'2026-12-12'}],now);
  assert.deepEqual(score.demo,{quality:50,trend:1000,fast:false});
});
test('all five signals, capped engagement and unique page measurement',()=>{
  const score=rankGames([{...row,effective:0,measured:10,requests:20,repeats:20,saves:20,exits:10,visibleMs:5000000}],now);
  assert.equal(score.demo.quality,75);
});
test('the homepage does not present editorial picks as measured trends',async()=>{
  const {renderHome}=await import('../src/render.mjs');
  const {catalogueFor}=await import('../src/discovery.mjs');
  const games=catalogueFor('en').games;
  assert.match(renderHome('en',false,games),/data-top=""/);
  const ranked=games.map(g=>g.id==='tap-road'?{...g,quality:85,trend:3400,fast:true}:g);
  const home=renderHome('en',false,ranked);
  assert.match(home,/data-top="tap-road"/);
  assert.match(home,/data-fast="clock-out glass-twist mahjong tap-road"/);
});
