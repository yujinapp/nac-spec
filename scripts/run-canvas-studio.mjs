#!/usr/bin/env node
/**
 * run-canvas-studio.mjs -- one command for the thing you watch.
 *
 * packages/nac-canvas-studio/ is a self-contained Vite app, so starting
 * it is `npm install` and then `npm run dev` in that directory. This
 * script is the version of that a person can run from the repository
 * root without remembering either:
 *
 *     npm run studio
 *
 * It installs only when there is nothing installed, says which of the
 * two it is doing, and then hands the terminal over to Vite -- so
 * Ctrl+C stops the server the way it would if you had started it
 * yourself.
 *
 * It refuses, instead of guessing, when the package is not there or
 * when npm is not on the path: a launcher that prints a stack trace
 * from inside a child process is a launcher that taught you nothing.
 *
 * Exit codes:
 *   0  the dev server ran and was stopped
 *   1  the install or the server failed (its own output says why)
 *   2  nothing to run here
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'packages', 'nac-canvas-studio');
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';

if (!fs.existsSync(path.join(APP, 'package.json'))) {
  console.error('studio: packages/nac-canvas-studio is not in this tree.');
  console.error('studio: nothing to start -- this script will not invent one.');
  process.exit(2);
}

/* `shell: true` on Windows, and it is not optional: since Node 20 a
   .cmd shim cannot be spawned without a shell and the attempt dies with
   EINVAL -- measured here on node 22.16.0 before this line existed. The
   arguments are literals in this file, so nothing a caller controls
   reaches the shell. */
const SHELL = process.platform === 'win32';

function run(args) {
  return new Promise((resolve) => {
    const child = spawn(NPM, args, { cwd: APP, stdio: 'inherit', shell: SHELL });
    child.on('error', (e) => {
      console.error('studio: could not run "' + NPM + ' ' + args.join(' ') + '": ' + e.message);
      resolve(1);
    });
    child.on('exit', (code) => resolve(code === null ? 1 : code));
  });
}

const installed = fs.existsSync(path.join(APP, 'node_modules', 'vite'));
if (!installed) {
  console.log('studio: first run -- installing React, Excalidraw and @nac3/runtime.');
  console.log('studio: this needs a network and takes about half a minute.');
  const code = await run(['install', '--no-audit', '--no-fund']);
  if (code !== 0) {
    console.error('studio: the install did not finish, so there is nothing to start.');
    process.exit(1);
  }
} else {
  console.log('studio: dependencies are already in place.');
}

console.log('studio: starting the dev server -- it opens http://localhost:5174 by itself.');
console.log('studio: press "Draw it" (or "Run the autopilot") and watch.');
console.log('studio: Ctrl+C stops the server.');
process.exit(await run(['run', 'dev']));
