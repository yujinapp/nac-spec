/* =====================================================================
   figures.js -- THE PART THAT DOES NOT BELONG TO THE PROTOCOL.

   This file is the piece a model replaces. Somebody says "draw a
   mouse"; something outside NAC3 -- a language model, a library of
   clip art, a person typing numbers -- turns that sentence into a
   COMPOSITION: a handful of named parts, each one a path described
   as geometry. NAC3 never concedes what a mouse is. It receives the
   movement of the cursor and traces it.

   That split is not a convenience, it is the decision this studio
   is here to make visible:

     the intelligence   lives here, and is swappable
     the protocol       takes a path and draws it, and takes nothing else

   WHY THE PATH IS A DESCRIPTION AND NEVER AN EXPRESSION. A verb that
   accepted "an expression to evaluate" would be a verb that runs code
   a third party wrote, which is the exact hole this project already
   paid for once (2.9.1). So the grammar below is data: five operations
   with numbers in them. Anything a drawing needs can be said with
   them, and nothing can be smuggled through them.

   THE GRAMMAR (the plugin flattens it; see studioPlugin.js)

     {op:'ellipse',  center:[cx,cy], radii:[rx,ry]}
     {op:'arc',      center:[cx,cy], radius:r | radii:[rx,ry],
                     from:<deg>, to:<deg>}
     {op:'line',     from:[x,y], to:[x,y]}
     {op:'polyline', points:[[x,y],...], close:<bool>}
     {op:'wave',     from:[x,y], to:[x,y], amplitude:a, cycles:c}

   Coordinates are SCENE units, which is what 15.12.2 asks for: an
   argument, never a name. y grows downwards, like the screen, and
   angles are degrees measured the same way.

   Apache-2.0.
   ===================================================================== */

/* Tiny constructors. They build the op objects and compute nothing:
   the flattening into points is the plugin's job, so there is one
   producer of a path and this file stays readable as a drawing. */
const ring = (cx, cy, rx, ry) => ({ op: 'ellipse', center: [cx, cy], radii: [rx, ry] });
const arc = (cx, cy, r, from, to) => ({ op: 'arc', center: [cx, cy], radius: r, from, to });
const line = (x0, y0, x1, y1) => ({ op: 'line', from: [x0, y0], to: [x1, y1] });
const poly = (points, close) => ({ op: 'polyline', points, close: !!close });
const wave = (x0, y0, x1, y1, amplitude, cycles) =>
  ({ op: 'wave', from: [x0, y0], to: [x1, y1], amplitude, cycles });

/* ONE PART IS ONE CONTINUOUS PEN-DOWN STROKE. Two steps that do not
   share an end leave the pen down between them, so a thing made of
   separate pieces -- the bars of a window, the rays of a sun -- is
   several parts and not one path with jumps in it. That is not a
   limitation worked around: it is also what makes each piece
   addressable on its own afterwards.

   A part: a durable name, a path, and how it is inked. The name is
   what an agent addresses afterwards -- "the left ear", not "the
   third shape from the left", which stops being true the moment
   anything moves. */
const part = (name, path, colour, width) => ({
  name,
  path: Array.isArray(path) ? path : [path],
  colour: colour || 'ink',
  width: width || 2
});

const MOUSE = {
  word: 'a mouse',
  label: 'mouse',
  say: 'Draw a mouse',
  parts: [
    part('body', ring(430, 450, 120, 86)),
    part('head', ring(296, 404, 66, 60)),
    part('ear_left', ring(262, 338, 40, 40)),
    part('ear_right', ring(345, 330, 34, 34)),
    part('eye_left', ring(272, 396, 7, 7)),
    part('eye_right', ring(316, 392, 7, 7)),
    part('nose', ring(243, 420, 9, 8), 'red'),
    part('smile', arc(252, 418, 22, 20, 115)),
    part('whisker_1', line(236, 414, 176, 392), 'ink', 1),
    part('whisker_2', line(234, 424, 172, 426), 'ink', 1),
    part('whisker_3', line(238, 432, 180, 456), 'ink', 1),
    part('paw_front', ring(352, 520, 20, 14)),
    part('paw_back', ring(470, 528, 24, 15)),
    part('tail', wave(520, 470, 700, 420, 55, 0.75))
  ]
};

