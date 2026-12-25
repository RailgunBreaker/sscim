// Extract nearest grid points at the registered facilities, plus MMI contours.
import fs from 'node:fs';
const ids = ['usp0009eq0', 'official20110311054624120_30', 'us20005iis', 'us6000dher',
  'us7000gdwz', 'us6000h519', 'us6000m0xl', 'us7000m9g4', 'us6000tgb9'];
const sites = JSON.parse(fs.readFileSync(new URL('../../app/src/data/vault-snapshot.json', import.meta.url))).facilities;

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw Error(url + ' HTTP ' + res.status);
  return res;
}

const maps = {};
for (const id of ids) {
  const event = await (await get('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventid=' + id)).json();
  const product = event.properties.products.shakemap[0];
  const url = product.contents['download/grid.xml'].url;
  const xml = await (await get(url)).text();
  const spec = xml.match(/<grid_specification[^>]+>/)[0];
  const attr = key => Number(spec.match(new RegExp(key + '="([^"]+)"'))[1]);
  const nx = attr('nlon'), ny = attr('nlat');
  const x0 = attr('lon_min'), y0 = attr('lat_max');
  const dx = (attr('lon_max') - x0) / (nx - 1), dy = (y0 - attr('lat_min')) / (ny - 1);
  const fields = [...xml.matchAll(/<grid_field index="(\d+)" name="(\w+)"/g)].map(m => m[2]);
  if (!fields.includes('MMI')) throw Error('Missing MMI grid');
  const grid = xml.split('<grid_data>')[1].split('</grid_data>')[0].trim().split(/\r?\n/);
  if (grid.length !== nx * ny) throw Error('Invalid dimensions');
  const samples = {};
  for (const site of sites) {
    const x = Math.round((site.lng - x0) / dx), y = Math.round((y0 - site.lat) / dy);
    if (x < 0 || x >= nx || y < 0 || y >= ny) continue;
    const point = grid[y * nx + x].trim().split(/\s+/).map(Number);
    if (Math.abs(point[0] - site.lng) > dx || Math.abs(point[1] - site.lat) > dy) throw Error('Grid ordering changed');
    const mmi = point[fields.indexOf('MMI')];
    if (!Number.isFinite(mmi)) throw Error('Missing MMI');
    samples[site.id] = { lat: site.lat, lng: site.lng, mmi };
  }
  const contours = await (await get(product.contents['download/cont_mi.json'].url)).json();
  const lines = contours.features.filter(f => [4,5,6,7].includes(f.properties.value));
  maps[id] = { url, samples, lines };
  console.log(id, Object.keys(samples).length, lines.length, samples.renesas_naka?.mmi, samples.renesas_takasaki?.mmi);
}
fs.writeFileSync(new URL('../../app/public/shakemaps.json', import.meta.url), JSON.stringify(maps) + '\n');
