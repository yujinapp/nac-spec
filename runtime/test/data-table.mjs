/**
 * data-table.mjs -- the thirteen dt_* verbs and registerDataTable.
 *
 * WHY IT EXISTS. TF-D01 measured this as the worst-covered surface in
 * the runtime: ZERO of the thirteen verbs appeared in the battery, and
 * only seven appeared anywhere at all -- in stage4-calls, one of the
 * five suites nothing executed. Six had no witness in the repository.
 *
 * And of every uncovered surface, this is the one that matters most:
 * it is how an agent EDITS DATA, and it is transactional.
 * dt_commit and dt_discard promise all or nothing. A promise of
 * atomicity with no test is not a promise, it is a hope -- and the
 * failure mode is silent, because a half-applied edit looks like a
 * successful one until somebody reads the row.
 *
 * So the assertions below are about the TRANSACTION, not about the
 * getters: what survives a discard, what a refused commit leaves
 * behind, and whether a second discard goes back to the original state
 * or to the committed one. That last one is the kind of thing a
 * reasonable implementation can get either way, and the runtime has an
 * opinion about it (it replaces initial_state on commit); asserting it
 * is what turns the opinion into a contract.
 */

import { loadRuntime, el } from './lib/dom-harness.mjs';

let failures = 0;
function check(name, cond, detail) {
  if (cond) console.log('PASS ' + name);
  else { failures++; console.error('FAIL ' + name + (detail ? '  -- ' + detail : '')); }
}

function freshTable(extra) {
  const h = loadRuntime({
    extensions: true,
    tree: [el('article', { 'data-nac-id': 'inv', 'data-nac-role': 'plugin', 'data-nac-plugin': 'inv' }, [
      el('table', { 'data-nac-id': 'inv.lines', 'data-nac-role': 'data-table' }),
    ])],
  });
  h.NAC.registerDataTable(Object.assign({
    table_id: 'inv.lines',
    subkind: 'collection',
    row_id_field: 'sku',
    columns: [
      { key: 'sku', label: 'SKU', editable: false },
      { key: 'qty', label: 'Qty', editable: true, type: 'number' },
    ],
    initial_rows: [
      { sku: 'A-1', qty: 1 },
      { sku: 'B-2', qty: 2 },
    ],
  }, extra || {}));
  return h;
}

function rowsOf(h) {
  const st = h.NAC.dt_state('inv.lines');
  return (st && st.rows) || [];
}
function qtyOf(h, sku) {
  const r = rowsOf(h).find((x) => x.sku === sku);
  return r ? r.qty : undefined;
}

/* ==================================================================
   The thirteen verbs exist and are reachable. The list is not typed
   here for its own sake: six of them had no witness anywhere, so
   "does it exist on the export" is itself an assertion nobody had
   made.
   ================================================================== */
{
  const h = freshTable();
  const VERBS = [
    'dt_state', 'dt_add_row', 'dt_remove_row', 'dt_edit_cell',
    'dt_read_aggregate', 'dt_validate', 'dt_select', 'dt_set_cell',
    'dt_get_cell', 'dt_commit', 'dt_discard',
  ];
  const missing = VERBS.filter((v) => typeof h.NAC[v] !== 'function');
  check('every dt_* verb is on the export', missing.length === 0, missing.join(', '));
  for (const v of ['registerDataTable', 'unregisterDataTable', 'registerDataTableComputed']) {
    check(v + ' is on the export', typeof h.NAC[v] === 'function');
  }
}

