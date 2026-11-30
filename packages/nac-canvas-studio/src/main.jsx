/* =====================================================================
   main.jsx -- boot.

   Two things happen here and nothing else:

     1. The runtime comes from the PUBLISHED package. This app declares
        a dependency on `@nac3/runtime` and imports it like any adopter
        would -- so what drives the canvas below is the same tarball
        `npm install @nac3/runtime` hands anybody, not a file borrowed
        from the repository it was built in.

     2. The plugin that routes the interior of the drawing is the one
        written for demos/v29-excalidraw-canvas. It is imported, not
        copied: a second copy of that glue would be a second producer
        of the same names, and a fix would reach one of them.

   Apache-2.0.
   ===================================================================== */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { NAC } from '@nac3/runtime';

/* The plugin is a classic browser script that hangs itself on window
   (window.ExcalidrawNacPlugin) the way a plugin shipped by a third
   party would. It reads window.NAC when install() is called, not when
   it loads, so the import order above and below does not matter --
   and the runtime import has already put NAC on window anyway. */
import '../../../demos/v29-excalidraw-canvas/excalidraw-nac-plugin.js';

import App from './App.jsx';
import './index.css';

if (!window.NAC) window.NAC = NAC;

/* No StrictMode on purpose, and the reason is worth writing down: in
   development it mounts every component twice, which would install the
   two plugins twice and register the same slug twice. The studio keeps
   a boot guard anyway, but a demo whose first screen depends on a
   double-mount quirk is not a demo. */
createRoot(document.getElementById('root')).render(<App />);
