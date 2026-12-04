import { useMemo, useState } from 'react';
import { C } from '../theme.js';
import { useVault } from '../data/VaultContext.jsx';
import { useInteraction } from '../interaction/InteractionContext.jsx';
import { graphEncoding, signedColor, fmtSigned } from '../interaction/lensEncoding.js';
import { riskColor } from '../utils/colors.js';
import { onEnterSpace } from '../utils/a11y.js';
import { STAGE_INTRO, introForCompany } from '../data/glossary.js';
import useElementWidth, { textWidth, wrapLabel } from '../ui/useElementWidth.js';
import Logo from './Logo.jsx';
import PathExplorer from './PathExplorer.jsx';

/* ================= Flow Graph + stage subsection =================
   Node COLOR + primary badge follow the ACTIVE LENS (structural /
   operational / scenario Δ / selected-share — see §4/§6 and
   interaction/lensEncoding.js). Network influence is stated on every
   card and in its tooltip (an orthogonal reading, so colour is never
   the only channel). Edge width = the downstream input-dependence proxy
   D[b][a] — an unvalidated propagation prior, NOT a measured trade flow.
   Hovering a country (on the map) or a company temporarily rings the
   stages it participates in, without disturbing the pinned selection.

   December 2026: the drawing is laid out to the width the panel really
   has instead of being scaled into it. It used to be a 1220-unit picture
   shrunk to fit, which shrank 11px labels to under 9px; now the columns
   spread to the available width, the text stays at the size it was
   written, and stage names wrap onto two lines instead of being cut off.
   The stage's colour is a stripe on its card and its value is written in
   the text colour beside it, so a value is never read off a colour. */
function legendFor(lens, legend) {
  if (lens === 'operational' || lens === 'delta') {
    return { items: [['adverse', C.red], ['moderate', C.amber], ['mitigating', C.green], ['~neutral', C.faint]], note: legend.encoding + ' · ' + legend.note };
  }
  if (lens === 'share') {
    return { items: [['higher share', C.copper], ['lower share', C.copperDim], ['none', C.faint]], note: legend.encoding + ' · ' + legend.note };
  }
  return { items: [['Moderate < 5.5', C.green], ['Elevated 5.5–7.5', C.amber], ['High ≥ 7.5', C.red]], note: legend.encoding + ' · NI = network influence (0–10) · line width = input-dependence prior' };
}

/* Geometry, in CSS pixels. */
const MIN_W = 880;     // below this the graph scrolls sideways rather than squeezing
const PAD = 12;        // left/right inset
const HEAD = 38;       // tier labels
const NODE_H = 64;     // two lines of name and a value row
const GUTTER = 26;     // the space edges run through between columns
const TIP_W = 260;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function edgePath(a, b, half) {
  // Stages in one column (research → EDA → design) are joined by an arc
  // that bows out into the gutter on their right, clear of the cards.
  if (Math.abs(a.x - b.x) < 1) {
    const x = a.x + half;
    const bow = x + 10 + Math.abs(b.y - a.y) * 0.08;
    return `M${x},${a.y} C${bow},${a.y} ${bow},${b.y} ${x},${b.y}`;
  }
  const x1 = a.x + half, x2 = b.x - half;
  const dx = Math.max(18, (x2 - x1) * 0.5);
  return `M${x1},${a.y} C${x1 + dx},${a.y} ${x2 - dx},${b.y} ${x2},${b.y}`;
}

