import { Fragment } from 'react';
import { C } from '../theme.js';
import { useVault } from '../data/VaultContext.jsx';
import { riskColor } from '../utils/colors.js';
import { onEnterSpace } from '../utils/a11y.js';
import Logo from './Logo.jsx';

/* ================= Stage-level spread tree (hop columns) =================
   `field` is the signed operational field (positive=adverse, negative=
   mitigating); rows are ranked by modeled CONTRIBUTION (share-weighted —
   see engine/index.js companyContribution), not a share-canceling exposure
   number. */
export default function SpreadTree({ sourceStages, field, exclude, setSel, title }) {
  const { data, engine } = useVault();
  const { COMPANY_BY_ID } = data;
  const { STAGE_BY_ID, companySpread } = engine;
  const hops = companySpread(sourceStages, field, exclude);
  const titles = ["HOP 0 · SOURCE", "HOP 1 · DIRECT DOWNSTREAM", "HOP 2 · SECOND ORDER"];
  return (
    <div>
      <div className="mono" style={{ fontSize: 12, color: C.copper, margin: "10px 0 5px" }}>
        {title || "IMPACT SPREAD · COMPANY → COMPANY (modeled contribution = share × adverse impact × economic weight)"}
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", alignItems: "stretch" }}>
        {hops.map((rows, h) => (
          <Fragment key={h}>
            {h > 0 && <div style={{ alignSelf: "center", color: C.copper, fontSize: 16, flexShrink: 0 }}>→</div>}
            <div style={{ minWidth: 148, flex: 1 }}>
              <div className="mono" style={{ fontSize: 12, color: C.faint, marginBottom: 4 }}>{titles[h]}</div>
              {rows.length === 0 && <div className="mono" style={{ fontSize: 12, color: C.faint }}>—</div>}
              {rows.map((r) => {
                const co = COMPANY_BY_ID[r.cid];
                return (
                  <div key={r.cid} className="evcard" onClick={() => setSel({ type: "company", id: r.cid })}
                    role="button" tabIndex={0} onKeyDown={onEnterSpace(() => setSel({ type: "company", id: r.cid }))}
                    style={{ border: `1px solid ${C.line}`, borderLeft: `3px solid ${riskColor(r.contribution * 10)}`, borderRadius: 6, background: C.panel, padding: "5px 7px", marginBottom: 4 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}><Logo cid={r.cid} size={13} />{co.name}</span>
                      <span className="mono" style={{ fontSize: 12, color: C.text, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}><span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: riskColor(r.contribution * 10) }} />{r.contribution.toFixed(3)}</span>
                    </div>
                    <div className="mono" style={{ fontSize: 12, color: C.faint }}>via {STAGE_BY_ID[r.sid].name}</div>
                  </div>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
