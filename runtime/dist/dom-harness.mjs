/**
 * dom-harness.mjs -- one DOM harness, with the three things the
 * eighteen hand-rolled ones did not have.
 *
 * WHY THIS EXISTS (TF-D11). Measured 2026-11-24: eighteen test
 * harnesses in this repository stub the DOM, each one written for the
 * suite it lives in, and NONE of them has `activeElement` or
 * `nextSibling`; the ones that implement `insertBefore` do it
 * differently from each other. That is not an aesthetic complaint, it
 * is why three verbs had zero coverage and could not get any:
 *
 *   context()   reads document.activeElement. With no harness that
 *               has one, the verb cannot be called at all.
 *   reorder()   moves a node among its siblings with insertBefore and
 *               reads nextSibling to know where it landed.
 *   drag_drop() moves a node between parents and -- the defect of
 *               TF-A01 -- removes an element from the host document.
 *               Proving it no longer does that needs a document that
 *               really holds nodes.
 *
 * So the gap was structural, not an oversight: those verbs were
 * untestable with the harnesses that existed.
 *
 * WHAT THIS IS NOT. It is not a migration. The eighteen existing
 * harnesses are untouched and their suites keep using them -- rewriting
 * working suites is exactly what the working agreement forbids. This is
 * additive: the NEW suites use it, and anything written later can.
 *
 * It is also deliberately NOT jsdom. The battery runs with no browser
 * and no dependency beyond node core, which is a property worth
 * keeping; this stubs the surface js/nac.js actually touches and
 * nothing else.
 *
 * ASCII-only.
 */

import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
/* The repository root. From runtime/src/ and from runtime/dist/ alike
   it is two levels up, which is why this file can be published by a
   copy with nothing substituted into it. It lived in runtime/test/lib/
   until 2026-11-27 and moved here when the third CLI mode made it a
   PUBLISHED source: runtime/test/lib/dom-harness.mjs is now a
   re-export, so every suite keeps the import it had. */
const ROOT = path.resolve(__dirname, '..', '..');

/* ------------------------------------------------------------------ */
/* selectors                                                           */
/* ------------------------------------------------------------------ */

/* The selector shapes js/nac.js uses: an attribute presence or value,
   a tag, a class, an id, and a comma-separated list of those. A
   selector this does NOT understand throws, rather than quietly
   matching nothing -- a harness that answers "no elements" to a
   selector it failed to parse makes a verb look broken when the test
   is. */
function parseSimple(sel) {
  const s = sel.trim();
  let m = /^\[([\w-]+)\]$/.exec(s);
  if (m) return (el) => el.getAttribute(m[1]) !== null;
  m = /^\[([\w-]+)=["']?([^"'\]]*)["']?\]$/.exec(s);
  if (m) return (el) => el.getAttribute(m[1]) === m[2];
  m = /^\[([\w-]+)\^=["']?([^"'\]]*)["']?\]$/.exec(s);
  if (m) return (el) => String(el.getAttribute(m[1]) || '').indexOf(m[2]) === 0;
  m = /^#([\w.-]+)$/.exec(s);
  if (m) return (el) => el.getAttribute('id') === m[1];
  m = /^\.([\w-]+)$/.exec(s);
  if (m) return (el) => el.classList.contains(m[1]);
  m = /^([a-zA-Z][\w-]*)$/.exec(s);
  if (m) return (el) => el.tagName === m[1].toUpperCase();
  m = /^\*$/.exec(s);
  if (m) return () => true;
  throw new Error('dom-harness: selector not supported: ' + JSON.stringify(sel)
    + ' -- add it here rather than letting it silently match nothing');
}

/* One compound term: tag plus any number of attribute / class / id
   qualifiers, e.g. button[data-nac-role="tab"].active */
