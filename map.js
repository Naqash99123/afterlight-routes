// Same geometry for the interactive map and the exported SVG.
function renderMap(city, routes, start, end, closed, hour) {
  const {xy, buildings, shadow, BLOCK, corners} = city;
  const coords = id => xy(id).map(x => x*BLOCK);
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-42 -42 1044 724" font-family="Arial,sans-serif">';
  svg += '<rect x="-42" y="-42" width="1044" height="724" fill="#fff3cf"/>';
  for (const {x,y,size,height} of buildings) {
    if (!height) {
      svg += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="7" fill="#c1d59a"/>`;
      for (let i=0; i<6; i++) {
        const cx = x+10+(i%3)*(size-20)/2, cy=y+14+(i%2)*(size-28);
        svg += `<circle cx="${cx}" cy="${cy}" r="${7+i%4}" fill="#8aaf7b"/>`;
      }
    }
  }
  svg += '<g fill="#788fa8" opacity="0.6">';
  for (const {x,y,size:s,height} of buildings) {
    if (height===0) continue;
    const [dx,dy] = shadow(hour,height);
    const roof = [[x,y],[x+s,y],[x+s,y+s],[x,y+s]];
    for (let i=0; i<4; i++) {
      const [a,b] = roof[i], [u,v] = roof[(i+1)%4];
      svg += `<polygon points="${a},${b} ${u},${v} ${u+dx},${v+dy} ${a+dx},${b+dy}"/>`;
    }
  }
  svg += '</g>';
  for (const {x,y,size:s,height} of buildings) {
    if (height===0) continue;
    svg += `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="3" fill="#fcf8eb" stroke="#9e9687" stroke-width="2"/>
    <path d="M${x+6} ${y+s-6} h${s-12} v-${s-12}" fill="none" stroke="#e4ddcb" stroke-width="4"/>
    <rect x="${x+9}" y="${y+9}" width="${s*0.35}" height="${s*0.23}" fill="#ded8ca"/>`;
  }
  function path(route,color,width,dash='') {
    const pts = route.path.map(coords).join(' ');
    return `<polyline points="${pts}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" fill="none" ${dash}/>`;
  }
  if (routes) {
    svg += path(routes.direct,'#fffbeb',13)+path(routes.direct,'#cb5128',8,'stroke-dasharray="12 12"');
    svg += path(routes.shade,'white',16)+path(routes.shade,'#006953',10);
  }
  for (const id of corners) {
    const [x,y] = coords(id);
    const label = id===start?'A':id===end?'B':closed.has(id)?'×':'';
    svg += `<g transform="translate(${x},${y})">`;
    if (label) {
      svg += `<circle r="22" fill="${label==='×'?'#b22c31':'#112e30'}" stroke="#fff" stroke-width="4"/>
      <text y="8" text-anchor="middle" font-weight="bold" font-size="23" fill="#fff">${label}</text>`;
    } else svg += '<circle r="3" fill="#243e3e" opacity=".45"/>';
    svg += `<circle data-id="${id}" r="31" fill="transparent"><title>Crossing ${id+1}</title></circle></g>`;
  }
  return svg+'</svg>';
}
if (typeof module !== 'undefined') module.exports = renderMap;