/* ==================================================================
   THE TRANSACTION. This is the part with no coverage and the part
   that promises the most.
   ================================================================== */
{
  /* discard reverts an edit. */
  const h = freshTable();
  h.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', 99);
  check('an edit is visible before committing', qtyOf(h, 'A-1') === 99, String(qtyOf(h, 'A-1')));
  h.NAC.dt_discard('inv.lines');
  check('dt_discard reverts the edit', qtyOf(h, 'A-1') === 1, String(qtyOf(h, 'A-1')));

  /* commit keeps it. */
  const h2 = freshTable();
  h2.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', 7);
  const res = h2.NAC.dt_commit('inv.lines');
  check('dt_commit reports ok', res && res.ok === true, JSON.stringify(res));
  check('and the edit survives', qtyOf(h2, 'A-1') === 7, String(qtyOf(h2, 'A-1')));

  /* And the question a reasonable implementation can answer either
     way: after a commit, what does a discard go back to? This runtime
     replaces initial_state on commit, so a discard returns to the
     COMMITTED state, not the original. That is a contract an agent
     plans against, so it is pinned. */
  h2.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', 50);
  h2.NAC.dt_discard('inv.lines');
  check('after a commit, discard reverts to the COMMITTED state, not the original',
    qtyOf(h2, 'A-1') === 7, String(qtyOf(h2, 'A-1'))
      + ' -- 7 is the committed value, 1 was the original');

  /* ALL OR NOTHING. A commit refused by validation must leave the
     working state exactly as it was -- not half applied. */
  const h3 = freshTable({
    /* The real validator shape, read off dt_validate and _dtCheckOp:
       { kind: 'row', column, op, value, code }. The first version of
       this fixture invented { column, rule: 'min', value } and the
       validator quietly accepted it -- _dtCheckOp returns true for an
       unknown op -- so dt_validate reported valid and six assertions
       went red. The fixture was wrong, not the runtime. */
    validators: [{ kind: 'row', column: 'qty', op: 'gte', value: 0, code: 'qty_negative' }],
  });
  h3.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', 5);
  h3.NAC.dt_edit_cell('inv.lines', 'B-2', 'qty', -1);
  const v = h3.NAC.dt_validate('inv.lines');
  check('a validator that the data violates reports invalid',
    v && v.valid === false, JSON.stringify(v));
  const bad = h3.NAC.dt_commit('inv.lines');
  check('a commit that fails validation reports not-ok',
    bad && bad.ok === false, JSON.stringify(bad));
  check('and it names the errors rather than failing blankly',
    bad && Array.isArray(bad.errors) && bad.errors.length > 0, JSON.stringify(bad));
  /* The all-or-nothing half: the VALID edit is still pending, not
     silently committed, and the invalid one is still there to be
     fixed. A refused transaction that had quietly kept the good half
     would be the silent corruption this suite exists to refuse. */
  check('a refused commit leaves BOTH edits pending, neither applied nor lost',
    qtyOf(h3, 'A-1') === 5 && qtyOf(h3, 'B-2') === -1,
    'A-1=' + qtyOf(h3, 'A-1') + ' B-2=' + qtyOf(h3, 'B-2'));
  check('and a discard after a refused commit returns to the original',
    (() => { h3.NAC.dt_discard('inv.lines'); return qtyOf(h3, 'A-1') === 1 && qtyOf(h3, 'B-2') === 2; })(),
    'A-1=' + qtyOf(h3, 'A-1') + ' B-2=' + qtyOf(h3, 'B-2'));

  /* The events, because an agent may be listening rather than reading
     a return value. */
  const h4 = freshTable();
  h4.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', 3);
  h4.NAC.dt_commit('inv.lines');
  const committed = h4.eventsOfType('nac:dt:committed').pop();
  check('nac:dt:committed carries the final state',
    committed && committed.detail.final_state, JSON.stringify(committed && committed.detail).slice(0, 160));
  check('and an audit diff with both ends of the change',
    committed && committed.detail.audit_diff
      && committed.detail.audit_diff.initial && committed.detail.audit_diff.final,
    JSON.stringify(committed && committed.detail.audit_diff).slice(0, 200));

  const h5 = freshTable({
    validators: [{ kind: 'row', column: 'qty', op: 'gte', value: 0, code: 'qty_negative' }],
  });
  h5.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', -5);
  h5.NAC.dt_commit('inv.lines');
  check('a refused commit emits nac:dt:validation_failed',
    h5.eventsOfType('nac:dt:validation_failed').length === 1,
    JSON.stringify(h5.events.map((e) => e.type)));
  check('and does NOT emit nac:dt:committed',
    h5.eventsOfType('nac:dt:committed').length === 0,
    JSON.stringify(h5.events.map((e) => e.type)));
}

