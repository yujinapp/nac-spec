/*
 * smoke-live-landing.mjs -- the no-browser half of the post-deploy smoke
 * check for the landing page.
 *
 * It answers one question: did the host receive and serve THIS tree?
 * Every expectation is DERIVED from the repository being deployed -- the
 * version, the version badge, the SRI tags, the immutable runtime path,
 * the ids the limits section declares, the two licenses it names, and
 * the link back to Urazuke. Nothing is typed in here.
 *
 * Why it exists. The deploy workflow used to inline these assertions as
 * grep literals, including the exact markup
 *     <h2>What NAC3 does not cover</h2>
 * The landing rewrite reworded that heading and moved it behind
 * data-i18n, so the step would have rsynced the whole tree and THEN gone
 * red, on a deploy that was otherwise correct. That is the N-17 shape --
 * a consumer holding a hand-typed copy of something it does not own --
 * applied to the deploy gate itself. A literal inside YAML also cannot
 * be tested, which is why nobody noticed; this file can be, and
 * --selftest proves it goes red on each regression it claims to guard.
 *
 * A derived expectation brings its own failure mode: derive nothing,
 * assert nothing, pass. Every derivation below is floored, and an empty
 * one is a refusal rather than a green.
 *
 * Run:
 *   node scripts/smoke-live-landing.mjs --base https://yujin.app/nac-spec/
 *   node scripts/smoke-live-landing.mjs            (serves this repository)
 *   node scripts/smoke-live-landing.mjs --selftest (the red cases)
 *
 * --base is an argument and not only an env var on purpose: the env-var
 * form does not reach the process on cmd.exe, and a check that silently
 * falls back to the local copy reports green about the repository while
 * the operator believes it measured the site. A receipt that names the
 * wrong subject is worse than no receipt. Same lesson, same shape, as
 * e2e/landing-limits-check.mjs.
 *
 * ASCII-only.
 */
import { readFileSync, existsSync, statSync, appendFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROBE_HEADERS, looksLikeBotChallenge } from './probe-identity.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let ANNOTATE = !!process.env.GITHUB_ACTIONS;
/* Set when the page could not be READ but the bytes it pins were
   verified anyway. Not a pass and not a refusal: a third verdict,
   which is the only honest one available when a host challenges the
   prober. Reset per attempt. */
let PARTIAL = null;

/* The floors. A derivation that comes back under its floor is a broken
   tree, not a passing check. */
const MIN_LIMIT_IDS = 13; /* 8 limits + the section + 4 nature/license anchors */
const MIN_SRI_TAGS = 3;   /* runtime, extensions, chat client */

function annotate(msg) {
  if (ANNOTATE) console.log('::error::' + msg);
}

