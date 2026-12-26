const assert = require('node:assert/strict');
const {plan, buildGraph, covered, BLOCK} = require('./planner');

const afternoon = buildGraph(14);
const sample = plan(afternoon, 53, 63);
assert.deepEqual(sample.frontier.map(r => [r.meters, r.sun]),
  [[800,655], [960,85], [1120,70]]);
assert.equal(plan(afternoon, 53, 63, new Set([53])), null);
assert.equal(plan(afternoon, 53, 63, new Set([63])), null);
assert.equal(plan(afternoon, 0, 63, new Set([1,13])), null);
assert.deepEqual(plan(afternoon, 2, 2).shade.path, [2]);
const roof = {x:0, y:0, size:10};
assert.equal(covered(5,-7,roof,[0,-8]), true);
assert.equal(covered(5,-9,roof,[0,-8]), false);
assert.equal(covered(-6,4,roof,[-8,-5]), true);
assert.equal(covered(6,14,roof,[-8,-5]), false);

for (let hour=8; hour<=17; hour+=0.5) {
  const graph = buildGraph(hour);
  const closed = new Set([54,56,57]);
  let best = Infinity;
  for (let extra=0; extra<=8; extra+=2) {
    const {direct, shade, frontier} = plan(graph, 53, 63, closed, extra);
    assert.ok(shade.sun <= best);
    best = shade.sun;
    for (const {path, sun, meters} of frontier) {
      assert.equal(path[0], 53);
      assert.equal(path.at(-1), 63);
      assert.equal((path.length-1)*BLOCK, meters);
      assert.ok(meters <= direct.meters+extra*BLOCK);
      let cost = 0;
      for (let i=1; i<path.length; i++) {
        assert.ok(!closed.has(path[i]));
        cost += graph[path[i-1]].find(e => e.to===path[i]).sun;
      }
      assert.equal(cost, sun);
    }
  }
}
console.log('Route reconstruction, shadows, closures and budgets passed.');

// An independent check on small grids. Removing a cycle can only improve
// distance and never increases exposure, so simple paths are sufficient.
function enumerate(graph, closed) {
  const walks = [];
  function visit(at, path, sun) {
    if (at === 8) walks.push([path.length-1, sun]);
    else for (const edge of graph[at]) {
      if (!closed.has(edge.to) && !path.includes(edge.to)) {
        visit(edge.to, path.concat(edge.to), sun+edge.sun);
      }
    }
  }
  visit(0,[0],0);
  return walks;
}
let seed = 7;
function random(limit) {
  seed = seed*48271 % 2147483647;
  return seed % limit;
}
for (let trial=0; trial<100; trial++) {
  const graph = Array.from({length:9}, () => []);
  const closed = new Set();
  for (let a=0; a<9; a++) {
    if (a!==0 && a!==8 && random(6)===0) closed.add(a);
    for (const b of [a+1,a+3]) {
      if (b>=9 || (b===a+1 && a%3===2)) continue;
      const sun = random(17)*5;
      graph[a].push({to:b,sun});
      graph[b].push({to:a,sun});
    }
  }
  const walks = enumerate(graph, closed);
  for (const extra of [0,2,4]) {
    const result = plan(graph,0,8,closed,extra);
    if (!walks.length) {
      assert.equal(result, null);
      continue;
    }
    const shortest = Math.min(...walks.map(w => w[0]));
    const eligible = walks.filter(w => w[0]<=shortest+extra);
    eligible.sort((a,b) => a[1]-b[1] || a[0]-b[0]);
    assert.equal(result.direct.meters, shortest*BLOCK);
    assert.deepEqual([result.shade.meters/BLOCK, result.shade.sun], eligible[0]);
  }
}
console.log('300 comparisons with exhaustive search passed.');