/* ==================================================================
   Rows: add, remove, and what each does to the transaction.
   ================================================================== */
{
  const h = freshTable();
  h.NAC.dt_add_row('inv.lines', { sku: 'C-3', qty: 3 });
  check('dt_add_row adds the row', rowsOf(h).length === 3, String(rowsOf(h).length));
  h.NAC.dt_discard('inv.lines');
  check('dt_discard removes an uncommitted added row',
    rowsOf(h).length === 2, String(rowsOf(h).length));

  const h2 = freshTable();
  h2.NAC.dt_remove_row('inv.lines', 'A-1');
  check('dt_remove_row removes the row', rowsOf(h2).length === 1, JSON.stringify(rowsOf(h2)));
  h2.NAC.dt_discard('inv.lines');
  check('dt_discard restores a removed row',
    rowsOf(h2).length === 2 && qtyOf(h2, 'A-1') === 1, JSON.stringify(rowsOf(h2)));

  /* An add followed by a commit, then a remove and a discard: the
     added row must survive, because the commit made it part of the
     baseline. */
  const h3 = freshTable();
  h3.NAC.dt_add_row('inv.lines', { sku: 'C-3', qty: 3 });
  h3.NAC.dt_commit('inv.lines');
  h3.NAC.dt_remove_row('inv.lines', 'C-3');
  h3.NAC.dt_discard('inv.lines');
  check('a committed added row survives a later remove + discard',
    rowsOf(h3).some((r) => r.sku === 'C-3'), JSON.stringify(rowsOf(h3)));
}

/* ==================================================================
   Selection and aggregates, the two read surfaces.
   ================================================================== */
{
  /* The real shapes, read off _dtRecomputeAggregates and
     dt_read_aggregate rather than guessed: aggregates are keyed by the
     FUNCTION with a list of columns, { sum: ['qty'] }, and the reader
     takes (table_id, agg_key, column_key). The first version of this
     fixture invented { total_qty: { column, fn } }, which made
     cols.forEach throw inside registerDataTable -- the fixture was
     wrong, and the runtime said so loudly, which is the good case. */
  const h = freshTable({ selection_mode: 'multi', aggregates: { sum: ['qty'], count: ['qty'] } });
  check('dt_read_aggregate computes over the current rows',
    h.NAC.dt_read_aggregate('inv.lines', 'sum', 'qty') === 3,
    String(h.NAC.dt_read_aggregate('inv.lines', 'sum', 'qty')) + ' (1 + 2)');
  check('and count is computed too',
    h.NAC.dt_read_aggregate('inv.lines', 'count', 'qty') === 2,
    String(h.NAC.dt_read_aggregate('inv.lines', 'count', 'qty')));

  h.NAC.dt_edit_cell('inv.lines', 'A-1', 'qty', 10);
  check('and it follows an UNCOMMITTED edit -- an agent reads the working state',
    h.NAC.dt_read_aggregate('inv.lines', 'sum', 'qty') === 12,
    String(h.NAC.dt_read_aggregate('inv.lines', 'sum', 'qty')) + ' (10 + 2)');
  h.NAC.dt_discard('inv.lines');
  check('and it follows the discard back',
    h.NAC.dt_read_aggregate('inv.lines', 'sum', 'qty') === 3,
    String(h.NAC.dt_read_aggregate('inv.lines', 'sum', 'qty')));
  check('an aggregate nobody declared reads null, not zero',
    h.NAC.dt_read_aggregate('inv.lines', 'avg', 'qty') === null,
    String(h.NAC.dt_read_aggregate('inv.lines', 'avg', 'qty')));

  /* dt_state exposes selected_ids and selected_count, not `selected`:
     read off dt_state rather than assumed. */
  h.NAC.dt_select('inv.lines', ['A-1']);
  const st = h.NAC.dt_state('inv.lines');
  check('dt_select records the selection in dt_state',
    st && Array.isArray(st.selected_ids) && st.selected_ids.indexOf('A-1') >= 0
      && st.selected_count === 1,
    JSON.stringify(st && { ids: st.selected_ids, n: st.selected_count }));
  check('dt_select("all") selects every row',
    (() => { h.NAC.dt_select('inv.lines', 'all'); return h.NAC.dt_state('inv.lines').selected_count === 2; })(),
    String(h.NAC.dt_state('inv.lines').selected_count));
  check('dt_select("none") clears it',
    (() => { h.NAC.dt_select('inv.lines', 'none'); return h.NAC.dt_state('inv.lines').selected_count === 0; })(),
    String(h.NAC.dt_state('inv.lines').selected_count));
  h.NAC.dt_select('inv.lines', ['A-1']);
  h.NAC.dt_discard('inv.lines');
  check('dt_discard clears the selection too',
    h.NAC.dt_state('inv.lines').selected_count === 0,
    String(h.NAC.dt_state('inv.lines').selected_count));
}

