/* =====================================================================
   IndexTable.jsx -- the index of the interior, rendered for a human.

   This is `NAC.read('excalidraw.scene', 'objects.index')` printed as a
   table and nothing else: the page does not keep its own list of what
   is on the board. A row here is a row an agent gets.

   It is a convenience for the watcher. An agent never needs the page to
   paint this, which is exactly the point of SPEC 15.12.8: a canvas is
   enumerated by reading the index, not by walking a tree that has no
   nodes to walk.

   Apache-2.0.
   ===================================================================== */

import React from 'react';

export default function IndexTable(props) {
  const rows = props.objects || [];
  return (
    <div className="panel" data-nac-id="panel.index" data-nac-role="panel"
         data-nac-label="The index of the interior">
      <h2>objects.index <span className="badge" data-nac-id="index.count"
            data-nac-role="badge" data-nac-label="Entries in the index">{rows.length}</span></h2>
      {rows.length === 0 ? (
        <p className="hint">The board is empty, so the index is empty. It is never
        <em> missing</em>: an empty canvas answers with a list of nothing, which is a
        different thing from a canvas that cannot be asked.</p>
      ) : null}
      <ul className="index" data-nac-id="index.rows" data-nac-role="list"
          data-nac-label="Objects in the drawing">
        {rows.map((o) => (
          <li
            key={o.name}
            className={(o.name === props.target ? 'on ' : '') + (o.selected ? 'sel' : '')}
            onClick={() => props.setTarget(o.name)}
            data-nac-id={'index.row.' + o.name}
            data-nac-role="list-item"
            data-nac-action="pick_object"
            data-nac-label={'Object ' + o.name}
            data-nac-a11y-hint="Picks this object as the target of the edit buttons"
          >
            <span className="nm">{o.name}</span>
            <span className="cl">{o['class']}</span>
            <span className="lb">{o.label || ''}</span>
            <span className="bx">
              {o.box ? Math.round(o.box.x) + ',' + Math.round(o.box.y)
                + ' ' + Math.round(o.box.width) + 'x' + Math.round(o.box.height) : ''}
            </span>
            <span className="sw" style={{ background: o.fill || 'transparent',
              borderColor: o.stroke || '#888' }} />
            {o.in_viewport === false ? <span className="off">out of view</span> : null}
            {o.selected ? <span className="on-tag">selected</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
