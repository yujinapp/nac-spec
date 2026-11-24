/**
 * tester-report.js -- thin client that gathers a tester
 * checklist form, posts the structured payload to
 * /api/v1/tester-reports/submit, auto-saves to localStorage
 * on every change, and -- if neither endpoint answers -- either
 * opens a mailto the PAGE declared (data-report-mailto) or hands the
 * tester their report back as a file. No address is hard-coded here:
 * see the note on mailtoTarget.
 *
 * Mounted by the markdown render pipeline (render_tester_doc.py).
 * Expects:
 *   <form id="tester-form" data-doc-slug="..." data-doc-lang="...">
 *     ... fieldsets per task with inputs named:
 *       task-N-status (radio: ok | error | skipped)
 *       task-N-comments (textarea)
 *     ... plus sign-off fields:
 *       sign-tester-name, sign-tester-email,
 *       sign-release-tag, sign-browser, sign-os, sign-device,
 *       sign-verdict, sign-rating, sign-free-form, sign-top-issues
 *     ... plus a honeypot input named "website"
 *     ... plus a <button type="submit">Submit</button>
 *     ... plus a <div class="tr-status" aria-live="polite"></div>
 */

(function () {
  'use strict';

  /* THE TWO ENDPOINTS, named for what they are and tried in the right
     order. Fixed 2026-11-24 (PND-071 / TF-E08).

     What was here until then: a constant called ENDPOINT_PRIMARY
     holding the SANDBOX (rpaforce.com/crm_desa) and one called
     ENDPOINT_SANDBOX holding PRODUCTION (yujin.app), with the sandbox
     tried first. The names were exactly inverted, and the comment
     above them admitted the swap back was pending. So a tester's
     report -- their name, their email, their free-form notes -- went
     to a development sandbox on a DIFFERENT domain before anything
     else was tried, from ten published checklist pages.

     Flipping the order is safe in both directions, which is why it
     does not need to wait for anything: _post throws on a non-ok
     response, so if production has no handler yet the chain falls
     through to the sandbox exactly as it does today. If production
     does have one, the reports stop taking a detour. The only thing
     that changes when the handler lands is that the fallback stops
     being used -- no code edit, no second swap to forget. */
  var ENDPOINT_PRODUCTION = 'https://yujin.app/api/v1/tester-reports/submit';
  var ENDPOINT_FALLBACK   = 'https://rpaforce.com/crm_desa/api/v1/tester-reports/submit';

  /* The email fallback address is READ FROM THE PAGE and defaults to
     nothing.

     It used to be a hard-coded personal gmail address, shipped in
     published JavaScript on ten pages -- harvestable by anyone and
     anything, and the wrong place for a project address. A page that
     wants the mailto fallback declares it:

       <form id="tester-form" data-report-mailto="reports@example.org">

     With no declaration there is no mailto, and the fallback hands the
     tester their own report as a file instead. That is the part that
     matters: whatever happens, the work they just did is not lost. */
  function mailtoTarget(form) {
    var v = form && form.getAttribute('data-report-mailto');
    return (v && v.indexOf('@') > 0) ? v : null;
  }

  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function init() {
    var form = $('tester-form');
    if (!form) return;

    var docSlug = form.getAttribute('data-doc-slug') || 'unknown';
    var docLang = form.getAttribute('data-doc-lang') || 'en';
    var storageKey = 'tester-report:' + docSlug + ':' + docLang;

    restore(form, storageKey);
    form.addEventListener('change',  function () { persist(form, storageKey); });
    form.addEventListener('input',   function () { persist(form, storageKey); });
    form.addEventListener('submit',  function (ev) { ev.preventDefault(); submit(form, docSlug, docLang, storageKey); });
  }

  function restore(form, storageKey) {
    try {
      var raw = localStorage.getItem(storageKey);
      if (!raw) return;
      var saved = JSON.parse(raw);
      Object.keys(saved).forEach(function (name) {
        var els = form.querySelectorAll('[name="' + cssEscape(name) + '"]');
        if (!els.length) return;
        var val = saved[name];
        if (els[0].type === 'radio') {
          Array.from(els).forEach(function (r) { r.checked = (r.value === val); });
        } else if (els[0].type === 'checkbox') {
          els[0].checked = !!val;
        } else {
          els[0].value = (val == null ? '' : String(val));
        }
      });
      showStatus(form, 'Borrador restaurado / draft restored', 'info');
    } catch (e) { /* corrupt local cache; ignore */ }
  }

  function persist(form, storageKey) {
    var data = collect(form);
    try {
      localStorage.setItem(storageKey, JSON.stringify(data.flat));
    } catch (e) { /* quota or private mode -- ignore */ }
  }

  function collect(form) {
    var flat = {};
    var tasks = {};
    var meta  = {};
    var inputs = $$('input,textarea,select', form);
    inputs.forEach(function (el) {
      var name = el.name;
      if (!name) return;
      var val;
      if (el.type === 'radio') {
        if (!el.checked) return;
        val = el.value;
      } else if (el.type === 'checkbox') {
        val = el.checked ? (el.value || true) : null;
      } else {
        val = el.value;
      }
      flat[name] = val;
      var m = name.match(/^task-(.+?)-(status|comments|notes)$/);
      if (m) {
        var key = m[1];
        var kind = m[2];
        if (!tasks[key]) tasks[key] = { id: key };
        tasks[key][kind] = val;
      } else if (name.indexOf('sign-') === 0) {
        meta[name.slice(5)] = val;
      } else {
        meta[name] = val;
      }
    });
    var answers = [];
    Object.keys(tasks).sort(_taskCmp).forEach(function (k) {
      answers.push(tasks[k]);
    });
    return { flat: flat, answers: answers, meta: meta };
  }

  function _taskCmp(a, b) {
    /* sort task ids numerically when possible: "V1" < "V10" */
    var ra = a.match(/(\d+)/);
    var rb = b.match(/(\d+)/);
    if (ra && rb) {
      var na = parseInt(ra[1], 10), nb = parseInt(rb[1], 10);
      if (na !== nb) return na - nb;
    }
    return a.localeCompare(b);
  }

  function submit(form, docSlug, docLang, storageKey) {
    var data = collect(form);
    if (data.meta.website) {
      /* Honeypot triggered -- silent. */
      showStatus(form, 'OK', 'success');
      return;
    }
    var payload = {
      doc_slug:         docSlug,
      doc_lang:         docLang,
      website:          '',
      release_tag:      data.meta['release-tag']  || '',
      tester_name:      data.meta['tester-name']  || '',
      tester_email:     data.meta['tester-email'] || '',
      browser:          data.meta['browser']      || '',
      os:               data.meta['os']           || '',
      device:           data.meta['device']       || '',
      overall_verdict:  data.meta['verdict']      || '',
      overall_rating:   data.meta['rating']       || '',
      free_form_feedback: data.meta['free-form']  || '',
      top_issues_text:    data.meta['top-issues'] || '',
      answers:          data.answers,
    };

    showStatus(form, 'Enviando reporte / sending...', 'info');
    var btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;

    postWithFallback(payload)
      .then(function (resp) {
        if (resp && resp.ok) {
          showStatus(form,
            (docLang === 'es'
              ? 'Gracias. Tu reporte fue enviado (ID #' + (resp.report_id || '?') + ').'
              : 'Thank you. Your report was submitted (ID #' + (resp.report_id || '?') + ').'),
            'success');
          try { localStorage.removeItem(storageKey); } catch (e) {}
        } else {
          throw new Error('non-ok response');
        }
      })
      .catch(function () {
        /* Neither endpoint answered. The tester just filled in a long
           checklist, so the one unacceptable outcome is losing it.
           Note that localStorage is NOT cleared on this path -- only a
           confirmed submission clears it. */
        var subject = '[Yujin tester] ' + docSlug + ' / ' + docLang;
        var bodyText = _formatPlainText(payload);
        var to = mailtoTarget(form);
        if (to) {
          showStatus(form,
            (docLang === 'es'
              ? 'No se pudo conectar al servidor. Abriendo tu cliente de email como respaldo...'
              : 'Could not reach the server. Opening your email client as fallback...'),
            'warning');
          window.location.href = 'mailto:' + to
            + '?subject=' + encodeURIComponent(subject)
            + '&body=' + encodeURIComponent(bodyText);
          return;
        }
        /* No address declared by this page: hand the report back as a
           file. Nothing is sent anywhere and nothing is lost. */
        var saved = _offerDownload(docSlug + '-' + docLang + '-tester-report.txt', bodyText);
        showStatus(form,
          (docLang === 'es'
            ? (saved
              ? 'No se pudo conectar al servidor. Te descargamos el reporte como archivo: mandalo por el canal que uses. Tus respuestas siguen guardadas en este navegador.'
              : 'No se pudo conectar al servidor. Tus respuestas siguen guardadas en este navegador; volve a intentar mas tarde.')
            : (saved
              ? 'Could not reach the server. Your report was downloaded as a file -- send it through whatever channel you use. Your answers are still saved in this browser.'
              : 'Could not reach the server. Your answers are still saved in this browser; try again later.')),
          'warning');
      })
      .finally(function () { if (btn) btn.disabled = false; });
  }

  function postWithFallback(payload) {
    return _post(ENDPOINT_PRODUCTION, payload).catch(function () {
      return _post(ENDPOINT_FALLBACK, payload);
    });
  }

  function _post(url, payload) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      mode: 'cors',
      credentials: 'omit',
    }).then(function (r) {
      if (!r.ok) throw new Error('http_' + r.status);
      return r.json();
    });
  }

  /* Hand the tester their own report. Returns false when the browser
     will not allow it, so the caller can tell them the truth rather
     than claim a download that did not happen. */
  function _offerDownload(filename, text) {
    try {
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 0);
      return true;
    } catch (e) {
      return false;
    }
  }

  function _formatPlainText(p) {
    var s = 'Tester report (fallback by email)\n\n';
    s += 'Doc:        ' + p.doc_slug + ' (' + p.doc_lang + ')\n';
    s += 'Release:    ' + p.release_tag + '\n';
    s += 'Tester:     ' + p.tester_name + ' <' + p.tester_email + '>\n';
    s += 'Browser:    ' + p.browser + ' on ' + p.os + ' (' + p.device + ')\n';
    s += 'Verdict:    ' + p.overall_verdict + ' rating=' + p.overall_rating + '\n\n';
    s += 'ANSWERS\n';
    (p.answers || []).forEach(function (a) {
      s += '  Task ' + a.id + ': ' + (a.status || '-');
      if (a.comments) s += '  -- ' + String(a.comments).replace(/\n/g, ' / ');
      s += '\n';
    });
    s += '\nTOP ISSUES\n' + (p.top_issues_text || '(none)') + '\n';
    s += '\nFREE-FORM\n'  + (p.free_form_feedback || '(none)') + '\n';
    return s;
  }

  function showStatus(form, msg, kind) {
    var el = form.querySelector('.tr-status');
    if (!el) return;
    el.textContent = msg;
    el.className = 'tr-status tr-status-' + (kind || 'info');
  }

  function cssEscape(s) {
    return String(s).replace(/(["\\\[\]:.])/g, '\\$1');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
