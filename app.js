(function () {
  'use strict';
  var L = window.OnboardLib;
  var $ = function (id) { return document.getElementById(id); };
  var fields = ['businessName', 'ownerName', 'contactLine', 'clientName', 'serviceName', 'startDate', 'needsBy',
    'needs', 'access', 'channel', 'responseTime', 'businessHours', 'paymentNote'];
  var listEl = $('milestones');
  var rowCount = 0;
  var view = 'welcome';
  var current = { welcome: '', checklist: '', prompt: '', ics: '', plan: null };

  function addMilestone(values) {
    values = values || {};
    rowCount += 1;
    var n = rowCount;
    var row = document.createElement('div');
    row.className = 'milestone';
    row.innerHTML =
      '<div><label for="m-day' + n + '">Day</label><input id="m-day' + n + '" data-k="day" type="number" min="0" max="' + L.MAX_DAY + '" step="1" inputmode="numeric"></div>' +
      '<div><label for="m-task' + n + '">What happens</label><input id="m-task' + n + '" data-k="task"></div>' +
      '<div><button type="button" class="link" aria-label="Remove milestone">Remove</button></div>';
    row.querySelector('[data-k=day]').value = values.day == null ? '' : values.day;
    row.querySelector('[data-k=task]').value = values.task || '';
    row.querySelector('button').addEventListener('click', function () { row.remove(); render(); });
    listEl.appendChild(row);
  }

  function readMilestones() {
    return Array.prototype.map.call(listEl.querySelectorAll('.milestone'), function (row) {
      return { day: row.querySelector('[data-k=day]').value, task: row.querySelector('[data-k=task]').value };
    });
  }

  function readDetails() {
    var d = {};
    fields.forEach(function (f) { d[f] = $(f).value; });
    d.businessDaysOnly = $('businessDaysOnly').checked;
    return d;
  }

  function shortDate(iso) { return iso ? L.formatDate(iso).replace(/ \d{4}$/, '') : '–'; }

  function render() {
    var d = readDetails();
    var plan = L.buildPlan(d, readMilestones());
    current.plan = plan;
    current.welcome = L.buildWelcomeText(d, plan);
    current.checklist = L.buildChecklistText(d, plan);
    current.prompt = L.buildAiPrompt(d, plan);
    var ms = plan.milestones;
    $('s-count').textContent = String(ms.length);
    $('s-first').textContent = ms.length ? shortDate(ms[0].date) : '–';
    $('s-last').textContent = ms.length ? shortDate(ms[ms.length - 1].date) : '–';
    $('errors').textContent = plan.errors.join(' ');
    $('warnings').textContent = plan.warnings.join(' ');
    $('output').textContent = view === 'welcome' ? current.welcome : current.checklist;
  }

  function setView(next) {
    view = next;
    ['welcome', 'checklist'].forEach(function (v) {
      var tab = $('tab-' + v);
      var on = v === view;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.tabIndex = on ? 0 : -1;
    });
    $('output').setAttribute('aria-labelledby', 'tab-' + view);
    render();
  }

  function say(msg) { $('status').textContent = msg; }

  function copy(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { say(done); }, function () { say('Copy blocked: select the text and copy it instead.'); });
    } else {
      say('Copy isn\'t available here: select the text and copy it instead.');
    }
  }

  function fileBase() {
    var client = $('clientName').value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return 'onboarding' + (client ? '-' + client : '');
  }

  function save(name, text, type) {
    var url = URL.createObjectURL(new Blob([text], { type: type }));
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    say('Downloaded ' + name + '.');
  }

  function blocked() {
    if (current.plan && current.plan.errors.length) { say('Fix the problems above first.'); return true; }
    return false;
  }

  function applyPreset() {
    var p = L.PRESETS[$('preset').value];
    if (!p) return;
    var hasWork = $('needs').value.trim() || $('access').value.trim() ||
      readMilestones().some(function (m) { return m.task.trim(); });
    if (hasWork && !window.confirm('Replace your timeline, needs and access lists with the "' + p.label + '" starting point?')) return;
    $('needs').value = p.needs;
    $('access').value = p.access;
    listEl.textContent = '';
    p.milestones.forEach(addMilestone);
    render();
    say('Loaded the "' + p.label + '" starting point. Edit anything that doesn\'t fit.');
  }

  Object.keys(L.PRESETS).forEach(function (key) {
    var opt = document.createElement('option');
    opt.value = key;
    opt.textContent = L.PRESETS[key].label;
    $('preset').appendChild(opt);
  });
  (function () { // local date, not UTC: in Australia UTC is still yesterday until mid-morning
    var t = new Date();
    $('startDate').value = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  })();
  $('needs').value = L.PRESETS.general.needs;
  L.PRESETS.general.milestones.forEach(addMilestone);

  $('apply-preset').addEventListener('click', applyPreset);
  $('add-milestone').addEventListener('click', function () {
    addMilestone();
    render();
    listEl.lastChild.querySelector('input').focus();
  });
  $('onboard-form').addEventListener('input', function () { say(''); render(); });
  $('onboard-form').addEventListener('change', function (e) { if (e.target.id !== 'preset') render(); });
  $('onboard-form').addEventListener('submit', function (e) { e.preventDefault(); });
  $('tab-welcome').addEventListener('click', function () { setView('welcome'); });
  $('tab-checklist').addEventListener('click', function () { setView('checklist'); });
  document.querySelector('.tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var next = view === 'welcome' ? 'checklist' : 'welcome';
    setView(next);
    $('tab-' + next).focus();
    e.preventDefault();
  });
  $('copy').addEventListener('click', function () {
    if (blocked()) return;
    copy(view === 'welcome' ? current.welcome : current.checklist, view === 'welcome' ? 'Welcome message copied.' : 'Checklist copied.');
  });
  $('copy-ai').addEventListener('click', function () {
    if (blocked()) return;
    copy(current.prompt, 'AI prompt copied. Paste it into your AI assistant.');
  });
  $('download').addEventListener('click', function () {
    if (blocked()) return;
    save(fileBase() + '-' + view + '.txt', view === 'welcome' ? current.welcome : current.checklist, 'text/plain;charset=utf-8');
  });
  $('download-ics').addEventListener('click', function () {
    if (blocked()) return;
    save(fileBase() + '.ics', L.buildIcs(readDetails(), current.plan, new Date().toISOString()), 'text/calendar;charset=utf-8');
  });
  $('print').addEventListener('click', function () { window.print(); });
  render();
})();
