/* A React view in TypeScript, the other shape of markup the walk did
   not accept. packages/nac-react-demo exists in this tree, so the
   project shipped a React demo and a validator that could not read
   it. Static attributes only: a data-nac-id={expr} is deliberately
   NOT asserted anywhere -- this lint is regex-based and says so. */
import React from 'react';

export function Orders({ rows }: { rows: string[] }) {
  return (
    <div>
      <ul data-nac-id="tab.rows" data-nac-role="list">
        {rows.map((r) => <li key={r}>{r}</li>)}
      </ul>
      <button data-nac-id="btn.save" data-nac-role="rol-que-nadie-declaro">
        Save
      </button>
    </div>
  );
}