/* ---------- derive what the server is supposed to be serving ---------- */
function derive(indexHtmlOverride) {
  const html = indexHtmlOverride !== undefined
    ? indexHtmlOverride
    : readFileSync(join(ROOT, 'index.html'), 'utf8');
  const receipt = JSON.parse(readFileSync(join(ROOT, 'js', 'integrity.json'), 'utf8'));
  const problems = [];

  const title = (html.match(/<title[^>]*>([^<]+)<\/title>/) || [])[1];
  if (!title) problems.push('index.html declares no <title> to assert');

  /* The version badge is the human-visible claim about which release
     this is. Taken verbatim from the page rather than reassembled here,
     so a reworded channel travels on its own. */
  const badge = (html.match(/class="vbadge"[^>]*>\s*<span[^>]*>([^<]+)<\/span>/) || [])[1];
  if (!badge) {
    problems.push('index.html paints no version badge (.vbadge > span) to assert');
  } else if (!badge.includes(receipt.version)) {
    problems.push('the version badge "' + badge + '" does not name the version being shipped ('
      + receipt.version + ')');
  }

  /* Every script that ships with an integrity attribute, src and hash
     together: the pair is what the browser enforces, so the pair is what
     the host has to be serving. */
  const sri = [];
  const tagRe = /<script\b[^>]*\bsrc="([^"]+)"[^>]*\bintegrity="(sha384-[^"]+)"[^>]*>/g;
  for (let m; (m = tagRe.exec(html)) !== null;) sri.push({ src: m[1], integrity: m[2] });
  if (sri.length < MIN_SRI_TAGS) {
    problems.push('index.html carries ' + sri.length
      + ' SRI-pinned script tags, expected at least ' + MIN_SRI_TAGS);
  }

  /* The limits section, by the ids it DECLARES. The owner approved those
     limits as addressable data and not only as prose (D-04 / N-09), and
     an id is the one part of the section that survives a rewording and
     reads identically in all ten locales -- which is exactly what the
     old literal heading check could not say.
     Collected, and later asserted, as the data-nac-id ATTRIBUTE rather
     than as a bare substring. The bare form looked equivalent and was
     not: every one of these ids is also named in the page's own manifest
     block and in a narration string, so a host that stripped the markup
     and left the script behind satisfied it. The first run of --selftest
     caught that, which is the only reason it is written this way. */
  const idAttr = (id) => 'data-nac-id="' + id + '"';
  const ids = [...new Set(
    [...html.matchAll(
      /data-nac-id="(nac_landing\.(?:section\.limits|limits?\.[a-z0-9_]+))"/g)]
      .map((m) => m[1]),
  )].sort();
  if (ids.length < MIN_LIMIT_IDS) {
    problems.push('index.html declares ' + ids.length + ' limits-section ids, expected at least '
      + MIN_LIMIT_IDS + ' (an empty or thinned derivation is a refusal, not a pass)');
  }

  /* The licenses are the owner's criterion for items 3 and 4 of the
     verification block: the page names its own license and the method's,
     next to each other. Read the link texts instead of retyping them. */
  const licenses = [];
  const licRe = /<a\b[^>]*data-nac-id="nac_landing\.limits\.(?:license_nac3|urazuke)"[^>]*>([^<]+)<\/a>/g;
  for (let m; (m = licRe.exec(html)) !== null;) licenses.push(m[1].trim());
  if (licenses.length < 2) {
    problems.push('index.html names ' + licenses.length
      + ' of the 2 licenses in the limits section');
  }

  /* The link back to the method, read off the footer anchor that owns it. */
  const urazuke = (html.match(
    /<a\b[^>]*href="([^"]+)"[^>]*data-nac-id="nac_landing\.footer\.urazuke"/) || [])[1];
  if (!urazuke) problems.push('index.html has no footer link back to Urazuke to assert (N-15)');

  return {
    version: receipt.version,
    immutable: receipt.immutable_path,
    title,
    badge,
    sri,
    ids,
    idAttr,
    licenses,
    urazuke,
    problems,
  };
}

/* The identity these probes carry, and the shape of a challenge, live
   in ONE producer because the other post-upload step reads the same
   host: scripts/probe-identity.mjs explains what was measured and
   why. Two copies of this decision would drift the first time a host
   rule changes. */
/* WHAT IS STILL VERIFIABLE WHEN THE PAGE CANNOT BE READ
   (measured 2026-11-27, deploy run 46048911618). The browser identity
   did NOT pass the challenge -- six attempts, six nonces -- so the
   hypothesis of the previous commit is refuted: the challenge is not
   about the user agent. But the same six attempts each printed
   "OK the immutable runtime path is being served HTTP 200": the host
   challenges the HTML document and serves the .js assets normally.

   So there is a real verification left, and it is not a weak one: the
   three script URLs this tree PINS in index.html are fetched and
   hashed, and their sha384 has to equal the integrity attribute the
   page declares. That answers "is the host serving this runtime, byte
   for byte" from outside, which is most of what the smoke was for.

   What it does NOT answer, and what the verdict therefore must say
   out loud: whether the page itself carries the version badge, the
   fifteen limits ids, the two licences and the link back to the
   method. Those live in the HTML, and the HTML is what was withheld.
   A green that quietly covered less than it used to would be the
   worst outcome of the three. PND-154. */
async function verifyPinnedBytes(root, expect, log) {
  const failures = [];
  const withheld = [];
  const verified = [];
  for (const tag of expect.sri) {
    try {
      const res = await fetch(root + tag.src, { redirect: 'follow', headers: PROBE_HEADERS });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      const got = 'sha384-' + createHash('sha384').update(buf).digest('base64');
      if (got === tag.integrity) {
        verified.push(tag.src);
        log('      OK   the host serves ' + tag.src
          + ' with the bytes this tree pins  (' + buf.length + ' bytes, ' + got.slice(0, 20) + '...)');
        continue;
      }
      /* WITHHELD IS NOT DIVERGENT, and this fallback is the second
         consumer that had to learn it (deploy run 46084830967,
         2026-11-27 23:57 UTC). The hypothesis this fallback was built
         on -- "the host challenges the HTML document and serves the
         .js assets normally", measured true at 18:21 -- was false six
         hours later: all three pinned URLs came back as ~7.2 KB
         interstitials, a DIFFERENT size on each of the six attempts,
         which is the signature of a generated body and not of a file.
         The code hashed those and refused with "the host serves X
         with DIFFERENT bytes than this tree pins" -- a claim about
         the site, made over a body that was never the file, while the
         site was serving the right one (measured from a laptop two
         minutes later: byte-identical). The producer says it in one
         line, and this was the place not honouring it: a challenge is
         "could not verify", never "the wrong tree". PND-157. */
      const treeBytes = (() => {
        try { return statSync(join(ROOT, tag.src)).size; } catch (e) { return null; }
      })();
      if (looksLikeBotChallenge(buf.toString('utf8'), res.headers.get('last-modified'), 20000)) {
        withheld.push(tag.src);
        log('      ---- the host WITHHELD ' + tag.src + ' as well: ' + buf.length
          + ' bytes with a per-request nonce and no last-modified, where this tree has '
          + (treeBytes === null ? 'another file' : treeBytes + ' bytes')
          + '. Nothing was read, so nothing is claimed about it.');
        continue;
      }
      log('      FAIL the host serves ' + tag.src
        + ' with the bytes this tree pins  (' + buf.length + ' bytes, ' + got.slice(0, 20) + '...)');
      failures.push('the host serves ' + tag.src + ' with DIFFERENT bytes than this tree pins:'
        + ' expected ' + tag.integrity.slice(0, 24) + '... got ' + got.slice(0, 24) + '...');
    } catch (err) {
      log('      FAIL ' + 'the host serves ' + tag.src + ' -- ' + err.message);
      failures.push('the host did not serve ' + tag.src + ': ' + err.message);
    }
  }
  return { failures, withheld, verified };
}

/* ---------- assert it against a base URL ---------- */
async function verify(base, expect, log) {
  const failures = [];
  const root = base.endsWith('/') ? base : base + '/';
  const pass = (name, ok, detail) => {
    log((ok ? 'OK    ' : 'FAIL  ') + name + (detail ? '  ' + detail : ''));
    if (!ok) {
      const line = name + (detail ? ': ' + detail : '');
      failures.push(line);
      annotate(line);
    }
  };

  for (const p of expect.problems) pass('the tree being deployed is assertable', false, p);

  let body = '';
  let served = null;
  try {
    const res = await fetch(root, { redirect: 'follow', headers: PROBE_HEADERS });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    body = await res.text();
    served = {
      status: res.status,
      type: res.headers.get('content-type') || '(none)',
      encoding: res.headers.get('content-encoding') || '(none)',
      modified: res.headers.get('last-modified') || '(none)',
    };
  } catch (err) {
    pass('the landing page responds', false, root + ' -- ' + err.message);
    return failures;
  }
  pass('the landing page responds', true, root + ' (' + body.length + ' bytes)');

  /* WHAT THE HOST ACTUALLY SERVED, when it is not this page
     (measured 2026-11-27, deploy run 46045769304). That run refused
     ten assertions over a body of 7205 bytes -- and then 7236 on the
     next attempt -- while the site was, and still is, serving the
     real 111944-byte page: the same command from a laptop passed all
     thirteen minutes later. So the upload was fine and the host
     answered 200 with something else for about half a minute.
     WHAT that something was is unknowable now, and that is the
     defect being fixed here: the refusal printed the title it
     expected and never one byte of what it got, so the only thing
     left to do with it was guess. A verifier that cannot say what it
     saw turns a transient into a mystery, and a mystery into a lock
     people re-run until it passes. */
  if (!body.includes(expect.title)) {
    const sample = body.replace(/\s+/g, ' ').trim().slice(0, 200);
    log('      WHAT WAS SERVED: HTTP ' + served.status + ', ' + served.type
      + ', content-encoding ' + served.encoding + ', last-modified ' + served.modified);
    log('      FIRST 200 CHARS: ' + sample);
    /* A CHALLENGE IS NOT A STALE COPY, and the difference decides what
       to do next: waiting fixes a cache and never fixes a challenge. */
    const challenge = looksLikeBotChallenge(body, served.modified);
    if (challenge) {
      log('      THIS IS A BOT CHALLENGE, not a stale copy: a generated interstitial with a'
        + ' per-request nonce and no last-modified. Waiting longer will never pass it.');
      log('      The HTML was withheld. Verifying the bytes the page PINS instead:');
      const pinned = await verifyPinnedBytes(root, expect, log);
      if (pinned.failures.length) {
        for (const f of pinned.failures) { failures.push(f); annotate(f); }
        return failures;
      }
      /* NOTHING READABLE AT ALL -- the state of run 46084830967. Zero
         bytes verified and zero contradicted, which is neither a pass
         nor a refusal. Saying it out loud is the whole fix: a refusal
         here is a red on every push over a host rule nobody in this
         tree controls, and it blocked a delivery whose site was
         correct; a green here would be a check that quietly stopped
         checking. What remains verifiable, and from where, is named. */
      if (!pinned.verified.length) {
        PARTIAL = 'the host answered the HTML with a bot challenge AND withheld all '
          + expect.sri.length + ' script URLs the page pins, so NOTHING was read from this'
          + ' vantage: zero bytes verified, zero contradicted. This is not evidence that the'
          + ' host serves this tree, and not evidence that it does not. What landed on the'
          + ' server is what the upload step before this one reports; what a visitor receives'
          + ' can only be read from an address this host does not challenge -- the same'
          + ' command, from one: node scripts/smoke-live-landing.mjs --base ' + root;
        return failures;
      }
      PARTIAL = 'the host answered the HTML with a bot challenge, so the page itself could not be read. The '
        + pinned.verified.length + ' of ' + expect.sri.length + ' script URLs it pins that the host did serve'
        + ' were fetched and hashed instead, and every one matches this tree byte for byte'
        + (pinned.withheld.length ? ' (withheld as well: ' + pinned.withheld.join(', ') + ')' : '')
        + '. NOT verified, because it lives in the HTML: the version badge, the ' + expect.ids.length
        + ' limits ids, the two licences and the link back to the method.';
      return failures;
    }
    failures.push('the host served ' + body.length + ' bytes that are not this page'
      + ' (' + served.type + '): ' + sample.slice(0, 120));
  }

  pass('the served page is this page', body.includes(expect.title),
    JSON.stringify(expect.title));

  pass('the served page announces the version being shipped',
    body.includes(expect.badge), JSON.stringify(expect.badge));

  for (const tag of expect.sri) {
    pass('the served page pins ' + tag.src,
      body.includes('src="' + tag.src + '"') && body.includes('integrity="' + tag.integrity + '"'),
      tag.integrity.slice(0, 20) + '...');
  }

  pass('the served page offers the immutable runtime path',
    body.includes(expect.immutable), expect.immutable);

  try {
    const res = await fetch(root + expect.immutable, { redirect: 'follow', headers: PROBE_HEADERS });
    pass('the immutable runtime path is being served', res.ok, 'HTTP ' + res.status);
    if (res.body) await res.arrayBuffer();
  } catch (err) {
    pass('the immutable runtime path is being served', false, err.message);
  }

  const missing = expect.ids.filter((id) => !body.includes(expect.idAttr(id)));
  pass('the served page declares all ' + expect.ids.length + ' limits-section ids',
    missing.length === 0, missing.length ? 'missing: ' + missing.join(', ') : '');

  for (const lic of expect.licenses) {
    pass('the served page names the license ' + JSON.stringify(lic), body.includes(lic));
  }

  pass('the served page links back to the method',
    body.includes(expect.urazuke), expect.urazuke);

  return failures;
}

/* ---------- a local server over the tree, with an in-memory overlay so
              the red cases need no copy of the repository ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function serve(overlay = {}) {
  const server = createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath.endsWith('/')) urlPath += 'index.html';
    const key = urlPath.replace(/^\/+/, '');
    if (Object.prototype.hasOwnProperty.call(overlay, key)) {
      const v = overlay[key];
      if (v === null) {
        res.writeHead(404, { 'content-type': 'text/plain' });
        res.end('gone');
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[extname(key)] || 'application/octet-stream' });
      res.end(v);
      return;
    }
    const file = join(ROOT, key);
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({
    server,
    base: 'http://127.0.0.1:' + server.address().port + '/',
  })));
}

/* ---------- the red cases ---------- */
async function selftest() {
  /* The red cases ARE refusals, so they must not reach the workflow log
     as ::error:: annotations. Letting them through made the first green
     deploy of this check read as a run with eleven errors in it, which
     is how a reader learns to ignore errors. Same mistake the retry
     path was already written to avoid, in the one place it was not. */
  ANNOTATE = false;
  const quiet = () => {};
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const receipt = JSON.parse(readFileSync(join(ROOT, 'js', 'integrity.json'), 'utf8'));
  const pristine = derive();
  const results = [];

  const run = async (label, expectRed, overlay, expectation) => {
    const { server, base } = await serve(overlay);
    let failures;
    try {
      failures = await verify(base, expectation || pristine, quiet);
    } finally {
      server.close();
    }
    const red = failures.length > 0;
    const good = expectRed ? red : !red;
    results.push({ label, good, red, failures });
    console.log((good ? (expectRed ? 'RED-OK   ' : 'GREEN-OK ') : 'BROKEN   ') + label
      + (red ? '  [' + failures.length + ' refusal(s): ' + failures[0] + ']' : ''));
  };

  await run('the committed tree, served as it will be deployed, passes', false, {});

  await run('a host that drops the limits section is refused', true, {
    'index.html': html.replace(/<section id="limits"[\s\S]*?<\/section>/, '<section></section>'),
  });

  await run('a host that drops one declared limit is refused', true, {
    'index.html': html.replace('data-nac-id="nac_landing.limit.shadow"', 'data-nac-id="x"'),
  });

  await run('a host still serving the previous version badge is refused', true, {
    'index.html': html.replace(/class="vbadge"([^>]*)>\s*<span([^>]*)>[^<]+<\/span>/,
      'class="vbadge"$1><span$2>v0.0.0 &middot; stable</span>'),
  });

  await run('a host that rewrites an SRI hash is refused', true, {
    'index.html': html.replace(/integrity="sha384-[^"]+"/,
      'integrity="sha384-' + 'A'.repeat(64) + '"'),
  });

  await run('a host that is not serving the immutable runtime path is refused', true, {
    [receipt.immutable_path]: null,
  });

  await run('a host that drops the method license is refused', true, {
    'index.html': html.replace(
      /(data-nac-id="nac_landing\.limits\.urazuke"[^>]*>)[^<]+/, '$1Urazuke'),
  });

  await run('a host that drops the link back to the method is refused', true, {
    'index.html': html.split(pristine.urazuke).join('https://example.invalid/'),
  });

  /* The shape the live deploy actually hit (run 46045769304): the
     host answers 200 with a page that is not this one at all -- a
     maintenance notice, a parking page, an error body. Two things
     have to happen, and only the first one used to: it is refused,
     AND the refusal carries what was served, so the next occurrence
     is diagnosable instead of a guess. */
  /* THE SHAPE THE LIVE DEPLOY HIT THREE TIMES (runs 46045769304,
     46047264966 and 46048911618): a nonced interstitial where the page
     should be. The verdict is NOT a refusal, and that is the whole
     point of these two cases. The host withholds the HTML and serves
     the .js assets, so the bytes the page pins are still verifiable
     from outside -- and they are, by hash. What cannot be read is
     reported as unread instead of as wrong.

     Case one: challenged HTML, honest bytes -> PARTIAL, no refusal.
     Case two: challenged HTML, tampered bytes -> refusal. If the
     second one ever stops refusing, the partial has become a way of
     not looking. */
  PARTIAL = null;
  await run('a host that challenges the HTML but serves the pinned bytes is not refused', false, {
    'index.html': '<!DOCTYPE html><html lang="en"><head><meta charset="utf8">'
      + '<script nonce="lKBza9zvxsDJedgE4thQAQ==">(function(){setTimeout(function(){'
      + 'location.reload();},2000);})();</script></head><body></body></html>',
  });
  {
    const said = typeof PARTIAL === 'string'
      && /bot challenge/.test(PARTIAL)
      && /matches this tree byte for byte/.test(PARTIAL)
      && /NOT verified/.test(PARTIAL);
    results.push({
      label: 'and the verdict is PARTIAL, naming the bytes verified and what went unread',
      good: said, red: !said, failures: said ? [] : [String(PARTIAL)],
    });
    console.log((said ? 'RED-OK   ' : 'BROKEN   ')
      + 'and the verdict is PARTIAL, naming the bytes verified and what went unread'
      + (said ? '' : '  [PARTIAL was ' + JSON.stringify(PARTIAL) + ']'));
  }

  PARTIAL = null;
  await run('a host that challenges the HTML AND serves other bytes IS refused', true, {
    'index.html': '<!DOCTYPE html><html lang="en"><head><meta charset="utf8">'
      + '<script nonce="lKBza9zvxsDJedgE4thQAQ==">(function(){setTimeout(function(){'
      + 'location.reload();},2000);})();</script></head><body></body></html>',
    [receipt.immutable_path]: '/* not the runtime this tree pins */',
  });
  {
    const r = results[results.length - 1];
    const named = r.failures.some((f) => /DIFFERENT bytes than this tree pins/.test(f));
    results.push({
      label: 'and the refusal names the file whose bytes differ, not the page it could not read',
      good: named, red: !named, failures: named ? [] : r.failures.slice(0, 1),
    });
    console.log((named ? 'RED-OK   ' : 'BROKEN   ')
      + 'and the refusal names the file whose bytes differ, not the page it could not read'
      + (named ? '' : '  [' + (r.failures[0] || 'no refusal at all') + ']'));
  }
  /* THE SHAPE THE DEPLOY HIT AT 23:57 (run 46084830967), which the
     two cases above cannot catch because they assume the assets are
     served: the host withheld the HTML AND all three pinned URLs.
     Nothing is readable, so the verdict must be neither a refusal nor
     a plain green -- and the case right after it is what keeps that
     from becoming a way of not looking: one readable asset with the
     wrong bytes still refuses. */
  PARTIAL = null;
  const CHALLENGE = '<!DOCTYPE html><html lang="en"><head><meta charset="utf8">'
    + '<script nonce="lKBza9zvxsDJedgE4thQAQ==">(function(){setTimeout(function(){'
    + 'location.reload();},2000);})();</script></head><body></body></html>';
  const allWithheld = { 'index.html': CHALLENGE };
  for (const tag of pristine.sri) allWithheld[tag.src] = CHALLENGE;
  await run('a host that withholds the HTML AND every pinned asset is not refused', false, allWithheld);
  {
    const said = typeof PARTIAL === 'string'
      && /NOTHING was read/.test(PARTIAL)
      && /zero bytes verified/.test(PARTIAL)
      && /smoke-live-landing[.]mjs --base/.test(PARTIAL);
    results.push({
      label: 'and the verdict says nothing was read, instead of claiming the bytes differ',
      good: said, red: !said, failures: said ? [] : [String(PARTIAL)],
    });
    console.log((said ? 'RED-OK   ' : 'BROKEN   ')
      + 'and the verdict says nothing was read, instead of claiming the bytes differ'
      + (said ? '' : '  [PARTIAL was ' + JSON.stringify(PARTIAL) + ']'));
  }

  PARTIAL = null;
  await run('a host that withholds the page and serves ONE asset with other bytes IS refused', true,
    { ...allWithheld, [receipt.immutable_path]: '/* not the runtime this tree pins */' });
  {
    const r = results[results.length - 1];
    const named = r.failures.some((f) => /DIFFERENT bytes than this tree pins/.test(f));
    results.push({
      label: 'and the refusal is about the asset that WAS read, not about the ones withheld',
      good: named, red: !named, failures: named ? [] : r.failures.slice(0, 1),
    });
    console.log((named ? 'RED-OK   ' : 'BROKEN   ')
      + 'and the refusal is about the asset that WAS read, not about the ones withheld'
      + (named ? '' : '  [' + (r.failures[0] || 'no refusal at all') + ']'));
  }

  PARTIAL = null;
  await run('a host serving a different page entirely is refused, and says what it served', true, {
    'index.html': '<!DOCTYPE html><html><head><title>Website temporarily unavailable</title>'
      + '</head><body><h1>This site is being updated</h1><p>Request id 7f3a9c21</p>'
      + '</body></html>',
  });
  {
    const r = results[results.length - 1];
    const named = r.failures.some((f) => /bytes that are not this page/.test(f)
      && /Website temporarily unavailable|being updated/.test(f));
    results.push({
      label: 'and the refusal quotes the body it got, not only the title it wanted',
      good: named, red: !named, failures: named ? [] : r.failures.slice(0, 1),
    });
    console.log((named ? 'RED-OK   ' : 'BROKEN   ')
      + 'and the refusal quotes the body it got, not only the title it wanted'
      + (named ? '' : '  [the refusal named nothing of what was served]'));
  }

  /* The trap a derived check brings with it: derive nothing, assert
     nothing, pass. Here the TREE is what is tampered with, not the host,
     so the refusal has to come out of derive() itself. */
  const blind = derive(html.replace(
    /nac_landing\.(section\.limits|limits?\.[a-z0-9_]+)/g, 'blinded.$1'));
  await run('a tree whose limits section declares no ids is refused, not passed over',
    true, {}, blind);

  /* And the behavioural guard for the line above, because a comment is
     not a lock: run this same selftest as a child with the CI variable
     set and assert that not one annotation comes out of a green run.
     The child skips this case, so there is no recursion. */
  if (!process.env.SMOKE_SELFTEST_CHILD) {
    let out = '';
    let childFailed = false;
    try {
      out = execFileSync(process.execPath, [process.argv[1], '--selftest'], {
        env: { ...process.env, GITHUB_ACTIONS: 'true', SMOKE_SELFTEST_CHILD: '1' },
        encoding: 'utf8',
      });
    } catch (err) {
      out = (err.stdout || '') + (err.stderr || '');
      childFailed = true;
    }
    const annotations = (out.match(/::error::/g) || []).length;
    const good = !childFailed && annotations === 0;
    results.push({ label: 'a green selftest annotates nothing in CI', good, red: false, failures: [] });
    console.log((good ? 'GREEN-OK ' : 'BROKEN   ')
      + 'a green selftest annotates nothing in CI'
      + (good ? '' : '  [' + annotations + ' annotation(s)'
        + (childFailed ? ', and the child run itself failed' : '') + ']'));
  }

  const broken = results.filter((r) => !r.good);
  console.log('');
  console.log((results.length - broken.length) + ' passed, ' + broken.length + ' failed');
  if (broken.length) {
    for (const b of broken) console.log('  BROKEN: ' + b.label);
    process.exit(1);
  }
  console.log('The live-landing smoke check refuses every regression it claims to guard.');
}

