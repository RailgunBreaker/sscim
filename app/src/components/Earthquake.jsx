import { useEffect, useMemo, useState } from 'react';
import { C } from '../theme.js';
import { evidence } from '../data/earthquakeEvidence.js';
import { fromRecord, quakeLabel, recoveryDays } from '../engine/earthquake.js';

const fields = [
  ['lat', 'Latitude', -85, 85], ['lng', 'Longitude', -180, 180],
  ['mw', 'Magnitude Mw', 5, 7.9], ['depth', 'Depth (km)', 0, 40],
];
const control = {
  background: C.panel, color: C.text, border: '1px solid ' + C.line,
  font: 'inherit', padding: '6px 8px', borderRadius: 6, minHeight: 34, maxWidth: '100%',
};
const button = { ...control, cursor: 'pointer', color: C.copper };
const source = { color: C.copper };
const flex = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, margin: '8px 0' };
const link = { style: source, target: '_blank', rel: 'noreferrer' };
const usgs = 'https://earthquake.usgs.gov/earthquakes/eventpage/';

const cache = new Map();
function load(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch('./' + path + '.json').then(r => {
      if (!r.ok) throw Error('History unavailable');
      return r.json();
    }).catch(e => { cache.delete(path); throw e; }));
  }
  return cache.get(path);
}

// A UTC day at a time for smaller events omitted from the local M5+ file.
async function dailyRecords(date, signal) {
  const params = new URLSearchParams({ starttime: date, endtime: date + 'T23:59:59.999',
    format: 'geojson', eventtype: 'earthquake', limit: 20000 });
  const response = await fetch('https://earthquake.usgs.gov/fdsnws/event/1/query?' + params, { signal });
  if (response.status === 204) return [];
  if (!response.ok) throw Error('USGS unavailable');
  const { features } = await response.json();
  if (features.length >= 20000) throw Error('Day exceeds USGS limit');
  return features.map(({ id, properties: p, geometry: g }) =>
    [id, new Date(p.time).toISOString(), g.coordinates[1], g.coordinates[0], g.coordinates[2],
      p.mag, p.magType || '', p.place || '']);
}