/* ==================================================================
   The matrix subkind, with its own cell verbs. Three of the six verbs
   that had no witness anywhere are here.
   ================================================================== */
{
  const h = loadRuntime({ extensions: true, tree: [el('div', { 'data-nac-id': 'm', 'data-nac-role': 'data-table' })] });
  h.NAC.registerDataTable({
    table_id: 'perm.matrix',
    subkind: 'matrix',
    /* Axis values are OBJECTS with a slug: dt_set_cell checks
       values.some(r => r.slug === row_slug). A list of plain strings
       made every write return row_not_in_axis -- read off the code
       rather than guessed, which is the third shape this fixture got
       wrong before reading. */
    row_axis: { key: 'role', values: [{ slug: 'admin' }, { slug: 'user' }] },
    column_axis: { key: 'cap', values: [{ slug: 'read' }, { slug: 'write' }] },
    cell_type: 'boolean',
    initial_cells: [
      { row: 'admin', col: 'read', value: true },
      { row: 'admin', col: 'write', value: true },
      { row: 'user', col: 'read', value: true },
      { row: 'user', col: 'write', value: false },
    ],
  });
  check('dt_get_cell reads a matrix cell',
    h.NAC.dt_get_cell('perm.matrix', 'user', 'write') === false,
    String(h.NAC.dt_get_cell('perm.matrix', 'user', 'write')));
  h.NAC.dt_set_cell('perm.matrix', 'user', 'write', true);
  check('dt_set_cell writes it',
    h.NAC.dt_get_cell('perm.matrix', 'user', 'write') === true,
    String(h.NAC.dt_get_cell('perm.matrix', 'user', 'write')));
  h.NAC.dt_discard('perm.matrix');
  check('dt_discard reverts a matrix cell',
    h.NAC.dt_get_cell('perm.matrix', 'user', 'write') === false,
    String(h.NAC.dt_get_cell('perm.matrix', 'user', 'write')));

  h.NAC.dt_set_cell('perm.matrix', 'user', 'write', true);
  h.NAC.dt_commit('perm.matrix');
  h.NAC.dt_discard('perm.matrix');
  check('a committed matrix cell survives a later discard',
    h.NAC.dt_get_cell('perm.matrix', 'user', 'write') === true,
    String(h.NAC.dt_get_cell('perm.matrix', 'user', 'write')));

  /* A cell outside the declared axes is not a cell. */
  check('dt_get_cell on an undeclared pair returns undefined, not a guess',
    h.NAC.dt_get_cell('perm.matrix', 'nobody', 'read') === undefined,
    String(h.NAC.dt_get_cell('perm.matrix', 'nobody', 'read')));
  check('dt_set_cell refuses a row outside the axis, by name',
    h.NAC.dt_set_cell('perm.matrix', 'nobody', 'read', true).error === 'row_not_in_axis',
    JSON.stringify(h.NAC.dt_set_cell('perm.matrix', 'nobody', 'read', true)));
  check('dt_set_cell refuses a column outside the axis, by name',
    h.NAC.dt_set_cell('perm.matrix', 'admin', 'nothing', true).error === 'col_not_in_axis',
    JSON.stringify(h.NAC.dt_set_cell('perm.matrix', 'admin', 'nothing', true)));
  /* And the collection/matrix verbs do not cross over: using the
     wrong one is answered by name instead of half-working. */
  check('dt_set_cell on a collection points at dt_edit_cell instead',
    (() => {
      const c = freshTable();
      return c.NAC.dt_set_cell('inv.lines', 'A-1', 'qty', 9).error === 'use_dt_edit_cell_for_collection';
    })());
}