function parseCompound(sel) {
  const parts = sel.trim().match(/(^[a-zA-Z][\w-]*|\*)|(\[[^\]]*\])|(\.[\w-]+)|(#[\w.-]+)/g);
  if (!parts || parts.length === 0) {
    throw new Error('dom-harness: cannot parse selector ' + JSON.stringify(sel));
  }
  const tests = parts.map(parseSimple);
  return (el) => tests.every((t) => t(el));
}

/* A comma list of compound terms. Descendant combinators are not
   supported and say so. */
function parseSelector(sel) {
  const groups = String(sel).split(',').map((g) => g.trim()).filter(Boolean);
  if (groups.length === 0) throw new Error('dom-harness: empty selector');
  for (const g of groups) {
    if (/\s/.test(g)) {
      throw new Error('dom-harness: descendant selectors are not supported: '
        + JSON.stringify(g) + ' -- the runtime does not use them on the paths'
        + ' these suites drive; if that changes, implement it here');
    }
  }
  const tests = groups.map(parseCompound);
  return (el) => tests.some((t) => t(el));
}

/* ------------------------------------------------------------------ */
/* nodes                                                               */
/* ------------------------------------------------------------------ */

class HEvent {
  constructor(type, init) {
    this.type = type;
    this.detail = (init || {}).detail;
    this.bubbles = !!(init || {}).bubbles;
    this.isTrusted = false;
    this.defaultPrevented = false;
    this.target = null;
    this.currentTarget = null;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this._stopped = true; }
}

/* A TEXT node. narrate()'s second precedence tier walks
   el.firstChild / n.nextSibling looking for nodeType === 3, so a
   harness whose nodes are all elements cannot exercise it -- the tier
   silently never matches and the verb looks like it skips to the
   third. Another instance of the structural gap TF-D11 describes: the
   test was impossible, not missing. */
class HText {
  constructor(doc, text) {
    Object.defineProperty(this, '_doc', { value: doc, enumerable: false, writable: true });
    this.nodeType = 3;
    this.nodeValue = String(text);
    this.parentNode = null;
    this.children = [];
  }
  get textContent() { return this.nodeValue; }
  set textContent(v) { this.nodeValue = String(v); }
  get nextSibling() {
    if (!this.parentNode) return null;
    const sibs = this.parentNode.children;
    const i = sibs.indexOf(this);
    return i >= 0 && i + 1 < sibs.length ? sibs[i + 1] : null;
  }
  getAttribute() { return null; }
  contains(c) { return c === this; }
}

class HNode {
  constructor(doc, tag) {
    /* NON-ENUMERABLE on purpose. A real DOM element has no own
       enumerable properties, so JSON.stringify(element) is '{}'. With
       _doc enumerable, a harness node is a CYCLE -- and code that
       stringifies a state value threw here while it would not have in
       a browser. A harness must not be harder to serialise than the
       thing it stands in for. (It did find a real defect on the way:
       expect() stringified the value in its timeout path with no
       guard. That is fixed in js/nac.js, and this is still the right
       shape for the harness.) */
    Object.defineProperty(this, '_doc', { value: doc, enumerable: false, writable: true });
    this.tagName = String(tag || 'DIV').toUpperCase();
    this._attrs = Object.create(null);
    this._listeners = Object.create(null);
    this.children = [];
    this.parentNode = null;
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.type = '';
    this.style = {
      _p: Object.create(null),
      setProperty(k, v) { this._p[k] = v; },
      removeProperty(k) { delete this._p[k]; },
      getPropertyValue(k) { return this._p[k] || ''; },
    };
    this.classList = {
      _s: new Set(),
      add(...v) { v.forEach((x) => this._s.add(x)); },
      remove(...v) { v.forEach((x) => this._s.delete(x)); },
      contains(v) { return this._s.has(v); },
      toggle(v) { if (this._s.has(v)) { this._s.delete(v); return false; } this._s.add(v); return true; },
    };
    /* The runtime reads offsetParent to decide whether an element is
       laid out. A detached node has none; an attached one reports its
       parent, which is what a browser does for anything not fixed or
       hidden. */
    this._hidden = false;
    /* nodeType, because the visibility predicate checks it and a node
       without one is not an element as far as the runtime is
       concerned. The first version of this harness omitted it, and
       every element came back visible: false -- which made a correct
       runtime look broken. A harness that is missing a property the
       runtime reads does not produce a smaller test, it produces a
       wrong one. */
    this.nodeType = 1;
  }

  /* A layout box. 10x10 when laid out, 0x0 when hidden -- the runtime
     reads width and height to tell a position:fixed element (no
     offsetParent, real box) from a collapsed one. */
  getBoundingClientRect() {
    const size = this._hidden ? 0 : 10;
    return { x: 0, y: 0, top: 0, left: 0, right: size, bottom: size, width: size, height: size };
  }

  /* textContent reads THROUGH the children, and writing it replaces
     them with a single text node -- which is what a browser does, and
     what makes el.firstChild.nodeType === 3 true for a node built with
     { text: 'x' }. Holding it as a plain string instead would make the
     two views of the same content disagree, which is the class of
     harness bug this file has already produced twice. */
  get textContent() {
    let out = '';
    for (const c of this.children) out += (c.nodeType === 3 ? c.nodeValue : c.textContent);
    return out;
  }
  set textContent(v) {
    this.children = [];
    if (String(v).length) this.appendChild(new HText(this._doc, v));
  }

  get ownerDocument() { return this._doc; }
  get parentElement() { return this.parentNode; }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }

  /* THE TWO THE OTHER HARNESSES DID NOT HAVE. */
  get nextSibling() {
    if (!this.parentNode) return null;
    const sibs = this.parentNode.children;
    const i = sibs.indexOf(this);
    return i >= 0 && i + 1 < sibs.length ? sibs[i + 1] : null;
  }
  get previousSibling() {
    if (!this.parentNode) return null;
    const sibs = this.parentNode.children;
    const i = sibs.indexOf(this);
    return i > 0 ? sibs[i - 1] : null;
  }
  get nextElementSibling() { return this.nextSibling; }
  get previousElementSibling() { return this.previousSibling; }

  get offsetParent() {
    if (this._hidden) return null;
    return this.parentNode || null;
  }

  getAttribute(n) {
    /* class and classList are ONE thing. They were two here at first,
       so a node built with { class: 'x' } did not match '.x' and a
       selector silently found nothing -- which made a runtime fix look
       broken when the harness was. */
    if (n === 'class') return [...this.classList._s].join(' ') || null;
    return n in this._attrs ? this._attrs[n] : null;
  }
  setAttribute(n, v) {
    if (n === 'class') {
      this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean));
      return;
    }
    this._attrs[n] = String(v);
  }
  hasAttribute(n) {
    if (n === 'class') return this.classList._s.size > 0;
    return n in this._attrs;
  }
  removeAttribute(n) {
    if (n === 'class') { this.classList._s = new Set(); return; }
    delete this._attrs[n];
  }
  get attributes() {
    const out = Object.keys(this._attrs).map((name) => ({ name, value: this._attrs[name] }));
    if (this.classList._s.size) out.push({ name: 'class', value: [...this.classList._s].join(' ') });
    return out;
  }

  appendChild(c) {
    if (c.parentNode) c.parentNode.removeChild(c);
    c.parentNode = this;
    this.children.push(c);
    return c;
  }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i < 0) throw new Error('dom-harness: removeChild of a node that is not a child');
    this.children.splice(i, 1);
    c.parentNode = null;
    return c;
  }
  /* ONE implementation, with the null case a browser has: a null
     reference appends. The harnesses that had this at all disagreed
     about exactly that. */
  insertBefore(node, ref) {
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    if (ref == null) { this.children.push(node); return node; }
    const i = this.children.indexOf(ref);
    if (i < 0) throw new Error('dom-harness: insertBefore reference is not a child');
    this.children.splice(i, 0, node);
    return node;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }

  contains(c) {
    if (c === this) return true;
    return this.children.some((x) => x.contains(c));
  }
  matches(sel) { return parseSelector(sel)(this); }
  closest(sel) {
    const test = parseSelector(sel);
    let n = this;
    while (n) { if (test(n)) return n; n = n.parentNode; }
    return null;
  }
  querySelectorAll(sel) {
    const test = parseSelector(sel);
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (c.nodeType === 3) continue;          /* text is not an element */
        if (test(c)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }

  addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }
  removeEventListener(t, fn) {
    if (!this._listeners[t]) return;
    this._listeners[t] = this._listeners[t].filter((f) => f !== fn);
  }
  dispatchEvent(ev) {
    ev.target = ev.target || this;
    let n = this;
    while (n) {
      ev.currentTarget = n;
      for (const fn of (n._listeners[ev.type] || []).slice()) {
        fn.call(n, ev);
        if (ev._stopped) return !ev.defaultPrevented;
      }
      if (!ev.bubbles) break;
      n = n.parentNode;
    }
    /* A bubbling event reaches the document, which is where the
       protocol's contract events are listened for. */
    if (ev.bubbles && this._doc) this._doc._fire(ev, false);
    return !ev.defaultPrevented;
  }

  focus() { if (this._doc) this._doc.activeElement = this; }
  blur() { if (this._doc && this._doc.activeElement === this) this._doc.activeElement = this._doc.body; }
  click() {
    const ev = new HEvent('click', { bubbles: true });
    ev.isTrusted = false;
    this.dispatchEvent(ev);
  }
}

