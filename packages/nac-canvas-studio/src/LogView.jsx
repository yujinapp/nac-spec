/* =====================================================================
   LogView.jsx -- the provenance rows, newest first.

   Every row here came from NAC.setEventSink: the non-DOM provenance
   channel the runtime grew in 2.10 so a host with no document can still
   audit what an agent did. A browser does not need it -- the same rows
   go to the document as `nac:plugin:*` events -- but reading the sink
   means this panel shows what an audit log would show, with the plugin,
   the verb, the duration and the declared source of the dispatch.

   Apache-2.0.
   ===================================================================== */

import React from 'react';

export default function LogView(props) {
  const rows = (props.rows || []).slice().reverse();
  return (
    <div className="panel log-panel" data-nac-id="panel.log" data-nac-role="panel"
         data-nac-label="Provenance log">
      <h2>provenance <span className="badge">{(props.rows || []).length}</span></h2>
      <div className="log" data-nac-id="log.rows" data-nac-role="log"
           data-nac-label="What the protocol dispatched">
        {rows.length === 0 ? <div className="entry">waiting for the first dispatch</div> : null}
        {rows.map((r, i) => (
          <div className={'entry ' + (r.ok ? 'ok' : 'err')} key={rows.length - i}>
            <span className="ts">{r.at}</span>
            <span className="kind">{r.kind}</span>
            <span className="body">{r.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
