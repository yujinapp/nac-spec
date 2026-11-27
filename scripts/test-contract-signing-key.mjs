#!/usr/bin/env node
/* =====================================================================
   test-contract-signing-key.mjs -- the red of --encrypt-key.

   WHY THIS EXISTS. PND-056, owner decision of 2026-11-27 (option A).
   The contract signing key lived on disk in the clear, so the sentence
   "the owner signed this" rested on the physical control of a machine
   where two agent sessions ran at once, not on a secret. --encrypt-key
   closes that, and it does it by rewriting the ONE irreplaceable file
   this project has: a half-written key is the only outcome here that no
   later commit can repair.

   So every assertion below is about refusing: that the program says
   which variable is missing, that it will not touch a key it cannot
   read back, that it will not call "encrypted" a file that opens
   without the passphrase, and that --sign afterwards fails by NAME
   instead of by stack trace. The happy path is checked too, on a
   throwaway key generated here -- this suite never reads, copies or
   touches the owner key, which is the whole point of the item.

   Usage:  node scripts/test-contract-signing-key.mjs
   Exit:   0 all assertions hold, 1 one does not
   ===================================================================== */

import { spawnSync } from 'node:child_process';
import {
  mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash, generateKeyPairSync, createPrivateKey, createPublicKey } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SIGNER = join(ROOT, 'scripts', 'sign-contract-api.mjs');
const ATTEST = join(ROOT, 'api', 'attestation.json');

let passed = 0;
const failures = [];

function check(label, cond, detail) {
  if (cond) { passed += 1; return; }
  failures.push(label + (detail ? '\n      ' + detail : ''));
}

function run(args, env) {
  const r = spawnSync(process.execPath, [SIGNER].concat(args), {
    cwd: ROOT,
    encoding: 'utf8',
    env: Object.assign({}, process.env, { NAC3_CONTRACT_KEY_PASSPHRASE: '' }, env || {}),
  });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}

const fp = (publicKeyObject) =>
  'sha384-' + createHash('sha384')
    .update(publicKeyObject.export({ type: 'spki', format: 'der' }))
    .digest('base64');

const PASS = 'test-passphrase-not-a-real-one';
const WORK = mkdtempSync(join(tmpdir(), 'nac3-keytest-'));

function freshPlainKey(name) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const p = join(WORK, name);
  writeFileSync(p, privateKey.export({ type: 'pkcs8', format: 'pem' }));
  return { path: p, fingerprint: fp(publicKey) };
}

