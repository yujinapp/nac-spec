/* =====================================================================
   autopilot.js -- the choreography a human watches.

   The receipt runner (scripts/run-demo-v29-excalidraw-canvas.mjs) does
   the same work in a few hundred milliseconds and asserts 47 things
   about it. Nobody can see that. This file is the same protocol calls,
   in the order that MAKES SENSE TO A WATCHER, with a sentence per step
   and a pause long enough to follow -- and nothing else: there is no
   animation here and no simulated typing. Every frame you see is the
   application reacting to a NAC3 dispatch.

   Three acts:
     1. the agent reaches for a tool and paints a diagram
     2. the agent reads back what it drew and changes its properties
     3. the drawing is saved, the board is WIPED, the drawing comes
        back, and the agent keeps editing it by the same names

   Act 3 is the one worth waiting for. The names an agent holds are not
   handles into a live editor session: they travel inside the drawing
   (customData), so after a save and a reopen the same name still
   addresses the same object. That is SPEC 15.12.8 "identity comes from
   the data, never from the screen" happening on screen.

   Apache-2.0.
   ===================================================================== */

export const AUTOPILOT_SLOT = 'review-flow';

const SCENE = 'excalidraw.scene';
const STUDIO = 'studio.workbench';

/* One place for the geometry, in SCENE units -- which is the whole
   point of 15.12.2: a coordinate is an argument, never a name. */
const BOX = { w: 200, h: 90 };