/* ==================================================================
   Registration refuses what it says it refuses. These guards existed
   and nothing exercised them, so "it throws" was unverified.
   ================================================================== */
{
  const h = loadRuntime({ extensions: true, tree: [] });
  const cases = [
    ['a non-object spec', () => h.NAC.registerDataTable('nope')],
    ['a spec with no table_id', () => h.NAC.registerDataTable({ subkind: 'collection' })],
    ['an invalid subkind', () => h.NAC.registerDataTable({ table_id: 't1', subkind: 'nonsense' })],
    ['a matrix with no axes', () => h.NAC.registerDataTable({ table_id: 't2', subkind: 'matrix' })],
    ['a collection with no columns', () => h.NAC.registerDataTable({ table_id: 't3', subkind: 'collection', row_id_field: 'id' })],
    ['a collection with no row_id_field', () => h.NAC.registerDataTable({ table_id: 't4', subkind: 'collection', columns: [{ key: 'a' }] })],
  ];
  for (const [label, fn] of cases) {
    let threw = false;
    try { fn(); } catch (e) { threw = true; }
    check('registerDataTable refuses ' + label, threw, 'accepted silently');
  }

  /* And a duplicate id, which is the one that would silently replace
     a live table. */
  h.NAC.registerDataTable({ table_id: 'dup', subkind: 'collection', row_id_field: 'id', columns: [{ key: 'id' }] });
  let dupThrew = false;
  try {
    h.NAC.registerDataTable({ table_id: 'dup', subkind: 'collection', row_id_field: 'id', columns: [{ key: 'id' }] });
  } catch (e) { dupThrew = true; }
  check('registerDataTable refuses a table_id that is already registered', dupThrew);

  /* The positive control: a well-formed spec is accepted. */
  let ok = true;
  try {
    h.NAC.registerDataTable({ table_id: 'fine', subkind: 'collection', row_id_field: 'id', columns: [{ key: 'id' }] });
  } catch (e) { ok = false; }
  check('control -- a well-formed spec is still accepted', ok);
}

/* ==================================================================
   An unknown table is answered, not crashed into. An agent working
   from a stale snapshot will do this.
   ================================================================== */
{
  const h = loadRuntime({ extensions: true, tree: [] });
  const res = h.NAC.dt_commit('does.not.exist');
  check('dt_commit on an unregistered table reports a reason',
    res && res.ok === false && res.error === 'table_not_registered', JSON.stringify(res));
  let threw = false;
  try { h.NAC.dt_discard('does.not.exist'); } catch (e) { threw = true; }
  check('dt_discard on an unregistered table does not throw', !threw);
  check('dt_state on an unregistered table does not throw',
    (() => { try { h.NAC.dt_state('does.not.exist'); return true; } catch (e) { return false; } })());
}

console.log('');
if (failures === 0) console.log('DATA-TABLE PASS');
else console.error('DATA-TABLE FAIL (' + failures + ')');
process.exit(failures === 0 ? 0 : 1);