const CAT = {
  word: 'a cat',
  label: 'cat',
  say: 'Draw a cat',
  parts: [
    part('body', ring(460, 478, 102, 76)),
    part('head', ring(300, 390, 70, 64)),
    part('ear_left', poly([[252, 352], [262, 282], [310, 330]], true)),
    part('ear_right', poly([[330, 326], [372, 284], [372, 352]], true)),
    part('eye_left', ring(278, 382, 10, 13), 'green'),
    part('eye_right', ring(324, 380, 10, 13), 'green'),
    part('nose', poly([[294, 404], [310, 404], [302, 415]], true), 'red'),
    part('mouth', arc(302, 414, 20, 20, 160)),
    part('whisker_1', line(266, 408, 192, 388), 'ink', 1),
    part('whisker_2', line(264, 420, 188, 422), 'ink', 1),
    part('whisker_3', line(268, 432, 196, 452), 'ink', 1),
    part('whisker_4', line(338, 400, 406, 378), 'ink', 1),
    part('paw_left', ring(400, 552, 24, 13)),
    part('paw_right', ring(486, 556, 26, 13)),
    part('tail', wave(558, 478, 654, 360, 44, 0.6))
  ]
};

const HOUSE = {
  word: 'a house',
  label: 'house',
  say: 'Draw a house',
  parts: [
    part('ground', line(170, 660, 820, 660), 'green'),
    part('walls', poly([[262, 420], [558, 420], [558, 660], [262, 660]], true)),
    part('roof', poly([[236, 422], [410, 296], [584, 422]], true), 'red'),
    /* open on purpose: the bottom of a chimney is behind the roof */
    part('chimney', poly([[492, 386], [492, 316], [528, 316], [528, 386]]), 'grey'),
    part('smoke', wave(510, 310, 558, 206, 22, 0.8), 'grey', 1),
    part('door', poly([[378, 660], [378, 520], [438, 520], [438, 660]]), 'amber'),
    part('door_knob', ring(428, 592, 5, 5), 'amber'),
    part('window_left', poly([[300, 460], [362, 460], [362, 522], [300, 522]], true), 'blue'),
    part('window_left_bar_down', line(331, 460, 331, 522), 'blue', 1),
    part('window_left_bar_across', line(300, 491, 362, 491), 'blue', 1),
    part('window_right', poly([[466, 460], [528, 460], [528, 522], [466, 522]], true), 'blue'),
    part('window_right_bar_down', line(497, 460, 497, 522), 'blue', 1),
    part('window_right_bar_across', line(466, 491, 528, 491), 'blue', 1),
    part('walkway_left', line(382, 660, 352, 716), 'grey'),
    part('walkway_right', line(434, 660, 462, 716), 'grey'),
    part('sun', ring(700, 250, 36, 36), 'amber'),
    part('sun_ray_north', line(700, 202, 700, 178), 'amber', 1),
    part('sun_ray_south', line(700, 298, 700, 322), 'amber', 1),
    part('sun_ray_east', line(748, 250, 772, 250), 'amber', 1),
    part('sun_ray_west', line(652, 250, 628, 250), 'amber', 1),
    part('sun_ray_northeast', line(734, 216, 751, 199), 'amber', 1),
    part('sun_ray_northwest', line(666, 216, 649, 199), 'amber', 1),
    part('sun_ray_southeast', line(734, 284, 751, 301), 'amber', 1),
    part('sun_ray_southwest', line(666, 284, 649, 301), 'amber', 1)
  ]
};

export const FIGURES = { mouse: MOUSE, cat: CAT, house: HOUSE };

export const FIGURE_KEYS = Object.keys(FIGURES);

/* What the composition costs, so the studio can SAY it instead of
   claiming it: parts and how many operations they add up to. The
   point count is not here on purpose -- that number comes back from
   the protocol, which is the only honest place to read it. */
export function figureCost(key) {
  const fig = FIGURES[key];
  if (!fig) return { parts: 0, ops: 0 };
  return {
    parts: fig.parts.length,
    ops: fig.parts.reduce((n, p) => n + p.path.length, 0)
  };
}
