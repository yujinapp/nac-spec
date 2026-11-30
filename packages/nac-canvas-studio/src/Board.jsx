/* =====================================================================
   Board.jsx -- the application we do not control.

   This is the only component that knows Excalidraw exists. It hands
   the editor's API object up to the studio, which is what the plugin
   is installed against; after that the rest of the app talks to the
   protocol and not to the library.

   Two props of the editor are load-bearing here:

     excalidrawAPI  the handle, which NEVER lands on window -- it is
                    passed to NAC.registerApiHandle instead. That is
                    the hook SPEC 15.2 added for exactly this: an API
                    that lives inside a component closure.
     onChange       Excalidraw publishes change as a prop callback and
                    not as an emitter, so the studio turns it into an
                    EventTarget the manifest can listen to
                    declaratively (SPEC 15.3).

   Apache-2.0.
   ===================================================================== */

import React from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';

export default function Board(props) {
  return (
    <div
      className="board"
      ref={props.containerRef}
      onPointerDownCapture={props.onHandPointerDown}
      data-nac-id="scene.surface"
      data-nac-role="canvas"
      data-nac-label="Excalidraw drawing surface"
      data-nac-a11y-hint="Not addressable as DOM: its interior is driven through the plugin contract"
    >
      <Excalidraw
        excalidrawAPI={props.onApi}
        onChange={props.onChange}
        initialData={{
          appState: { viewBackgroundColor: '#ffffff', currentItemRoughness: 1 },
          scrollToContent: true
        }}
      />
    </div>
  );
}
