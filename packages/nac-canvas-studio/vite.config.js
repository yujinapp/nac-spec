import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
/* The studio REUSES the plugin written for demos/v29-excalidraw-canvas
   instead of carrying a second copy of the same glue: one producer, so
   a fix reaches both. That file lives outside this package, which is
   why the dev server has to be allowed to read the repository root. */
const REPO_ROOT = path.resolve(HERE, '..', '..');

export default defineConfig({
  /* Relative asset paths, so a build works at any mount point --
     the same reason packages/nac-react-demo declares it. */
  base: './',
  plugins: [react()],
  /* Excalidraw 0.17.x reads this at module scope. Without it the
     import throws "process is not defined" in the browser. */
  define: { 'process.env.IS_PREACT': JSON.stringify('false') },
  server: {
    port: 5174,
    open: true,
    fs: { allow: [REPO_ROOT] }
  }
});