function Catalogue({ onRun, screen }) {
  const [data, setData] = useState(null);
  const [retry, setRetry] = useState(0);
  const [mode, setMode] = useState('reports');
  const [query, setQuery] = useState('');
  const [minimum, setMinimum] = useState('5');
  const [date, setDate] = useState('');
  const [remote, setRemote] = useState(null);
  const [page, setPage] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([load('earthquake-index'), load('shakemaps')]).then(([index, maps]) => {
      if (active) setData({ ...index, maps });
    }, () => { if (active) setData(false); });
    return () => { active = false; };
  }, [retry]);
  const [world, setWorld] = useState(null);
  useEffect(() => {
    if (mode !== 'all') return;
    let active = true;
    load('earthquakes').then(d => { if (active) setWorld(d.rows); }, () => { if (active) setWorld(false); });
    return () => { active = false; };
  }, [mode, retry]);
  useEffect(() => {
    if (!date || mode !== 'daily') return;
    const controller = new AbortController();
    dailyRecords(date, controller.signal).then(rows => {
      if (!controller.signal.aborted) setRemote(rows);
    }, () => { if (!controller.signal.aborted) setRemote(false); });
    return () => controller.abort();
  }, [date, mode]);
  const rows = useMemo(() => {
    if (!data) return [];
    if (mode === 'reports') return data.reports;
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const list = mode === 'daily' ? remote || [] : world || [];
    return list.filter(([id, time, , , , mag, , place]) => {
      if (mode !== 'daily' && mag < Number(minimum)) return false;
      if (!terms.length) return true;
      const text = [time, place, id, evidence[id]?.title].join(' ').toLowerCase();
      return terms.every(t => text.includes(t));
    });
  }, [mode, data, query, minimum, remote, world]);

  if (data === null) return <p role="status">Loading earthquake history…</p>;
  if (!data) return <button style={button} onClick={() => { setData(null); setRetry(n => n + 1); }}>Retry earthquake history</button>;
  const daily = mode === 'daily';
  const size = 12;
  return (
    <div>
      <div style={flex}>
        <select aria-label="History collection" style={control} value={mode}
          onChange={e => { setPage(0); setMode(e.target.value); setQuery(''); setRemote(null); }}>
          <option value="reports">Semiconductor reports ({data.reports.length})</option>
          <option value="all">Worldwide · M5+ ({data.count.toLocaleString('en-US')})</option>
          <option value="daily">All magnitudes · USGS online</option>
        </select>
        {mode === 'all' && <select aria-label="Minimum magnitude" style={control} value={minimum}
          onChange={e => { setMinimum(e.target.value); setPage(0); }}>
          {[5, 5.5, 6, 6.5, 7, 7.5, 8, 9].map(m => <option key={m} value={m}>M{m}+</option>)}
        </select>}
        {daily && <label>UTC day <input type="date" aria-label="UTC day" style={control} value={date}
          onChange={e => { setDate(e.target.value); setRemote(null); setPage(0); }} /></label>}
        {mode !== 'reports' && <input type="search" style={{ ...control, flex: '1 1 170px', minWidth: 0 }}
          aria-label="Search earthquakes" placeholder="Place, year, UTC date or event ID" value={query}
          onChange={e => { setQuery(e.target.value); setPage(0); }} />}
      </div>
      <div style={{ marginBottom: 6, fontSize: 12 }} role="status">
        {mode === 'all' && !world ? world === false
          ? <button style={button} onClick={() => { setWorld(null); setRetry(n => n + 1); }}>Retry worldwide catalogue</button>
          : 'Loading worldwide catalogue…'
          : daily && !remote ? !date ? 'Choose a day to request all earthquake magnitudes.' : remote === false
          ? 'USGS daily search failed. Try another day or use the offline catalogue.' : 'Loading from USGS…'
          : `${rows.length.toLocaleString('en-US')} results · UTC · ${daily ? 'USGS online' : 'USGS snapshot through ' + data.end.slice(0, 16).replace('T', ' ')}`}
      </div>
      <div key={[page, mode, query, minimum].join('/')} style={{ display: 'grid', gap: 5, maxHeight: 210, overflowY: 'auto' }}>
        {rows.slice(page * size, (page + 1) * size).map(row => {
          const [id, time, , , depth, mag, type, place] = row;
          const selected = screen?.earthquake?.record?.id === id;
          return (
            <button key={id} type="button" aria-pressed={selected} onClick={() => onRun(fromRecord(row, data.maps[id]))}
              style={{ ...button, textAlign: 'left', borderColor: selected ? C.amber : C.line, whiteSpace: 'normal' }}>
              <b style={{ color: selected ? C.amber : C.text }}>{evidence[id]?.title || place || id}</b>
              <span style={{ display: 'block', color: C.dim, fontSize: 12 }}>
                {time.slice(0, 16).replace('T', ' ')} · {mag == null ? 'M unknown' : 'M ' + mag + ' ' + type} · {depth == null ? 'Depth unknown' : depth + ' km deep'}
                {data.maps[id] && ' · ShakeMap'}
              </span>
            </button>
          );
        })}
      </div>
      {rows.length > size && <div style={flex}>
        <button type="button" style={button} disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
        {page + 1} / {Math.ceil(rows.length / size)}
        <button type="button" style={button} disabled={(page + 1) * size >= rows.length} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
      <p style={{ fontSize: 12 }}>Select an event to screen today’s sites. Early records are incomplete. Only linked reports establish historical operating conditions.</p>
    </div>
  );
}

