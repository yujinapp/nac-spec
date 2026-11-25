/* =====================================================================
   media-nac-plugin.js -- a NAC3 plugin for the surface SPEC section
   15.12.4 assigns to the extension contract: a MEDIA PLAYER, where
   half of what is actionable is a button and the other half is an
   INSTANT IN TIME.

   WHY THIS DEMO EXISTS. "Go to minute four and turn on the German
   subtitles" is the request a protocol that only names elements cannot
   express. 15.12.2 says how it IS expressed -- the element is named,
   the position is a declared ARGUMENT with a unit -- and 15.12.4 draws
   the line an adopter gets wrong: a player reachable by script is in,
   the browser's own control bar is out.

   WHAT IT PROVES, each one asserted by
   scripts/run-demo-v27-media-player.mjs against the media element's
   own state and not against the plugin's bookkeeping:

     M-1  the instant is an ARGUMENT, declared with its unit and its
          range (15.11), so an agent composes the call without
          guessing seconds versus milliseconds.
     M-2  a seek is confirmed by the element's own `seeked` event
          (15.12.2 rule 1), not by comparing a value that moves.
     M-3  the confirmation carries a TOLERANCE the plugin owns: a
          seek lands within a frame, never to the microsecond, and a
          backend that cannot confirm says so with a code of its own
          instead of resolving.
     M-4  a subtitle track is chosen by its BCP 47 tag -- a declared
          enum -- and the effect is visible in the element's own
          textTracks.
     M-5  reading a continuous value twice while playing gives two
          different answers. That is the measurement behind 15.12.2
          rule 3, which forbids inferring an effect from a difference.
     M-6  the browser's native control bar exposes NO addressable
          node. The limit is measured, not asserted in prose.

   No library and no media file is loaded from anywhere: the audio is
   a WAV this file synthesises in memory, and the subtitles are a VTT
   built as a Blob. The demo needs no network.

   Apache-2.0, same as the runtime it attaches to.
   ===================================================================== */