try {
  /* ---- 1. no passphrase: say which variable, do nothing ----------- */
  {
    const k = freshPlainKey('case1.pem');
    const before = readFileSync(k.path);
    const r = run(['--encrypt-key', '--key', k.path], {});
    check('1a refuses without a passphrase', r.code === 1, 'exit was ' + r.code);
    check('1b names the variable', r.out.indexOf('NAC3_CONTRACT_KEY_PASSPHRASE') >= 0, r.out.slice(0, 300));
    check('1c tells the owner where to keep it',
      /NOT this machine/.test(r.out), r.out.slice(0, 400));
    check('1d left the key untouched', readFileSync(k.path).equals(before));
  }

  /* ---- 2. a key that is not there -------------------------------- */
  {
    const r = run(['--encrypt-key', '--key', join(WORK, 'absent.pem')],
      { NAC3_CONTRACT_KEY_PASSPHRASE: PASS });
    check('2a refuses a missing key', r.code === 1, 'exit was ' + r.code);
    check('2b names the path it looked at', r.out.indexOf('no private key at') >= 0, r.out.slice(0, 300));
  }

  /* ---- 3. a key path inside the repository ------------------------ */
  {
    const r = run(['--encrypt-key', '--key', join(ROOT, 'nope.pem')],
      { NAC3_CONTRACT_KEY_PASSPHRASE: PASS });
    check('3a refuses a key inside the repository', r.code === 1, 'exit was ' + r.code);
    check('3b says why',
      r.out.indexOf('refusing to put a private signing key inside the repository') >= 0,
      r.out.slice(0, 300));
  }

  /* ---- 4. the happy path, and what must be true after ------------- */
  let encrypted = null;
  {
    const k = freshPlainKey('case4.pem');
    const r = run(['--encrypt-key', '--key', k.path], { NAC3_CONTRACT_KEY_PASSPHRASE: PASS });
    check('4a encrypts in place', r.code === 0, 'exit ' + r.code + '\n      ' + r.out.slice(0, 600));
    const pem = readFileSync(k.path, 'utf8');
    check('4b the file on disk is now encrypted', pem.indexOf('ENCRYPTED') >= 0, pem.slice(0, 80));
    check('4c no leftover temp file', !existsSync(k.path + '.encrypting'));

    let opened = null;
    try { opened = createPrivateKey({ key: readFileSync(k.path), passphrase: PASS }); } catch (e) { opened = e; }
    check('4d opens with the passphrase', opened && typeof opened.export === 'function',
      opened && opened.message);
    check('4e the public half did not change -- nothing rotated',
      opened && typeof opened.export === 'function' && fp(createPublicKey(opened)) === k.fingerprint);
    check('4f reports that same fingerprint', r.out.indexOf(k.fingerprint) >= 0, r.out.slice(0, 600));

    let withoutPass = false;
    try { createPrivateKey(readFileSync(k.path)); withoutPass = true; } catch { /* expected */ }
    check('4g does not open without the passphrase', !withoutPass);

    let wrongPass = false;
    try {
      createPrivateKey({ key: readFileSync(k.path), passphrase: PASS + 'x' });
      wrongPass = true;
    } catch { /* expected */ }
    check('4h does not open with the wrong passphrase', !wrongPass);

    check('4i warns that this repository does not publish this key',
      /WARN/.test(r.out) && /does not publish this key/.test(r.out), r.out.slice(0, 600));
    encrypted = k;
  }

  /* ---- 5. never re-encrypt: two passphrases, one variable --------- */
  {
    const before = readFileSync(encrypted.path);
    const r = run(['--encrypt-key', '--key', encrypted.path], { NAC3_CONTRACT_KEY_PASSPHRASE: PASS });
    check('5a refuses an already encrypted key', r.code === 1, 'exit was ' + r.code);
    check('5b says it is already encrypted', r.out.indexOf('already encrypted') >= 0, r.out.slice(0, 300));
    check('5c left the key byte-identical', readFileSync(encrypted.path).equals(before));
  }

  /* ---- 6. a leftover temp file is in the way --------------------- */
  {
    const k = freshPlainKey('case6.pem');
    const before = readFileSync(k.path);
    writeFileSync(k.path + '.encrypting', 'remains of an interrupted run\n');
    const r = run(['--encrypt-key', '--key', k.path], { NAC3_CONTRACT_KEY_PASSPHRASE: PASS });
    check('6a refuses while a leftover file is in the way', r.code === 1, 'exit was ' + r.code);
    check('6b names the leftover', r.out.indexOf(k.path + '.encrypting') >= 0, r.out.slice(0, 400));
    check('6c left the key untouched', readFileSync(k.path).equals(before));
    check('6d did not remove the leftover either -- that is the owner call',
      existsSync(k.path + '.encrypting'));
  }

  /* ---- 7. --sign on an encrypted key, which is the point ---------- */
  {
    const attBefore = existsSync(ATTEST) ? readFileSync(ATTEST) : null;

    const noPass = run(['--sign', '--key', encrypted.path], {});
    check('7a --sign fails without the passphrase', noPass.code === 1, 'exit was ' + noPass.code);
    check('7b and names the variable instead of a stack trace',
      noPass.out.indexOf('NAC3_CONTRACT_KEY_PASSPHRASE') >= 0
      && noPass.out.indexOf('could not read the private key') >= 0,
      noPass.out.slice(0, 400));

    const withPass = run(['--sign', '--key', encrypted.path], { NAC3_CONTRACT_KEY_PASSPHRASE: PASS });
    check('7c with the passphrase it gets past the key and stops at the fingerprint',
      withPass.code === 1
      && withPass.out.indexOf('is not the key api/trust.json publishes as active') >= 0,
      'exit ' + withPass.code + '\n      ' + withPass.out.slice(0, 400));

    const attAfter = existsSync(ATTEST) ? readFileSync(ATTEST) : null;
    check('7d neither run wrote an attestation',
      (attBefore === null && attAfter === null)
      || (attBefore !== null && attAfter !== null && attBefore.equals(attAfter)));
  }

  /* ---- 8. the published surface still answers -------------------- */
  {
    const r = run([], {});
    check('8a the usage screen lists --encrypt-key', r.out.indexOf('--encrypt-key') >= 0, r.out.slice(0, 400));
    check('8b and says it needs the passphrase',
      /--encrypt-key[^\n]*NAC3_CONTRACT_KEY_PASSPHRASE/.test(r.out), r.out.slice(0, 600));
  }
} finally {
  try { rmSync(WORK, { recursive: true, force: true }); } catch { /* temp dir */ }
}

console.log('');
if (failures.length) {
  console.log('FAIL  ' + failures.length + ' assertion(s) of ' + (passed + failures.length));
  for (const f of failures) console.log('  - ' + f);
  console.log('');
  process.exit(1);
}
console.log('PASS  ' + passed + ' assertions -- --encrypt-key refuses every way it can go wrong,');
console.log('      encrypts without rotating, and --sign afterwards fails by name.');
console.log('');