export function EarthquakeForm({ screen, onRun, onPick, onClose }) {
  const [manual, setManual] = useState(!!screen?.earthquake && !screen.earthquake.record);
  const { lat, lng, earthquake } = screen || {};
  const values = { lat, lng, mw: earthquake?.record ? 6.5 : earthquake?.mw ?? 6.5,
    depth: earthquake?.record ? 10 : earthquake?.depth ?? 10 };
  function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const pick = e.nativeEvent.submitter?.name === 'pick';
    const args = Object.fromEntries(fields.map(([k]) => [k, Number(data.get(k))]));
    if (pick) {
      for (const key of ['mw', 'depth']) if (!e.currentTarget.elements[key].reportValidity()) return;
      onPick(args);
    } else onRun(args);
  }
  return (
    <div className="quake-form" style={{ marginBottom: 12, color: C.dim, fontSize: 13 }}>
      <div style={flex}>
        <button style={{ ...button, borderColor: !manual ? C.amber : C.line }} aria-pressed={!manual} onClick={() => { onPick(false); setManual(false); }}>Earthquake history</button>
        <button style={{ ...button, borderColor: manual ? C.amber : C.line }} aria-pressed={manual} onClick={() => setManual(true)}>Custom scenario</button>
        <button style={{ ...button, marginLeft: 'auto' }} onClick={onClose}>Close</button>
      </div>
      {!manual ? <Catalogue screen={screen} onRun={onRun} /> :
        <form key={[lat, lng, earthquake?.record?.id].join('/')} onSubmit={submit}>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))' }}>
            {fields.map(([k, label, min, max]) => (
              <label key={k}>{label}
                <input name={k} type="number" required step="any" min={min} max={max} defaultValue={values[k]}
                  style={{ ...control, fontSize: 16, width: '100%', marginTop: 4 }} />
              </label>
            ))}
          </div>
          <div style={flex}>
            <button type="submit" style={{ ...button, background: C.amber, color: C.bg }}>Screen sites</button>
            <button type="submit" name="pick" formNoValidate style={button}>Pick epicentre on map</button>
          </div>
          Shallow crustal scenarios · Mw 5–7.9 · 0–40 km deep
        </form>}
    </div>
  );
}

export function CapacityControl({ hit, earthquake, onChange }) {
  const { facility, capacity } = hit;
  if (capacity.basis === 'No active output') return null;
  const { overrides = {} } = earthquake;
  const value = overrides[facility.id] ?? '';
  const set = e => {
    const next = { ...overrides };
    const v = e.target.value;
    if (!v) delete next[facility.id];
    else next[facility.id] = /^\d+$/.test(v) ? Number(v) : v;
    onChange({ overrides: next });
  };
  return (
    <div style={{ ...flex, fontSize: 12, color: C.dim }}>
      <select value={value} aria-label={'Capacity scenario for ' + facility.name} style={control} onChange={set}>
        <option value="">Use screen setting</option>
        {[100, 75, 50, 25, 20, 10, 0].map(n => <option value={n} key={n}>Assume {n}% available</option>)}
        {recoveryDays[facility.kind] && <>
          <option value="lower">Stopped · JMA 6 lower</option>
          <option value="upper">Stopped · JMA 6 upper</option>
        </>}
        <option value="unknown">Leave unassessed</option>
      </select>
      <strong style={{ color: C.text }}>
        {capacity.pct == null ? 'Unassessed' :
          `${+capacity.pct.toFixed(1)}% available · ${+(100 - capacity.pct).toFixed(1)}% lost`}
      </strong>
      {capacity.pct != null && <span>{capacity.basis}</span>}
      {capacity.restart && <span>Restart day {capacity.restart} · full day {capacity.full}</span>}
    </div>
  );
}

