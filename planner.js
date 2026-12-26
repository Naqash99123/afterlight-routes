// Each crossing is a number. The grid is fictional, with 80 m between crossings.
const W = 13, H = 9, BLOCK = 80, SAMPLES = 16;
const xy = id => [id % W, Math.floor(id / W)];
const corners = Array.from({length:W*H}, (_,i) => i);

function distance(a,b) {
  const [x,y] = xy(a), [u,v] = xy(b);
  return Math.abs(x-u) + Math.abs(y-v);
}

function neighbors(id) {
  return [id-1,id+1,id-W,id+W].filter(n =>
    n >= 0 && n < W*H && distance(id,n) === 1);
}

// Footprints and heights in metres, generated once with a fixed seed.
function district() {
  let seed = 45;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const blocks = [];
  for (let x=0; x<W-1; x++) {
    for (let y=0; y<H-1; y++) {
      const park = (y===3 || y===4) && x>=2 && x<=9;
      const inset = 9 + Math.floor(random()*6);
      const height = park ? 0 : 10 + Math.floor(random()*46);
      blocks.push({x:x*BLOCK+inset, y:y*BLOCK+inset, size:BLOCK-2*inset, height});
    }
  }
  return blocks;
}
const buildings = district();

// Simplified sun arc, independent of date and latitude. y increases southward.
function shadow(hour, height) {
  const t = (hour-12)*Math.PI/12;
  return [1.7*height*Math.sin(t), -height*(0.6+0.8*Math.abs(Math.sin(t)))];
}

// A point is shaded if a ray back along the shadow enters the footprint
// before reaching roof height. Intersect the allowed x and y intervals.
function covered(px, py, building, shift) {
  let near = 0, far = 1;
  for (const [p, low, delta] of [[px, building.x, shift[0]], [py, building.y, shift[1]]]) {
    if (Math.abs(delta) < 1e-9) {
      if (p < low || p > low+building.size) return false;
    } else {
      const t1 = (p-low)/delta, t2 = (p-low-building.size)/delta;
      near = Math.max(near, Math.min(t1,t2));
      far = Math.min(far, Math.max(t1,t2));
    }
  }
  return near <= far;
}

function buildGraph(hour) {
  const graph = corners.map(() => []);
  const roofs = buildings.filter(b => b.height).map(b => [b, shadow(hour,b.height)]);
  for (const a of corners) {
    for (const b of neighbors(a)) {
      if (b < a) continue;
      const [x,y] = xy(a), [u,v] = xy(b);
      let lit = 0;
      for (let i=0; i<SAMPLES; i++) {
        const t = (i+0.5)/SAMPLES;
        const px = BLOCK*(x+t*(u-x)), py = BLOCK*(y+t*(v-y));
        if (!roofs.some(([roof,shift]) => covered(px,py,roof,shift))) lit++;
      }
      const sun = lit*BLOCK/SAMPLES;
      graph[a].push({to:b,sun});
      graph[b].push({to:a,sun});
    }
  }
  return graph;
}

// Reverse BFS gives exact remaining distances even with closed crossings.
function remaining(graph, goal, closed) {
  const steps = graph.map(() => Infinity);
  const queue = [goal];
  steps[goal] = 0;
  for (const at of queue) {
    for (const {to} of graph[at]) {
      if (!closed.has(to) && steps[to] === Infinity) {
        steps[to] = steps[at]+1;
        queue.push(to);
      }
    }
  }
  return steps;
}

// Keep the least exposed route for each (crossing, steps used).
// A shorter but sunnier arrival may still be needed to meet the limit.
function plan(graph, start, goal, closed=new Set(), extra=4) {
  if (closed.has(start) || closed.has(goal)) return null;
  const left = remaining(graph, goal, closed);
  if (!Number.isFinite(left[start])) return null;
  const limit = left[start] + extra;
  let layer = new Map([[start, {sun:0, path:[start]}]]);
  const frontier = [];
  for (let step=0; step<=limit; step++) {
    const end = layer.get(goal);
    if (end && (!frontier.length || end.sun < frontier[frontier.length-1].sun)) {
      frontier.push({...end, meters:step*BLOCK});
    }
    const next = new Map();
    for (const [at, route] of layer) {
      if (at === goal) continue;
      for (const {to,sun} of graph[at]) {
        if (closed.has(to) || step+1+left[to] > limit) continue;
        const total = route.sun+sun;
        if (!next.has(to) || total < next.get(to).sun) {
          next.set(to, {sun:total, path:route.path.concat(to)});
        }
      }
    }
    layer = next;
  }
  return {direct:frontier[0], shade:frontier[frontier.length-1], frontier};
}
if (typeof module !== 'undefined') {
  module.exports = {plan,buildGraph,xy,buildings,shadow,covered,corners,neighbors,W,H,BLOCK};
}
