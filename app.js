const get = id => document.getElementById(id);
const time = get('time'), budget = get('budget');
const controls = Array.from(get('modes').querySelectorAll('button')).slice(0,3);
let start, goal, graph, hour, mode, mapText;
const closures = new Set();

function draw() {
  if (hour !== Number(time.value)) {
    hour = Number(time.value);
    graph = buildGraph(hour);
  }
  const extra = Number(budget.value);
  get('clock').textContent = String(Math.floor(hour)).padStart(2,'0') + (hour%1 ? ':30' : ':00');
  get('limit').textContent = '+' + extra*BLOCK + ' m';
  const routes = plan(graph,start,goal,closures,extra);
  mapText = renderMap({xy,buildings,shadow,BLOCK,corners},routes,start,goal,closures,hour);
  get('map').innerHTML = mapText;
  get('trade').textContent = '';
  if (!routes) {
    get('status').textContent = 'No connection. Reopen a crossing or reset the map.';
    return;
  }
  const {direct,shade,frontier} = routes;
  const saved = direct.sun-shade.sun;
  get('status').innerHTML = `
    <h2>${saved ? saved+' m less sun' : 'Same route'}</h2>
    <p>${saved ? (shade.meters-direct.meters)+' extra metres on foot.' : 'No better option within this budget.'}</p>
    <table><tr><th>Walk</th><th>Total</th><th>In sun</th></tr>
    <tr><td>Shortest</td><td>${direct.meters} m</td><td>${direct.sun} m</td></tr>
    <tr><td>Least sun</td><td>${shade.meters} m</td><td>${shade.sun} m</td></tr></table>`;
  for (const route of frontier) {
    const chip = document.createElement('button');
    chip.textContent = route.meters+' / '+route.sun+' m';
    if (route === shade) chip.className = 'active';
    chip.onclick = () => {
      budget.value = (route.meters-direct.meters)/BLOCK;
      draw();
    };
    get('trade').appendChild(chip);
  }
}

function edit(id) {
  if (mode===0 && id!==goal) { start=id; closures.delete(id); }
  else if (mode===1 && id!==start) { goal=id; closures.delete(id); }
  else if (mode===2 && id!==goal && id!==start) {
    if (closures.has(id)) closures.delete(id);
    else closures.add(id);
  } else {
    get('tip').textContent = 'Keep A and B separate and open. Try a different crossing.';
    return;
  }
  get('tip').textContent = 'A at '+(start+1)+'   /   B at '+(goal+1)+'   /   Closed crossings: '+closures.size;
  draw();
}
function select(i) {
  mode=i;
  controls.forEach((b,j) => b.className = i===j?'active':'');
  get('apply').textContent = controls[i].textContent;
}
const promptText = get('tip').textContent;
function reset() {
  start=53; goal=63; time.value=14; budget.value=4; closures.clear();
  get('tip').textContent = promptText;
  select(0);
  draw();
}
for (const id of corners) get('cross').add(new Option('Crossing '+(id+1),id));
get('apply').onclick = () => edit(Number(get('cross').value));
controls.forEach((b,i) => b.onclick = () => select(i));
get('reset').onclick = reset;
get('map').onclick = event => {
  const id = event.target.getAttribute('data-id');
  if (id !== null) edit(Number(id));
};
time.oninput = budget.oninput = draw;
get('save').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([mapText],{type:'image/svg+xml'}));
  a.download = 'afterlight.svg';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
};
reset();
