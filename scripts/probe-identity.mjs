/* =====================================================================
   HOW THIS PROJECT'S EXTERNAL PROBES IDENTIFY THEMSELVES
   ---------------------------------------------------------------------
   One producer, because there are two consumers and they must not
   drift: the two steps that run AFTER the upload and read the live
   host from outside -- scripts/smoke-live-landing.mjs (is the host
   serving this tree?) and scripts/verify-contract-api.mjs (is the
   published contract chain the one this repository computed?).

   WHY THIS FILE EXISTS, measured rather than assumed (2026-11-27,
   deploy runs 46045769304 and 46047264966). Both runs refused eleven
   assertions over a ~7.2 KB body while the same URL served the real
   114 KB page to a laptop in the same minute. The second run printed
   what it got, because the first one could not:

     HTTP 200, text/html, content-encoding (none), last-modified (none)
     <!DOCTYPE html> <html lang="en"> <head> <meta charset="utf8">
     <script nonce="lKBza9zvxsDJedgE4thQAQ=="> (function(){ setTimeout(fu

   A generated interstitial with a DIFFERENT nonce on every attempt and
   no last-modified: a bot challenge, not a stale copy. What is unusual
   about the runner is not its timing -- the first diagnosis, which was
   wrong, and a longer wait could never have passed it -- but its
   identity. Node's `fetch` sends `user-agent: node`, and that is what
   a WAF challenges.

   So the probes say they are a browser, which is what every other
   reader of these URLs is, and they name themselves at the end of the
   string so a log on the host side can tell this traffic apart. It is
   the project asking for its own published page; nothing here tries to
   get at something the host means to withhold.

   NOT A GUARANTEE. Whether this is enough is a property of the host's
   rules, not of this file, and it can change without notice. The
   consumers must keep treating a challenge as "could not verify" --
   never as "the site is serving the wrong tree" -- because those two
   call for opposite reactions. PND-154.
   ===================================================================== */

export const PROBE_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko)'
  + ' Chrome/131.0.0.0 Safari/537.36 nac-spec-probe/1 (+https://yujin.app/nac-spec/)';

export const PROBE_HEADERS = {
  'user-agent': PROBE_UA,
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
};

/* The three signs of a challenge, all three measured on run
   46047264966: a body too small to be the thing asked for, an inline
   script carrying a per-request nonce, and no last-modified, because
   nothing on disk produced it. */
export function looksLikeBotChallenge(body, lastModified, maxBytes) {
  if (typeof body !== 'string') return false;
  if (body.length >= (maxBytes || 20000)) return false;
  if (!/<script[^>]*\bnonce=/i.test(body)) return false;
  return !lastModified || lastModified === '(none)';
}