export function buildAutopilot() {
  return [
    {
      act: 1,
      say: 'The board is empty, and so is the DOM',
      note: 'Excalidraw paints its interior into a canvas. While this runs, the editor '
          + 'contributes zero addressable nodes to the page: there is nothing for an agent '
          + 'to find by selector. Everything below goes through the plugin contract.',
      hold: 2200
    },
    {
      act: 1,
      say: 'Reaching for the rectangle tool',
      note: 'Watch the real toolbar at the top of the editor light up. An agent working '
          + 'from screenshots has to find that icon and click a pixel; this is one dispatch.',
      verb: STUDIO + ' / tool.select',
      run: (c) => c.call(STUDIO, 'tool.select', { tool: 'rectangle' })
    },
    {
      act: 1,
      say: 'Drawing the first box, and naming it',
      note: 'object.create carries the name "intake". From here on the agent never needs '
          + 'to know where that box is.',
      verb: SCENE + ' / object.create',
      run: (c) => c.call(SCENE, 'object.create', {
        name: 'intake', 'class': 'rectangle', label: 'Ticket arrives',
        x: 80, y: 60, width: BOX.w, height: BOX.h, colour: 'blue'
      })
    },
    {
      act: 1,
      say: 'Reaching for the diamond tool',
      verb: STUDIO + ' / tool.select',
      run: (c) => c.call(STUDIO, 'tool.select', { tool: 'diamond' })
    },
    {
      act: 1,
      say: 'Drawing the decision',
      note: 'A diamond named "triage". The class comes from the closed list this '
          + 'application declares in its manifest -- the agent cannot invent a shape.',
      verb: SCENE + ' / object.create',
      run: (c) => c.call(SCENE, 'object.create', {
        name: 'triage', 'class': 'diamond', label: 'Eligible?',
        x: 330, y: 190, width: 210, height: 130, colour: 'amber'
      })
    },
    {
      act: 1,
      say: 'The two outcomes',
      note: 'Two more boxes, green and red, named "approve" and "reject".',
      verb: SCENE + ' / object.create x2',
      run: async (c) => {
        await c.call(SCENE, 'object.create', {
          name: 'approve', 'class': 'rectangle', label: 'Approve',
          x: 650, y: 60, width: BOX.w, height: BOX.h, colour: 'green'
        });
        return c.call(SCENE, 'object.create', {
          name: 'reject', 'class': 'rectangle', label: 'Reject',
          x: 650, y: 330, width: BOX.w, height: BOX.h, colour: 'red'
        });
      }
    },
    {
      act: 1,
      say: 'Reaching for the ellipse tool, then the end of the flow',
      verb: STUDIO + ' / tool.select  +  ' + SCENE + ' / object.create',
      run: async (c) => {
        await c.call(STUDIO, 'tool.select', { tool: 'ellipse' });
        return c.call(SCENE, 'object.create', {
          name: 'archive', 'class': 'ellipse', label: 'Archive',
          x: 330, y: 450, width: 210, height: 95, colour: 'grey'
        });
      }
    },
    {
      act: 1,
      say: 'Reaching for the arrow tool, then joining the boxes',
      note: 'object.connect takes the two NAMES, not two points. The arrow remembers both '
          + 'ends, which is why it re-routes itself later when a box moves.',
      verb: SCENE + ' / object.connect x5',
      run: async (c) => {
        await c.call(STUDIO, 'tool.select', { tool: 'arrow' });
        await c.call(SCENE, 'object.connect', { from: 'intake', to: 'triage' });
        await c.call(SCENE, 'object.connect', { from: 'triage', to: 'approve', label: 'yes' });
        await c.call(SCENE, 'object.connect', { from: 'triage', to: 'reject', label: 'no' });
        await c.call(SCENE, 'object.connect', { from: 'approve', to: 'archive' });
        return c.call(SCENE, 'object.connect', { from: 'reject', to: 'archive' });
      }
    },
    {
      act: 1,
      say: 'Putting the tool back and fitting the drawing in view',
      note: 'The editor closes its properties island when no tool is in hand and nothing '
          + 'is selected. An agent that finishes a job leaves the application the way it '
          + 'found it.',
      verb: SCENE + ' / view.fit',
      run: async (c) => {
        await c.call(STUDIO, 'tool.select', { tool: 'selection' });
        await c.call(STUDIO, 'selection.clear');
        return c.call(SCENE, 'view.fit');
      }
    },

    /* ---------------- act 2: read it back, then change it ------------- */
    {
      act: 2,
      say: 'Now the agent asks what is on the board',
      note: 'NAC.read(excalidraw.scene, objects.index) -- one entry per object: name, '
          + 'class, label, box in scene units, colour, selection, and whether it is in '
          + 'view. The table on the right is that answer. No pixel was read to produce it.',
      verb: SCENE + ' / objects.index',
      run: (c) => c.refresh(),
      hold: 2400
    },
    {
      act: 2,
      say: 'Selecting the decision by name',
      note: 'The editor draws its own selection handles around it. The agent said "triage".',
      verb: SCENE + ' / object.select',
      run: (c) => c.call(SCENE, 'object.select', { object: 'triage' })
    },
    {
      act: 2,
      say: 'Recolouring it',
      note: 'The colour is a word from the palette this application declares -- violet. '
          + 'An agent cannot push a raw pixel value through this door.',
      verb: SCENE + ' / object.style',
      run: (c) => c.call(SCENE, 'object.style', { object: 'triage', colour: 'violet' })
    },
    {
      act: 2,
      say: 'Moving the reject box -- watch both arrows follow it',
      note: 'object.move takes scene units as arguments. The two arrows bound to it are '
          + 're-routed by the application, not redrawn by the agent.',
      verb: SCENE + ' / object.move',
      run: (c) => c.call(SCENE, 'object.move', { object: 'reject', dx: 120, dy: 60 })
    },
    {
      act: 2,
      say: 'Making the first box bigger',
      verb: SCENE + ' / object.resize',
      run: (c) => c.call(SCENE, 'object.resize', { object: 'intake', width: 260, height: 120 })
    },
    {
      act: 2,
      say: 'Rewriting a label -- the hardest one',
      note: 'Excalidraw REBUILDS the object to change its text, so the library handle '
          + 'changes underneath. The name the agent holds keeps working, because the name '
          + 'is in the drawing and not in the session.',
      verb: SCENE + ' / object.label',
      run: (c) => c.call(SCENE, 'object.label', { object: 'approve', text: 'Approved + notified' })
    },
    {
      act: 2,
      say: 'Fitting it all in view again',
      verb: SCENE + ' / view.fit',
      run: async (c) => { await c.call(SCENE, 'view.fit'); return c.refresh(); }
    },

    /* ------------- act 3: save, wipe, reopen, keep editing ------------ */
    {
      act: 3,
      say: 'Saving the drawing',
      note: 'The whole scene goes into a named slot in this browser, with the names the '
          + 'agent gave every object. The verb reads it back before reporting success.',
      verb: STUDIO + ' / scene.save',
      run: (c) => c.call(STUDIO, 'scene.save', { slot: AUTOPILOT_SLOT })
    },
    {
      act: 3,
      say: 'And now the board is wiped',
      note: 'On purpose. Nothing is left on the canvas and nothing is left in the index.',
      verb: SCENE + ' / scene.clear',
      run: async (c) => { await c.call(SCENE, 'scene.clear'); return c.refresh(); },
      hold: 2600
    },
    {
      act: 3,
      say: 'Bringing it back',
      note: 'Same slot. The drawing is restored from its serialised form -- a different '
          + 'editor session, as far as the library is concerned.',
      verb: STUDIO + ' / scene.open',
      run: async (c) => {
        const r = await c.call(STUDIO, 'scene.open', { slot: AUTOPILOT_SLOT });
        await c.refresh();
        return r;
      },
      hold: 2200
    },
    {
      act: 3,
      say: 'The names survived the round trip',
      note: 'This is the claim of 15.12.8 you can watch instead of read: the agent did '
          + 'not keep a handle into a live editor, and it does not need to re-discover '
          + 'anything. It addresses "archive" and the editor knows which object that is.',
      verb: SCENE + ' / object.select + object.style + object.move',
      run: async (c) => {
        await c.call(SCENE, 'object.select', { object: 'archive' });
        await c.call(SCENE, 'object.style', { object: 'archive', colour: 'blue' });
        await c.call(SCENE, 'object.move', { object: 'archive', dx: -60, dy: 40 });
        return c.refresh();
      }
    },
    {
      act: 3,
      say: 'One refusal, so the two are not the same answer',
      note: 'Addressing an object that is not in the drawing answers '
          + 'plugin.object_not_found -- stop. An object that IS in the drawing but '
          + 'scrolled out of view answers plugin.object_offscreen -- fit the view and '
          + 'retry. An agent that cannot tell those apart always picks the wrong one.',
      verb: SCENE + ' / object.select (expected to refuse)',
      run: (c) => c.call(SCENE, 'object.select', { object: 'a_box_nobody_drew' })
        .then(() => { throw new Error('the plugin accepted an object that is not there'); },
          (e) => ({ refused_with: (e && e.code) || (e && e.message) }))
    },
    {
      act: 3,
      say: 'Done -- and you never touched a brush',
      note: 'Every change on that board came from a NAC3 dispatch. The counter in the '
          + 'header says how many times a human pointer went down on the drawing '
          + 'surface; if it still says zero, nothing on screen was drawn by hand. '
          + 'The board is yours now: draw something, pick it in the index, and give it '
          + 'a name the agent can use.',
      verb: STUDIO + ' / selection.clear',
      run: async (c) => {
        await c.call(STUDIO, 'selection.clear');
        await c.call(SCENE, 'view.fit');
        return c.refresh();
      },
      hold: 1200
    }
  ];
}