export function ShakingSummary({ footprint, onChange }) {
  const { bands, earthquake, hits } = footprint;
  const { record, method, day = 7, stress = !record } = earthquake;
  const report = evidence[record?.id];
  const assessed = hits.filter(h => h.capacity.pct != null);
  const assumed = assessed.filter(h => !h.capacity.basis.startsWith('Operator')).length;
  const setDay = day => onChange({ day });
  const days = [...new Set(report?.observations?.map(o => o.day))];
  return (
    <div style={{ color: C.dim, fontSize: 13, lineHeight: 1.55, marginTop: 8 }}>
      {record && <a {...link} href={usgs + record.id}>{record.time.slice(0, 10)} UTC · {record.place || record.id}</a>}
      <div><strong style={{ color: C.text }}>{quakeLabel(earthquake)} · {earthquake.depth == null ? 'Depth unknown' : earthquake.depth + ' km deep'}</strong>
        {' · '}{method === 'grid' ? 'USGS ShakeMap · MMI ≥ 4 at sampled sites'
          : method === 'distance' ? 'Distance only · 300 km review radius. Outside the intensity model inputs.'
          : 'Estimated Modified Mercalli intensity (MMI) · shallow crust assumption'}
      </div>
      {report && <div style={{ padding: 10, background: C.panel, marginTop: 8, borderRadius: 6 }}>
        <strong style={{ color: C.text }}>{report.title} · operator evidence</strong>
        <div>{report.note}</div>
        {report.observations && <div style={{ marginTop: 6 }}>
          <b>Wafer-input capacity relative to normal · local dates</b>
          {report.observations.map(o => <div key={o.day + o.site} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>{o.date} · {o.name}</span>
            <progress aria-label={o.name + ' day ' + o.day} value={o.pct} max="100" style={{ width: '30%', accentColor: C.copper }} />
            <a {...link} style={{ ...source, minWidth: 46, textAlign: 'right' }} href={report.sources[o.source]}>{o.approximate && '≈'}{o.pct}%</a>
          </div>)}
        </div>}
        {report.sources.map((href, i) => <a {...link} key={href} href={href}>Report {i + 1} </a>)}
      </div>}
      <h4 style={{ color: C.text, margin: '14px 0 4px' }}>Available production capacity</h4>
      <div style={flex}>
        <label>Day after earthquake <input type="number" min="0" max="365" step="1" value={day}
          style={{ ...control, width: 76 }} onChange={e => {
            const n = e.target.valueAsNumber;
            if (Number.isInteger(n) && n >= 0 && n <= 365) setDay(n);
          }} /></label>
        {days.map(d => <button key={d} style={{ ...button, borderColor: d === day ? C.amber : C.line }} aria-pressed={d === day} onClick={() => setDay(d)}>Day {d}</button>)}
        <input type="range" value={day} aria-label="Recovery day" min="0" max="365" style={{ flex: '1 0 110px', accentColor: C.copper }}
          onChange={e => setDay(Number(e.target.value))} />
      </div>
      {bands && <label style={{ display: 'block', padding: '6px 0' }}>
        <input type="checkbox" checked={stress} onChange={e => onChange({ stress: e.target.checked })} />
        Use illustrative MMI assumptions for sites without a report
      </label>}
      <div>Day {day} · {assessed.length} of {hits.length} sites assessed · {assessed.length - assumed} reported · {assumed} assumed</div>
      <div style={{ fontSize: 12 }}>Only exact report days are matched. Site choices override reports. Fixed assumptions stay constant across days. Unknowns do not contribute to modeled losses.</div>
      {bands?.map((b, i) => (
        <div key={b.min} style={{ borderLeft: '3px solid ' + b.color, paddingLeft: 9, margin: '8px 0' }}>
          <b style={{ color: b.color }}>MMI {b.label}</b>
          {method !== 'grid' && <> · {i ? bands[i-1].radiusKm.toFixed(1) : 0}–{b.radiusKm.toFixed(1)} km{b.capped && ' (study limit)'}</>}
          {' · '}{hits.filter(h => h.band === b).length} sites
          {stress && <> · assume <b>{b.scenario}% available</b> · {100 - b.scenario}% lost</>}
          <div>{b.action}</div>
        </div>
      ))}
      <details>
        <summary style={{ cursor: 'pointer', color: C.copper }}>Research, recovery assumptions and limits</summary>
        <p>The band percentages are editable at each site and serve as a stress test. No universal conversion from shaking to production has been established.</p>
        <p><a {...link} href="https://www.oyo.co.jp/co-creation-lab/column/015.html">Shimizu et al. (2026)</a> modeled the median days to restart and full recovery of stopped plants in Japan.</p>
        <div>JMA 6 lower · wafer fab 33 / 73 days · assembly only 18 / 40</div>
        <div>JMA 6 upper · wafer fab 56 / 123 days · assembly only 31 / 68</div>
        <p>Choose a stopped-plant scenario at a fab or assembly site to test a linear ramp between the two milestones. Intermediate percentages are assumptions. Local JMA intensity must be chosen independently of MMI.</p>
        {earthquake.map ? <p><a {...link} href={earthquake.map.url}>USGS ShakeMap grid</a> · nearest grid point to the registered site, with no extrapolation beyond coverage. Contour lines are generalized.</p>
          : bands && <p><a {...link} href="https://doi.org/10.1007/s10950-012-9278-7">Allen, Wald &amp; Worden (2012)</a> · active crust only, up to 300 km hypocentral distance. Standard deviation (σ) is about one intensity unit. Circles omit fault geometry, soil, tsunami and utility dependencies.</p>}
        <a {...link} href="docs/EARTHQUAKE_SCREENING.md.html">Read the evidence and calculations</a>
      </details>
    </div>
  );
}