(function (global) {
  'use strict';

  var TOLERANCE_S = 0.25;      /* M-3: the plugin's tolerance, declared */
  var CONFIRM_TIMEOUT_MS = 4000;

  /* ---------------------------------------------------------------
     A 12 second WAV, synthesised. 8 kHz, 8-bit, mono: small enough
     to live in a data URI and real enough for a browser to decode,
     seek inside and play.
     --------------------------------------------------------------- */
  function makeWavDataUri(seconds) {
    var rate = 8000;
    var n = rate * seconds;
    var buf = new Uint8Array(44 + n);
    function str(off, s) { for (var i = 0; i < s.length; i++) buf[off + i] = s.charCodeAt(i); }
    function u32(off, v) { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; buf[off + 2] = (v >> 16) & 255; buf[off + 3] = (v >> 24) & 255; }
    function u16(off, v) { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; }
    str(0, 'RIFF'); u32(4, 36 + n); str(8, 'WAVE');
    str(12, 'fmt '); u32(16, 16); u16(20, 1); u16(22, 1);
    u32(24, rate); u32(28, rate); u16(32, 1); u16(34, 8);
    str(36, 'data'); u32(40, n);
    for (var i = 0; i < n; i++) {
      /* a quiet 220 Hz tone, so the waveform is not a flat line */
      buf[44 + i] = 128 + Math.round(18 * Math.sin(2 * Math.PI * 220 * (i / rate)));
    }
    var bin = '';
    for (var j = 0; j < buf.length; j += 4096) {
      bin += String.fromCharCode.apply(null, buf.subarray(j, Math.min(j + 4096, buf.length)));
    }
    return 'data:audio/wav;base64,' + global.btoa(bin);
  }

  function makeVttUrl(lines) {
    var body = 'WEBVTT\n\n' + lines.map(function (l, i) {
      return (i + 1) + '\n' + l.from + ' --> ' + l.to + '\n' + l.text + '\n';
    }).join('\n');
    return URL.createObjectURL(new Blob([body], { type: 'text/vtt' }));
  }

  var SUBTITLES = {
    en: [
      { from: '00:00:00.000', to: '00:00:03.500', text: 'An element is named.' },
      { from: '00:00:03.500', to: '00:00:08.000', text: 'An instant is an argument.' },
      { from: '00:00:08.000', to: '00:00:12.000', text: 'The event is the confirmation.' }
    ],
    de: [
      { from: '00:00:00.000', to: '00:00:03.500', text: 'Ein Element hat einen Namen.' },
      { from: '00:00:03.500', to: '00:00:08.000', text: 'Ein Zeitpunkt ist ein Argument.' },
      { from: '00:00:08.000', to: '00:00:12.000', text: 'Das Ereignis ist die Bestaetigung.' }
    ]
  };

  /* ---------------------------------------------------------------
     The glue. One object: the adopter's own facade over their player,
     reached by the runtime as a registered handle.
     --------------------------------------------------------------- */
  function makeGlue(el, nativeEl, mirrors) {
    function fail(code, message) {
      var e = new Error(message);
      e._code = code;
      throw e;
    }

    /* M-2 + M-3: wait for the surface's own settle event, then check
       the tolerance. No equality test on a moving value anywhere. */
    function confirmOn(eventName, check) {
      return new Promise(function (resolve, reject) {
        var done = false;
        var timer = setTimeout(function () {
          if (done) return;
          done = true;
          el.removeEventListener(eventName, onEvent);
          var e = new Error('no ' + eventName + ' within ' + CONFIRM_TIMEOUT_MS + 'ms');
          e._code = 'plugin.effect_not_confirmed';
          reject(e);
        }, CONFIRM_TIMEOUT_MS);
        function onEvent() {
          if (done) return;
          var verdict = check();
          if (!verdict.ok) return;            /* keep waiting: not settled yet */
          done = true;
          clearTimeout(timer);
          el.removeEventListener(eventName, onEvent);
          resolve(verdict.value);
        }
        el.addEventListener(eventName, onEvent);
      });
    }

    function sync() {
      if (mirrors.position) mirrors.position.setAttribute('data-value', el.currentTime.toFixed(2));
      if (mirrors.paused) mirrors.paused.setAttribute('data-value', String(el.paused));
      if (mirrors.track) mirrors.track.setAttribute('data-value', activeTrack() || '');
      if (mirrors.rate) mirrors.rate.setAttribute('data-value', String(el.playbackRate));
    }

    function activeTrack() {
      for (var i = 0; i < el.textTracks.length; i++) {
        if (el.textTracks[i].mode === 'showing') return el.textTracks[i].language;
      }
      return null;
    }

    el.addEventListener('timeupdate', sync);
    el.addEventListener('seeked', sync);
    el.addEventListener('ratechange', sync);
    el.addEventListener('play', sync);
    el.addEventListener('pause', sync);

    return {
      /* ---- verbs ---- */
      play: function () {
        var p = el.play();
        return Promise.resolve(p).then(function () { sync(); return { ok: true, paused: el.paused }; });
      },
      pause: function () { el.pause(); sync(); return { ok: true, paused: el.paused }; },

      /* M-1 + M-2 + M-3 */
      seek: function (args) {
        var pos = args && args.position;
        if (typeof pos !== 'number' || !isFinite(pos)) fail('invalid', 'seek: position must be a number of seconds');
        if (pos < 0 || pos > el.duration) {
          fail('plugin.position_out_of_range',
            'seek: ' + pos + 's is outside the 0..' + el.duration.toFixed(2) + 's of this media');
        }
        var waiter = confirmOn('seeked', function () {
          var delta = Math.abs(el.currentTime - pos);
          if (delta > TOLERANCE_S) return { ok: false };
          return { ok: true, value: { ok: true, position: el.currentTime, requested: pos,
                                      tolerance_s: TOLERANCE_S, confirmed_by: 'seeked' } };
        });
        el.currentTime = pos;
        return waiter;
      },

      setRate: function (args) {
        var r = args && args.rate;
        if (typeof r !== 'number' || r <= 0) fail('invalid', 'rate must be a positive multiplier');
        var waiter = confirmOn('ratechange', function () {
          return Math.abs(el.playbackRate - r) < 0.001
            ? { ok: true, value: { ok: true, rate: el.playbackRate, confirmed_by: 'ratechange' } }
            : { ok: false };
        });
        el.playbackRate = r;
        return waiter;
      },

      /* M-4. A track change emits no settle event of its own in every
         browser, so this one is 15.12.2 rule 2: the plugin observes
         the effect it asked for, inside its own tolerance, and refuses
         to resolve otherwise. */
      setTextTrack: function (args) {
        var lang = args && args.lang;
        var found = null;
        for (var i = 0; i < el.textTracks.length; i++) {
          var t = el.textTracks[i];
          if (t.language === lang) { t.mode = 'showing'; found = t; }
          else t.mode = 'disabled';
        }
        if (!found && lang !== 'off') {
          fail('plugin.track_not_available',
            'no text track with language "' + lang + '" on this media');
        }
        sync();
        if (activeTrack() !== (lang === 'off' ? null : lang)) {
          fail('plugin.effect_not_confirmed', 'the track did not become active');
        }
        return { ok: true, track: activeTrack(), confirmed_by: 'observed state' };
      },

      /* ---- state ---- */
      position: function () { return el.currentTime; },
      duration: function () { return el.duration; },
      paused: function () { return el.paused; },
      rate: function () { return el.playbackRate; },
      track: function () { return activeTrack(); },

      /* M-6: the measurement behind the declared limit. The native
         control bar of <video controls> lives in a user-agent shadow
         root: no node of it is reachable from the document. */
      nativeBarAddressableNodes: function () {
        return nativeEl ? nativeEl.querySelectorAll('*').length : -1;
      },

      _el: el,
      _sync: sync
    };
  }

  function buildManifest(duration) {
    return {
      slug: 'media.player',
      label: 'Audio player',
      hint: 'A bare media element driven through the extension contract. The instant is an argument, not a name.',
      verbs: {
        'media.play': {
          backend: 'sdk-call', handle: 'mediaplayer', path: 'play', mode: 'invoke',
          label: 'Play', hint: 'Starts playback from the current position'
        },
        'media.pause': {
          backend: 'sdk-call', handle: 'mediaplayer', path: 'pause', mode: 'invoke',
          label: 'Pause',
          hint: 'The same effect the browser native control bar has, through a door that exists'
        },
        'media.seek': {
          backend: 'sdk-call', handle: 'mediaplayer', path: 'seek', mode: 'invoke',
          label: 'Go to an instant',
          hint: 'Confirmed by the media element own seeked event, within 0.25 s',
          params: [
            { name: 'position', type: 'number', required: true, unit: 'second',
              min: 0, max: Math.floor(duration),
              label: 'Position', hint: 'Seconds from the start. 244 would be minute four, second four.' }
          ]
        },
        'media.rate': {
          backend: 'sdk-call', handle: 'mediaplayer', path: 'setRate', mode: 'invoke',
          label: 'Change the speed',
          hint: 'Confirmed by the ratechange event',
          params: [
            { name: 'rate', type: 'number', required: true, unit: 'multiplier',
              min: 0.25, max: 4, label: 'Speed', hint: '1 is normal, 1.5 is half again as fast' }
          ]
        },
        'media.text_track': {
          backend: 'sdk-call', handle: 'mediaplayer', path: 'setTextTrack', mode: 'invoke',
          label: 'Choose the subtitles',
          hint: 'Takes a BCP 47 language tag, or off',
          params: [
            { name: 'lang', type: 'string', required: true, enum: ['en', 'de', 'off'],
              label: 'Subtitle language', hint: 'BCP 47 tag of the track to show' }
          ]
        }
      },
      state: {
        'media.position': [
          { backend: 'sdk-call', handle: 'mediaplayer', path: 'position', mode: 'invoke',
            label: 'Current position', unit: 'second' },
          { backend: 'dom-mirror', selector: '[data-mirror="position"]', extract: 'attribute:data-value' }
        ],
        'media.duration': [
          { backend: 'sdk-call', handle: 'mediaplayer', path: 'duration', mode: 'invoke',
            label: 'Duration', unit: 'second' }
        ],
        'media.paused': [
          { backend: 'sdk-call', handle: 'mediaplayer', path: 'paused', mode: 'invoke',
            label: 'Paused' },
          { backend: 'dom-mirror', selector: '[data-mirror="paused"]', extract: 'attribute:data-value' }
        ],
        'media.rate': [
          { backend: 'sdk-call', handle: 'mediaplayer', path: 'rate', mode: 'invoke',
            label: 'Speed', unit: 'multiplier' }
        ],
        'media.track': [
          { backend: 'sdk-call', handle: 'mediaplayer', path: 'track', mode: 'invoke',
            label: 'Active subtitle track' },
          { backend: 'dom-mirror', selector: '[data-mirror="track"]', extract: 'attribute:data-value' }
        ],
        'media.native_bar_nodes': [
          { backend: 'sdk-call', handle: 'mediaplayer', path: 'nativeBarAddressableNodes',
            mode: 'invoke',
            label: 'Addressable nodes inside the browser native control bar', unit: 'nodes' }
        ]
      },
      events: {
        /* The media element IS an event target: emitter-listen reaches
           it with addEventListener, no polling and no mirror node. */
        'media.seeked': {
          backend: 'emitter-listen', handle: 'mediaplayer.el', event: 'seeked',
          observe: ['media.position'],
          label: 'The player finished seeking'
        },
        'media.rate_changed': {
          backend: 'emitter-listen', handle: 'mediaplayer.el', event: 'ratechange',
          observe: ['media.rate'],
          label: 'The speed settled'
        }
      }
    };
  }

  global.MediaNacPlugin = {
    SUBTITLES: SUBTITLES,
    TOLERANCE_S: TOLERANCE_S,
    makeWavDataUri: makeWavDataUri,
    makeVttUrl: makeVttUrl,

    install: function (opts) {
      if (!global.NAC || typeof global.NAC.registerApiHandle !== 'function') {
        throw new Error('media-nac-plugin needs NAC3 >= 2.6 (NAC.registerApiHandle)');
      }
      var glue = makeGlue(opts.media, opts.nativeMedia, opts.mirrors || {});
      global.NAC.registerApiHandle('mediaplayer', glue);
      global.NAC.registerApiHandle('mediaplayer.el', opts.media);
      global.NAC.registerPlugin('media.player', buildManifest(opts.media.duration || 12));
      return glue;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