class HDocument {
  constructor() {
    this.readyState = 'complete';
    this._listeners = Object.create(null);
    this.documentElement = new HNode(this, 'html');
    this.body = new HNode(this, 'body');
    this.head = new HNode(this, 'head');
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    /* THE ONE NO OTHER HARNESS HAD. A browser points it at the body
       when nothing is focused, which is what context() has to be able
       to read without special-casing null. */
    this.activeElement = this.body;
  }
  createElement(tag) { return new HNode(this, tag); }
  createTextNode(text) { return new HText(this, text); }
  querySelectorAll(sel) { return this.documentElement.querySelectorAll(sel); }
  querySelector(sel) { return this.documentElement.querySelector(sel); }
  getElementById(id) { return this.querySelector('[id="' + id + '"]'); }
  addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }
  removeEventListener(t, fn) {
    if (!this._listeners[t]) return;
    this._listeners[t] = this._listeners[t].filter((f) => f !== fn);
  }
  _fire(ev, setTarget) {
    if (setTarget) ev.target = ev.target || this;
    ev.currentTarget = this;
    for (const fn of (this._listeners[ev.type] || []).slice()) fn.call(this, ev);
    return !ev.defaultPrevented;
  }
  dispatchEvent(ev) { return this._fire(ev, true); }
}