export default function FlowGraph({ sel, setSel, hl, model, scenarioActive, pb, lensOverride }) {
  const { data, engine } = useVault();
  const { STAGES, FLOW_EDGES, TIER_LABELS, COUNTRY_NAMES, COMPANY_BY_ID, CUSTOMERS, SUPPLIERS } = data;
  const { STAGE_BY_ID, D, NETWORK_INFLUENCE, STAGE_COMPANIES, companyContribution } = engine;
  const { state, hover, clearHover, draftToggleSource, setFocusedPath } = useInteraction();
  const { hovered, draft, focusedPath } = state;
  // The comparison toggle (§12) can override the global lens for this panel.
  const lens = lensOverride ?? state.lens;

  // Explain-path highlight (§11): edges belonging to the pinned route are
  // drawn bold copper with direction arrowheads, on top of everything else.
  const pathEdgeKeys = useMemo(() => {
    const m = new Map(); // "a|b" -> direction ('downstream'|'upstream')
    (focusedPath?.path?.edges || []).forEach((e) => m.set(`${e.from}|${e.to}`, e.dir));
    return m;
  }, [focusedPath]);
  const pickPath = (p) => setFocusedPath(p ? { sourceId: p.nodes[0], targetId: p.nodes.at(-1), path: p } : null);

  // Shift-click (or Compose builder mode) marks a stage as a scenario shock
  // source instead of inspecting it (§10); a plain click still inspects.
  const draftStageIds = useMemo(() => new Set(draft.sources.filter((s) => s.type === 'stage').map((s) => s.id)), [draft.sources]);
  const onNodeActivate = (ev, id) => {
    if (ev.shiftKey || draft.builderMode) draftToggleSource({ type: 'stage', id });
    else setSel({ type: 'stage', id });
  };

  // Playback overlay: while a propagation hop is engaged, reached stages
  // stay lit (signed cumulative contribution), unreached ones fade, and the
  // current hop's edges highlight — all driven by the shared frame (pb).
  const pbActive = Boolean(pb);
  const pbCurEdges = useMemo(() => {
    const m = new Set();
    (pb?.edges || []).forEach((e) => m.add(`${e.from}|${e.to}`));
    return m;
  }, [pb]);

  const dimAll = hl.s.size > 0;
  const subStage = sel.type === 'stage' ? STAGE_BY_ID[sel.id] : null;
  const maxD = Math.max(...FLOW_EDGES.map(([a, b]) => D[b]?.[a] ?? 0), 1e-9);

  const { enc: gEnc, legend } = graphEncoding({ lens, model, engine, data, selected: sel });
  const lg = legendFor(lens, legend);

  // Ephemeral hover-highlight — stages related to whatever is hovered on
  // another panel (a country on the map, or a company). Temporary and
  // additive; never replaces the pinned selection (§6).
  const hoverStages = useMemo(() => {
    const s = new Set();
    if (!hovered) return s;
    if (hovered.type === 'stage') s.add(hovered.id);
    else if (hovered.type === 'country') STAGES.forEach((st) => (st.shares?.[hovered.id] ?? 0) >= 0.05 && s.add(st.id));
    else if (hovered.type === 'company') Object.keys(COMPANY_BY_ID[hovered.id]?.stakes || {}).forEach((sid) => s.add(sid));
    return s;
  }, [hovered, STAGES, COMPANY_BY_ID]);

  /* ---- layout to the real width -------------------------------------- */
  const [wrapRef, measured] = useElementWidth(960);
  const W = Math.max(MIN_W, measured);
  const layout = useMemo(() => {
    const colXs = [...new Set(STAGES.map((s) => s.x))].sort((a, b) => a - b);
    const colOf = (x) => colXs.reduce((best, cx, i) => (Math.abs(cx - x) < Math.abs(colXs[best] - x) ? i : best), 0);
    const n = Math.max(1, colXs.length);
    const nodeW = clamp(Math.floor((W - 2 * PAD) / n) - GUTTER, 112, 176);
    const pitch = n > 1 ? (W - 2 * PAD - nodeW) / (n - 1) : 0;
    const ys = STAGES.map((s) => s.y);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    // The tightest pair of stages sharing a column sets the vertical scale,
    // so no two cards in a column ever touch.
    let minGap = Infinity;
    colXs.forEach((cx) => {
      const col = STAGES.filter((s) => s.x === cx).map((s) => s.y).sort((a, b) => a - b);
      for (let i = 1; i < col.length; i++) minGap = Math.min(minGap, col[i] - col[i - 1]);
    });
    const sy = Number.isFinite(minGap) ? Math.max(1, (NODE_H + 12) / minGap) : 1;
    const colPx = (i) => PAD + nodeW / 2 + i * pitch;
    const pos = {};
    STAGES.forEach((s) => { pos[s.id] = { x: colPx(colOf(s.x)), y: HEAD + NODE_H / 2 + (s.y - minY) * sy }; });
    const tiers = (TIER_LABELS || []).map(([label, x]) => ({ label, x: colPx(colOf(x)) }));
    const H = Math.round(HEAD + (maxY - minY) * sy + NODE_H + 14);
    const names = {};
    STAGES.forEach((s) => { names[s.id] = wrapLabel(s.name, nodeW - 26, { size: 12, weight: 600 }); });
    return { nodeW, pos, tiers, H, names };
  }, [STAGES, TIER_LABELS, W]);
  const { nodeW, pos, tiers, H, names } = layout;
  const half = nodeW / 2;

  /* One tooltip, for the stage under the pointer or the keyboard focus. */
  const [tipId, setTipId] = useState(null);
  const tipStage = tipId ? STAGE_BY_ID[tipId] : null;

  return (
    <div style={{ padding: '12px 14px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 16px', marginBottom: 10 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: C.text, margin: 0 }}>{legend.title}</h3>
        <ul aria-label="Colour key" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', listStyle: 'none', margin: 0, padding: 0, fontSize: 12, color: C.dim }}>
          {lg.items.map(([label, col]) => (
            <li key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: col, display: 'inline-block' }} />{label}
            </li>
          ))}
        </ul>
      </div>

      <div ref={wrapRef} style={{ overflowX: 'auto', borderRadius: 10, border: `1px solid ${C.line}`, background: C.panel2 }}>
        <div style={{ position: 'relative', width: W }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}
            role="group" aria-label={`Industry flow: ${STAGES.length} stages from inputs to end markets. ${legend.title}. Each stage is a button that opens its details.`}>
            <defs>
              <marker id="fg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={C.copper} />
              </marker>
            </defs>

            {/* tier headings over a hairline */}
            <line x1={PAD} x2={W - PAD} y1={HEAD - 12} y2={HEAD - 12} stroke={C.line} strokeWidth={1} />
            {tiers.map(({ label, x }) => (
              <text key={label} x={x} y={HEAD - 20} textAnchor="middle" fill={C.faint} fontSize="11" fontWeight="600" letterSpacing=".06em">{label}</text>
            ))}

            {FLOW_EDGES.map(([a, b], i) => {
              const pa = pos[a], pbb = pos[b];
              if (!pa || !pbb) return null;
              const sa = STAGE_BY_ID[a], sb = STAGE_BY_ID[b];
              const coeff = D[b]?.[a] ?? 0;
              const w = coeff / maxD;
              const d = edgePath(pa, pbb, half);
              const edgeTitle = `${sa.name} → ${sb.name} · input-dependence prior D=${coeff.toFixed(3)} · unvalidated propagation prior, not a measured trade flow`;
              if (pbActive) {
                // Edges can carry the shock in either direction (downstream
                // buyer-dependence or upstream supplier-echo), so check both
                // orientations against this hop's active edge set.
                const onHop = pbCurEdges.has(`${a}|${b}`) || pbCurEdges.has(`${b}|${a}`);
                const reached = pb.reachedStages.has(a) && pb.reachedStages.has(b);
                return <path key={i} d={d} fill="none" strokeLinecap="round" className={onHop ? 'pulse' : undefined}
                  stroke={onHop ? C.copper : reached ? C.copperDim : C.line}
                  strokeWidth={onHop ? 2 + 2 * w : 1 + 2 * w}
                  markerEnd={onHop ? 'url(#fg-arrow)' : undefined}
                  opacity={onHop ? 1 : reached ? 0.6 : 0.14}><title>{edgeTitle}</title></path>;
              }
              // Explain-path route edges win the styling and get an arrowhead.
              const onPath = pathEdgeKeys.has(`${a}|${b}`);
              const lit = !onPath && ((hl.s.has(a) && hl.s.has(b)) || (hoverStages.has(a) && hoverStages.has(b)));
              const routePinned = pathEdgeKeys.size > 0;
              return (
                <g key={i}>
                  <path d={d} fill="none" strokeLinecap="round"
                    className={onPath ? 'pulse' : undefined}
                    stroke={onPath || lit ? C.copper : C.copperDim}
                    strokeWidth={onPath ? 2.4 + 2 * w : 1 + 2.4 * w}
                    markerEnd={onPath ? 'url(#fg-arrow)' : undefined}
                    opacity={onPath ? 1 : routePinned ? 0.14 : lit ? 0.95 : dimAll ? 0.16 : 0.5} />
                  {/* a wider invisible stroke, so the thin line can be pointed at */}
                  <path d={d} fill="none" stroke="transparent" strokeWidth={10} style={{ cursor: 'help' }}><title>{edgeTitle}</title></path>
                </g>
              );
            })}

            {STAGES.map((st) => {
              const p = pos[st.id];
              if (!p) return null;
              const e = gEnc[st.id] || {};
              const ni = NETWORK_INFLUENCE[st.id];
              const active = hl.s.has(st.id);
              const hoverLit = hoverStages.has(st.id);
              const isSel = sel.type === 'stage' && sel.id === st.id;
              const delta = model.stageDelta[st.id] ?? 0;

              // Playback overrides the lens encoding for this node while a hop
              // is engaged: reached stages carry their signed cumulative
              // contribution, newly-reached ones pulse, unreached fade out.
              const pbReached = pbActive && pb.reachedStages.has(st.id);
              const pbNew = pbActive && pb.newStages.has(st.id);
              const pbVal = pbReached ? (pb.cumulative[st.id] ?? 0) : 0;
              const col = pbActive ? (pbReached ? signedColor(pbVal) : C.faint) : (e.color || C.faint);
              const badge = pbActive ? (pbReached ? fmtSigned(pbVal) : '') : (e.badge || '');
              const extraDelta = !pbActive && lens === 'structural' && scenarioActive && Math.abs(delta) > 0.01 ? ` ${delta >= 0 ? '+' : ''}${delta.toFixed(2)}Δ` : '';
              const groupOpacity = pbActive ? (pbReached ? 1 : 0.18) : (dimAll && !active && !hoverLit ? 0.45 : 1);
              const isDraftSrc = draftStageIds.has(st.id);
              const valueText = `${badge}${extraDelta}`;
              const niText = `NI ${ni.toFixed(1)}`;
              const showNi = 18 + textWidth(valueText || '—', 12, 600) * 1.12 + 10 + textWidth(niText, 11) * 1.12 <= nodeW - 10;
              const lines = names[st.id];
              return (
                <g key={st.id} className="node fg-stage" data-stage={st.id} opacity={groupOpacity}
                  transform={`translate(${p.x - half},${p.y - NODE_H / 2})`}
                  onClick={(ev) => onNodeActivate(ev, st.id)}
                  onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onNodeActivate(ev, st.id))}
                  onMouseEnter={() => { hover({ type: 'stage', id: st.id }); setTipId(st.id); }}
                  onMouseLeave={() => { clearHover(); setTipId(null); }}
                  onFocus={() => setTipId(st.id)} onBlur={() => setTipId(null)}
                  tabIndex={0} role="button" aria-pressed={isSel}
                  aria-label={`${st.name}. ${isDraftSrc ? 'Scenario shock source. ' : ''}${pbActive ? (pbReached ? `reached, contribution ${fmtSigned(pbVal)}` : 'not yet reached') : `${legend.title}: ${e.aria || badge}`}. Network influence ${ni.toFixed(1)} of 10. ${draft.builderMode ? 'Click to toggle as shock source. ' : ''}${STAGE_INTRO[st.id] ?? ''}`}>
                  {isDraftSrc && <rect x={-6} y={-6} width={nodeW + 12} height={NODE_H + 12} rx={13} fill="none" stroke={C.amber} strokeWidth={1.5} strokeDasharray="4 3" />}
                  {isSel && <rect x={-4} y={-4} width={nodeW + 8} height={NODE_H + 8} rx={11} fill="none" stroke={C.copper} strokeWidth={2} />}
                  {pbNew && <rect className="pulse" x={-4} y={-4} width={nodeW + 8} height={NODE_H + 8} rx={11} fill="none" stroke={C.copper} strokeWidth={2} />}
                  <rect className="fg-card" width={nodeW} height={NODE_H} rx={8}
                    fill={active || hoverLit || tipId === st.id ? '#20262C' : C.panel}
                    stroke={isSel ? C.text : active ? col : hoverLit ? C.copper : C.line} strokeWidth={isSel ? 1.5 : 1} />
                  {/* the stage's colour, as a mark; its value is text beside it */}
                  <rect x={8} y={11} width={4} height={NODE_H - 22} rx={2} fill={col} />
                  <text x={18} y={21} fill={C.text} fontSize="12" fontWeight="600">
                    {lines.map((ln, i) => <tspan key={i} x={18} dy={i === 0 ? 0 : 15}>{ln}</tspan>)}
                  </text>
                  <text x={18} y={NODE_H - 11} fill={badge ? C.text : C.faint} fontSize="12" fontWeight="600" className="mono">
                    {valueText || '—'}
                  </text>
                  {showNi && (
                    <text x={nodeW - 9} y={NODE_H - 11} textAnchor="end" fill={C.faint} fontSize="11" className="mono">{niText}</text>
                  )}
                </g>
              );
            })}
          </svg>

          {tipStage && pos[tipId] && (() => {
            const p = pos[tipId];
            const e = gEnc[tipId] || {};
            const right = p.x + half + 10;
            const left = right + TIP_W > W - 4 ? p.x - half - 10 - TIP_W : right;
            const below = p.y > H * 0.55;
            return (
              <div role="tooltip" style={{
                position: 'absolute', left: Math.max(4, left), width: TIP_W, zIndex: 3, pointerEvents: 'none',
                ...(below ? { bottom: H - (p.y + NODE_H / 2) } : { top: p.y - NODE_H / 2 }),
                background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, padding: '10px 12px',
                boxShadow: '0 10px 28px rgba(0,0,0,.5)', fontSize: 12, lineHeight: 1.5, color: C.dim,
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 4 }}>{tipStage.name}</div>
                {!pbActive && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: e.color || C.faint, flexShrink: 0 }} />
                    <span>{legend.title}: <b className="mono" style={{ color: C.text }}>{e.badge || '—'}</b></span>
                  </div>
                )}
                <div>Network influence <b className="mono" style={{ color: C.text }}>{(NETWORK_INFLUENCE[tipId] ?? 0).toFixed(1)}</b> / 10</div>
                {STAGE_INTRO[tipId] && (
                  <div style={{ marginTop: 6, color: C.faint, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{STAGE_INTRO[tipId]}</div>
                )}
                <div style={{ marginTop: 6, color: C.faint }}>Click to open · Shift-click to mark as a shock source</div>
              </div>
            );
          })()}
        </div>
      </div>
      <p style={{ margin: '8px 2px 0', fontSize: 12, lineHeight: 1.5, color: C.faint }}>{lg.note}</p>

      {/* ---- STAGE SUBSECTION: companies & shares of the selected stage ---- */}
      {subStage && (
        <section aria-label={`${subStage.name}: major companies`} style={{ marginTop: 12, border: `1px solid ${C.line}`, borderRadius: 10, background: C.panel2, padding: '12px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px 10px', marginBottom: 4 }}>
            <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.text }}>{subStage.name} — major companies and market shares</h4>
            {Math.abs(model.activeField[subStage.id] ?? 0) > 0.05 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.dim }}>
                <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: riskColor((model.activeField[subStage.id] + 1) * 5) }} />
                operational impact <b className="mono" style={{ color: C.text }}>{model.activeField[subStage.id].toFixed(2)}</b>
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.55, marginBottom: 10, maxWidth: '75ch' }}>{STAGE_INTRO[subStage.id]}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))', gap: 8 }}>
            {STAGE_COMPANIES[subStage.id].map(([cid, sh]) => {
              const co = COMPANY_BY_ID[cid];
              const contribution = companyContribution(co, model.activeField);
              return (
                <div key={cid} className="evcard" onClick={() => setSel({ type: 'company', id: cid })}
                  role="button" tabIndex={0} onKeyDown={onEnterSpace(() => setSel({ type: 'company', id: cid }))}
                  onMouseEnter={() => hover({ type: 'company', id: cid })} onMouseLeave={clearHover}
                  title={introForCompany(co, { STAGE_BY_ID, COUNTRY_NAMES, CUSTOMERS, SUPPLIERS })}
                  style={{ border: `1px solid ${C.line}`, borderRadius: 8, background: C.panel, padding: '9px 11px', minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.25, display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <Logo cid={cid} size={16} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{co.name}</span>
                  </div>
                  <div style={{ fontSize: 12, color: C.faint, margin: '2px 0 8px' }}>HQ {COUNTRY_NAMES[co.country]}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: C.dim }}>Share</span>
                    <b className="mono" style={{ color: C.text }}>{(sh * 100).toFixed(0)}%</b>
                  </div>
                  <div style={{ height: 4, background: C.line, borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, sh * 100)}%`, height: '100%', background: C.copper, borderRadius: 2 }} />
                  </div>
                  {contribution > 0.02 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.dim, marginTop: 6 }}>
                      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: riskColor(contribution * 10) }} />
                      contribution <b className="mono" style={{ color: C.text }}>{contribution.toFixed(3)}</b>
                    </div>
                  )}
                  {(CUSTOMERS[cid] || []).length > 0 && (
                    <div style={{ fontSize: 12, color: C.faint, marginTop: 6, lineHeight: 1.45 }}>
                      Sells to {(CUSTOMERS[cid] || []).slice(0, 3).map(([c2, r]) => `${COMPANY_BY_ID[c2].name.split(' ')[0]} ${(r * 100).toFixed(0)}%`).join(' · ')}
                    </div>
                  )}
                </div>
              );
            })}
            {(() => {
              const tot = STAGE_COMPANIES[subStage.id].reduce((a, [, sh]) => a + sh, 0);
              return tot < 0.98 ? (
                <div style={{ border: `1px dashed ${C.line}`, borderRadius: 8, padding: '9px 11px', fontSize: 12, color: C.faint, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <span style={{ color: C.dim, fontWeight: 600 }}>Others</span>
                  <span><b className="mono" style={{ color: C.text }}>{((1 - tot) * 100).toFixed(0)}%</b> unmodeled residual</span>
                </div>
              ) : null;
            })()}
          </div>
        </section>
      )}

      <PathExplorer defaultOrigin={sel.type === 'stage' ? sel.id : undefined} activePath={focusedPath?.path} onPick={pickPath} />
    </div>
  );
}