/* ---------- entry ---------- */
const argv = process.argv.slice(2);
const baseFlag = (() => {
  const i = argv.indexOf('--base');
  if (i >= 0 && argv[i + 1]) return argv[i + 1];
  const inline = argv.find((a) => a.startsWith('--base='));
  return inline ? inline.slice('--base='.length) : null;
})();

if (argv.includes('--selftest')) {
  await selftest();
} else {
  const expect = derive();
  let server = null;
  let base = baseFlag || process.env.N0_BASE || null;
  if (!base) {
    const local = await serve();
    server = local.server;
    base = local.base;
  }
  console.log('smoke-live-landing -- base: ' + base
    + (server ? ' (served from this repository)' : ' (external)'));
  console.log('version under test: ' + expect.version);

  /* A freshly uploaded tree can take a moment to come out the other side
     of the host cache, so the external form gets a few attempts. Only the
     last one annotates: a retry that later succeeds must not leave an
     ::error:: behind, or the run reads red while being green. */
  const retries = (() => {
    const i = argv.indexOf('--retries');
    if (i >= 0 && argv[i + 1]) return Math.max(1, parseInt(argv[i + 1], 10) || 1);
    return 1;
  })();
  /* The window, not a constant any more (deploy run 46045769304).
     Three attempts ten seconds apart is twenty seconds, and this
     host took longer than that to settle after an rsync at least
     once. The deploy declares its own window in the workflow; the
     default stays what it was so nothing else changes. */
  const waitMs = (() => {
    const i = argv.indexOf('--retry-wait');
    if (i >= 0 && argv[i + 1]) return Math.max(1000, parseInt(argv[i + 1], 10) || 10000);
    return 10000;
  })();

  let failures = [];
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const last = attempt === retries;
    ANNOTATE = ANNOTATE && last;
    PARTIAL = null;
    if (retries > 1) console.log('');
    if (retries > 1) console.log('attempt ' + attempt + ' of ' + retries);
    failures = await verify(base, expect, (l) => console.log(l));
    if (!failures.length) break;
    if (!last) {
      console.log(failures.length + ' assertion(s) failed, retrying in '
        + (waitMs / 1000) + 's in case the host is still serving a cached copy.');
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  if (server) server.close();
  console.log('');
  if (failures.length) {
    console.log(failures.length + ' assertion(s) failed.');
    process.exit(1);
  }
  /* THREE VERDICTS, not two. A partial is loud -- a CI warning and a
     sentence naming what went unchecked -- and it does not fail the
     deploy, because the alternative measured today is a red on every
     single push over a host rule nobody here controls, and a lock
     that is red on the normal path is a lock that gets ignored. The
     bytes were still verified; the page was not. */
  if (PARTIAL) {
    console.log('PARTIAL VERIFICATION -- ' + PARTIAL);
    if (process.env.GITHUB_ACTIONS) console.log('::warning::partial live verification: ' + PARTIAL);
    /* And in the run summary. A warning buried in a two-thousand-line
       log is not where anyone reads what was NOT verified, and this
       verdict exists to be read. */
    if (process.env.GITHUB_STEP_SUMMARY) {
      try {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY,
          '### Live smoke: PARTIAL VERIFICATION\n\n' + PARTIAL + '\n');
      } catch (e) {
        console.log('(the run summary could not be written: ' + e.message + ')');
      }
    }
  } else {
    console.log('The host is serving this tree.');
  }
}