/* ------------------------------------------------------------------ */
/* building a tree, and loading the runtime over it                    */
/* ------------------------------------------------------------------ */

/* A tiny declarative tree builder, so a suite describes the page it
   needs instead of assembling nodes by hand:
     el('ul', { 'data-nac-id': 'x', 'data-nac-role': 'drop-target' }, [ ... ])
   Returns a factory because each test wants its own fresh tree. */
export function el(tag, attrs, kids) {
  return (doc) => {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'text') n.textContent = String(v);
      else if (k === 'value') n.value = String(v);
      else if (k === 'hidden') n._hidden = !!v;
      else if (k === 'type') { n.type = String(v); n.setAttribute('type', String(v)); }
      else n.setAttribute(k, String(v));
    }
    for (const kid of (kids || [])) n.appendChild(kid(doc));
    return n;
  };
}

/* Load the runtime source in a sandbox over a document built from the
   given factories, and hand back everything a suite needs to drive it.
   `mutate` plants a defect in the bytes IN MEMORY -- never on disk --
   which is how a suite proves its lock goes red on the real
   regression instead of asserting a green it was handed. Same idea as
   scripts/fixture-dom.mjs, which does it for validate_global. */
export function loadRuntime(opts) {
  const o = opts || {};
  /* `runtimeSource`, 2026-11-27 (PLAN_LUNES): WHERE to read the runtime
     from. The battery reads js/nac.js, which is the authoritative
     source and the only thing worth testing in a checkout. The CLI
     harness mode has to work from an INSTALLED package, where js/ is
     not published and the runtime is dist/nac.cjs -- so it passes the
     path instead of this module guessing. Additive: every existing
     caller gets the same file it got before. */
  const srcPath = o.runtimeSource || path.join(ROOT, 'js', 'nac.js');
  let src = fs.readFileSync(srcPath, 'utf8');
  if (o.mutate) {
    const before = src;
    src = o.mutate(src);
    if (src === before) {
      throw new Error('the mutation matched nothing in js/nac.js: the lock would pass for the wrong reason');
    }
  }

  const document = new HDocument();
  for (const factory of (o.tree || [])) document.body.appendChild(factory(document));

  const events = [];
  const warnings = [];

  /* Every contract event the runtime emits, recorded in order. A suite
     asserting on a payload should not have to add its own listener. */
  const origFire = document._fire.bind(document);
  document._fire = (ev, setTarget) => { events.push({ type: ev.type, detail: ev.detail }); return origFire(ev, setTarget); };
  const origDispatch = document.dispatchEvent.bind(document);
  document.dispatchEvent = (ev) => { return origDispatch(ev); };

  const win = {
    document,
    CustomEvent: HEvent,
    Event: HEvent,
    setTimeout, clearTimeout, setInterval, clearInterval,
    queueMicrotask,
    Promise, Map, Set, WeakMap, JSON, Math, Date, Array, Object, String, Number, Boolean,
    RegExp, Error, TypeError, Symbol, Proxy, Reflect, isNaN, parseInt, parseFloat,
    performance: { now: () => Date.now() },
    /* WebCrypto, because sign_provenance / verify_provenance go
       through SubtleCrypto. Node has it; a harness without it makes
       those two verbs untestable rather than failing loudly, which is
       the shape of gap TF-D11 is about. */
    crypto: globalThis.crypto,
    TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, atob, btoa,
    navigator: { language: o.language || 'en-US', userAgent: 'nac3-dom-harness' },
    location: { href: o.href || 'http://localhost/nac3-harness', origin: 'http://localhost' },
    /* getComputedStyle, present on purpose: two definitions of
       "visible" in the runtime read it, one of them through
       ownerDocument.defaultView, and a harness without it cannot tell
       the two apart. */
    getComputedStyle(node) {
      return {
        opacity: node && node._hidden ? '0' : '1',
        display: node && node._hidden ? 'none' : 'block',
        visibility: node && node._hidden ? 'hidden' : 'visible',
        getPropertyValue(k) { return this[k] || ''; },
      };
    },
    requestAnimationFrame(fn) { return setTimeout(() => fn(Date.now()), 0); },
    cancelAnimationFrame(id) { clearTimeout(id); },
    matchMedia() { return { matches: false, addEventListener() {}, removeEventListener() {} }; },
    localStorage: {
      _m: new Map(),
      getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
      setItem(k, v) { this._m.set(k, String(v)); },
      removeItem(k) { this._m.delete(k); },
    },
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
  };
  win.window = win;
  win.globalThis = win;
  win.self = win;
  /* defaultView is what the second "visible" implementation reaches
     through. Present here so the suite can also REMOVE it and prove
     what happens in an environment that has none. */
  document.defaultView = win;

  const console_ = {
    log() {},
    info() {},
    warn(...a) { warnings.push(a.map(String).join(' ')); },
    error(...a) { warnings.push('ERROR ' + a.map(String).join(' ')); },
  };
  win.console = console_;

  /* 2.7.0 (SPEC sec 19) -- a sandbox with NO document at all. The
     headless profile cannot be tested honestly against a stub that
     answers "no elements": a stub IS a document, and the thing being
     exercised is the absence of one. Opt-in and additive -- every
     existing suite keeps the document it already has. A real screenless
     host has no MutationObserver either, so that goes too. */
  if (o.headless) {
    delete win.document;
    delete win.MutationObserver;
  }

  const ctx = vm.createContext(win);
  vm.runInContext(src, ctx, { filename: srcPath });

  /* The v2 extensions, on request. They install onto the same NAC
     export and carry the locale machinery (locale, registerCatalog,
     t, setAutoRTL) -- which TF-D06 measured at zero coverage, and
     which is where three of the list's defects live. `mutateExt`
     plants a defect in THEIR bytes, in memory, for the same reason
     `mutate` does for the runtime. */
  if (o.extensions) {
    /* Same reasoning as runtimeSource above: from a checkout the
       extensions are js/nac-v2-extensions.js, from an installed
       package they are a dist artefact, and the caller knows which. */
    let ext = fs.readFileSync(
      o.extensionsSource || path.join(ROOT, 'js', 'nac-v2-extensions.js'), 'utf8');
    if (o.mutateExt) {
      const before = ext;
      ext = o.mutateExt(ext);
      if (ext === before) {
        throw new Error('the extension mutation matched nothing: the lock would pass for the wrong reason');
      }
    }
    vm.runInContext(ext, ctx, { filename: 'js/nac-v2-extensions.js' });
  }

  const NAC = ctx.NAC || win.NAC;
  if (!NAC || typeof NAC.click !== 'function') {
    throw new Error('js/nac.js did not install a NAC export with click() in the harness sandbox');
  }

  return {
    NAC,
    document,
    window: win,
    events,
    warnings,
    /* Helpers suites keep needing. */
    byId: (id) => document.querySelector('[data-nac-id="' + id + '"]'),
    emit: (type, detail) => document._fire(new HEvent(type, { detail }), true),
    /* The order of children, by nac id: the only readable way to
       assert what reorder() and drag_drop() did. */
    orderOf: (containerId) => {
      const c = document.querySelector('[data-nac-id="' + containerId + '"]');
      if (!c) throw new Error('no container with data-nac-id=' + containerId);
      return c.children.map((n) => n.getAttribute('data-nac-id'));
    },
    eventsOfType: (type) => events.filter((e) => e.type === type),
  };
}

export { HNode, HText, HDocument, HEvent };
