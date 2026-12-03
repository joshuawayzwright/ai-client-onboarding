/* Onboarding plan logic and text output. Pure functions: no DOM, no network. */
(function (root) {
  'use strict';

  var MAX_DAY = 365;
  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SECRET_WORDS = /\b(passwords?(?! manager)|passcodes?|pins?|login details|2fa codes?|one[- ]time codes?|security codes?)\b/i;

  /* Starting points for common sole-trader services. Every line is editable in the app. */
  var PRESETS = {
    general: {
      label: 'General service',
      needs: 'Best contact name and phone number\nWhat a great result looks like for you\nAny deadlines or dates to work around',
      access: '',
      milestones: [
        { day: 0, task: 'Welcome message and onboarding checklist sent' },
        { day: 2, task: 'Kick-off call to confirm goals and scope' },
        { day: 5, task: 'Work starts' },
        { day: 14, task: 'Check-in: progress and any changes' }
      ]
    },
    cleaning: {
      label: 'Cleaning',
      needs: 'Property address and parking details\nHow I get in (key, lockbox or someone home)\nPets, alarms or rooms to skip\nProducts or surfaces to avoid',
      access: 'Key or lockbox arrangement\nAlarm instructions (tell me in person or by phone)',
      milestones: [
        { day: 0, task: 'Welcome message and onboarding checklist sent' },
        { day: 2, task: 'Walk-through of the property' },
        { day: 4, task: 'First clean' },
        { day: 5, task: 'Follow-up: anything to adjust?' }
      ]
    },
    trades: {
      label: 'Trades and repairs',
      needs: 'Site address and access times\nPhotos of the area or problem\nPreferred colours, fittings or finishes\nWho can approve changes on the day',
      access: 'Gate, garage or side access\nWater and power on site',
      milestones: [
        { day: 0, task: 'Welcome message and onboarding checklist sent' },
        { day: 1, task: 'Site visit and measure-up' },
        { day: 3, task: 'Materials ordered' },
        { day: 7, task: 'Work starts on site' },
        { day: 10, task: 'Final walk-through and sign-off' }
      ]
    },
    web: {
      label: 'Web or design',
      needs: 'Logo files and brand colours\nText and photos for each page\nThree websites you like, and why\nWho gives final approval',
      access: 'Domain registrar (add me as a user or delegate)\nHosting account (add me as a user)\nGoogle Business Profile (add me as a manager)',
      milestones: [
        { day: 0, task: 'Welcome message and onboarding checklist sent' },
        { day: 2, task: 'Kick-off call' },
        { day: 7, task: 'Content and files due from you' },
        { day: 14, task: 'First draft ready for review' },
        { day: 21, task: 'Changes round complete' },
        { day: 28, task: 'Launch' }
      ]
    },
    bookkeeping: {
      label: 'Bookkeeping or admin',
      needs: 'ABN and GST registration status\nLast lodged BAS (if any)\nList of bank accounts and cards used for the business\nKey dates: BAS due dates, payroll days',
      access: 'Accounting software (invite me as an adviser or user)\nBank feeds (read-only access through your software)',
      milestones: [
        { day: 0, task: 'Welcome message and onboarding checklist sent' },
        { day: 3, task: 'Access to accounting software set up' },
        { day: 7, task: 'Catch-up review of transactions' },
        { day: 14, task: 'First monthly summary sent' }
      ]
    },
    coaching: {
      label: 'Coaching or consulting',
      needs: 'Your top three goals for the next 90 days\nWhat you have already tried\nBest days and times for sessions',
      access: 'Shared folder for notes and resources',
      milestones: [
        { day: 0, task: 'Welcome message and intake questions sent' },
        { day: 3, task: 'Intake questions due' },
        { day: 7, task: 'First session' },
        { day: 30, task: 'Progress review' }
      ]
    }
  };

  function splitLines(text) {
    return String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function parseIso(isoDate) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return d;
  }

  function toIso(d) { return d.toISOString().slice(0, 10); }

  function isValidDate(isoDate) { return parseIso(isoDate) !== null; }

  function addDays(isoDate, days) {
    var d = parseIso(isoDate);
    if (!d) return '';
    d.setUTCDate(d.getUTCDate() + Number(days || 0));
    return toIso(d);
  }

  function isWeekend(isoDate) {
    var d = parseIso(isoDate);
    if (!d) return false;
    var w = d.getUTCDay();
    return w === 0 || w === 6;
  }

  /* Counts Monday to Friday only. A weekend start rolls forward to Monday for day 0. Public holidays are not known here. */
  function addBusinessDays(isoDate, days) {
    var d = parseIso(isoDate);
    if (!d) return '';
    while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
    var left = Number(days || 0);
    while (left > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) left -= 1;
    }
    return toIso(d);
  }

  function formatDate(isoDate) {
    var d = parseIso(isoDate);
    if (!d) return String(isoDate || '');
    return WEEKDAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }

  function mentionsSecrets(text) { return SECRET_WORDS.test(String(text || '')); }

  /**
   * milestones: [{ day, task }] where day counts from the start date (day 0).
   * Returns dated, sorted milestones plus errors (block output) and warnings (advice).
   */
  function buildPlan(details, milestones) {
    var d = details || {};
    var errors = [];
    var warnings = [];
    var rows = [];
    var rowErrors = 0;
    var startOk = isValidDate(d.startDate);
    if (!startOk) errors.push('Choose a start date.');

    (milestones || []).forEach(function (m, index) {
      var task = String(m.task || '').trim();
      var rawDay = m.day == null ? '' : String(m.day).trim();
      var label = 'Milestone ' + (index + 1);
      if (!task && rawDay === '') return; // ignore fully empty rows
      var day = Number(rawDay);
      var dayOk = rawDay !== '' && Number.isInteger(day) && day >= 0 && day <= MAX_DAY;
      if (!task) { errors.push(label + ': add what happens.'); rowErrors += 1; }
      if (!dayOk) { errors.push(label + ': day must be a whole number from 0 to ' + MAX_DAY + '.'); rowErrors += 1; }
      if (task && dayOk) rows.push({ day: day, task: task, order: index });
    });
    if (rows.length === 0 && rowErrors === 0) errors.push('Add at least one milestone.');

    rows.sort(function (a, b) { return a.day - b.day || a.order - b.order; });
    var dated = rows.map(function (r) {
      var date = startOk ? (d.businessDaysOnly ? addBusinessDays(d.startDate, r.day) : addDays(d.startDate, r.day)) : '';
      return { day: r.day, task: r.task, date: date, weekend: date ? isWeekend(date) : false };
    });

    var weekendCount = dated.filter(function (r) { return r.weekend; }).length;
    if (weekendCount > 0) {
      warnings.push(weekendCount + ' milestone' + (weekendCount === 1 ? ' falls' : 's fall') + ' on a weekend. Tick "Business days only" or change the day.');
    }
    if (mentionsSecrets(d.access) || mentionsSecrets(d.needs)) {
      warnings.push('Don\'t ask clients to send passwords or codes by email or text. Ask them to add you as a user, or share through a password manager.');
    }
    return { milestones: dated, errors: errors, warnings: warnings };
  }

  function bullets(lines, prefix) {
    return lines.map(function (l) { return (prefix || '  - ') + l; });
  }

  function buildWelcomeText(details, plan) {
    var d = details || {};
    var client = String(d.clientName || '').trim() || '[Client]';
    var business = String(d.businessName || '').trim() || '[Your business]';
    var service = String(d.serviceName || '').trim();
    var out = [];
    out.push('Subject: Welcome aboard' + (service ? ': next steps for ' + service : ': your next steps'));
    out.push('');
    out.push('Hi ' + client + ',');
    out.push('');
    out.push('Thanks for choosing ' + business + '. Here\'s what happens next, so you know what to expect and when.');

    if (plan.milestones.length) {
      out.push('');
      out.push('WHAT HAPPENS WHEN');
      plan.milestones.forEach(function (m) {
        out.push('  ' + (m.date ? formatDate(m.date) : 'Day ' + m.day) + ': ' + m.task);
      });
    }

    var needs = splitLines(d.needs);
    if (needs.length) {
      out.push('');
      out.push('WHAT I NEED FROM YOU' + (d.needsBy ? ' (by ' + formatDate(d.needsBy) + ')' : ''));
      out.push.apply(out, bullets(needs));
    }

    var access = splitLines(d.access);
    if (access.length) {
      out.push('');
      out.push('ACCESS I\'LL NEED');
      out.push.apply(out, bullets(access));
      out.push('  Please don\'t send passwords or codes by email or text. I\'ll walk you through a secure way to share access.');
    }

    var contact = [];
    if (d.channel) contact.push('  Best way to reach me: ' + String(d.channel).trim());
    if (d.responseTime) contact.push('  I usually reply ' + String(d.responseTime).trim());
    if (d.businessHours) contact.push('  My hours: ' + String(d.businessHours).trim());
    if (contact.length) {
      out.push('');
      out.push('STAYING IN TOUCH');
      out.push.apply(out, contact);
    }

    if (String(d.paymentNote || '').trim()) {
      out.push('');
      out.push('PAYMENT');
      out.push('  ' + String(d.paymentNote).trim());
    }

    out.push('');
    out.push('If anything here doesn\'t look right, just reply and let me know.');
    out.push('');
    if (String(d.ownerName || '').trim()) out.push(String(d.ownerName).trim());
    out.push(business);
    if (String(d.contactLine || '').trim()) out.push(String(d.contactLine).trim());
    return out.join('\n');
  }

  function buildChecklistText(details, plan) {
    var d = details || {};
    var client = String(d.clientName || '').trim() || '[Client]';
    var out = [];
    out.push('ONBOARDING CHECKLIST: ' + client + (d.serviceName ? ' (' + String(d.serviceName).trim() + ')' : ''));
    if (isValidDate(d.startDate)) out.push('Start (day 0): ' + formatDate(d.startDate) + (d.businessDaysOnly ? ' · business days only' : ''));
    out.push('');
    out.push('BEFORE YOU START');
    out.push('  [ ] Scope, price and payment terms agreed in writing');
    out.push('  [ ] Client details saved in your records (only what you need)');
    out.push('  [ ] Welcome message sent');
    out.push('');
    out.push('TIMELINE');
    plan.milestones.forEach(function (m) {
      out.push('  [ ] ' + (m.date ? formatDate(m.date) : 'Day ' + m.day) + ' (day ' + m.day + '): ' + m.task + (m.weekend ? '  ⚠ weekend' : ''));
    });
    var needs = splitLines(d.needs);
    if (needs.length) {
      out.push('');
      out.push('COLLECT FROM CLIENT' + (d.needsBy ? ' (by ' + formatDate(d.needsBy) + ')' : ''));
      out.push.apply(out, bullets(needs, '  [ ] '));
    }
    var access = splitLines(d.access);
    if (access.length) {
      out.push('');
      out.push('ACCESS TO SET UP');
      out.push.apply(out, bullets(access, '  [ ] '));
      out.push('  [ ] Record who has access, and remove it when the job ends');
    }
    return out.join('\n');
  }

  /* RFC 5545 text escaping and line folding (75 octets, UTF-8 aware). */
  function icsEscape(text) {
    return String(text || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }

  function utf8Length(ch) {
    var c = ch.codePointAt(0);
    return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }

  function icsFold(line) {
    var parts = [];
    var current = '';
    var bytes = 0;
    Array.from(line).forEach(function (ch) {
      var n = utf8Length(ch);
      var limit = parts.length ? 74 : 75; // continuation lines start with a space
      if (bytes + n > limit) { parts.push(current); current = ''; bytes = 0; }
      current += ch;
      bytes += n;
    });
    parts.push(current);
    return parts.join('\r\n ');
  }

  function slug(text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'client';
  }

  function stamp(nowIso) {
    var d = new Date(nowIso || Date.now());
    if (isNaN(d.getTime())) d = new Date(0);
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function buildIcs(details, plan, nowIso) {
    var d = details || {};
    var client = String(d.clientName || '').trim() || 'Client';
    var dtstamp = stamp(nowIso);
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Solo Service Provider//AI Client Onboarding Builder//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    plan.milestones.forEach(function (m, i) {
      if (!m.date) return;
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + m.date.replace(/-/g, '') + '-' + i + '-' + slug(client) + '@ai-client-onboarding');
      lines.push('DTSTAMP:' + dtstamp);
      lines.push('DTSTART;VALUE=DATE:' + m.date.replace(/-/g, ''));
      lines.push('DTEND;VALUE=DATE:' + addDays(m.date, 1).replace(/-/g, ''));
      lines.push('SUMMARY:' + icsEscape(client + ': ' + m.task));
      if (d.serviceName) lines.push('DESCRIPTION:' + icsEscape('Onboarding day ' + m.day + ' for ' + String(d.serviceName).trim()));
      lines.push('TRANSP:TRANSPARENT');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(icsFold).join('\r\n') + '\r\n';
  }

  function buildAiPrompt(details, plan) {
    return [
      'You are helping an Australian sole trader welcome a new client.',
      'Rewrite the welcome message below so it is warm, clear and easy to act on. Keep it short enough to read on a phone.',
      'Do NOT change any dates, prices or payment terms. Do NOT add promises, guarantees, services or deadlines that are not listed.',
      'Do NOT ask the client to send passwords, PINs or codes by email or text.',
      'After the rewrite, list anything missing that commonly causes confusion at the start of a job, as questions for the sole trader to answer.',
      'Use Australian English.',
      '',
      '--- WELCOME MESSAGE DRAFT ---',
      buildWelcomeText(details, plan)
    ].join('\n');
  }

  var api = {
    PRESETS: PRESETS,
    MAX_DAY: MAX_DAY,
    splitLines: splitLines,
    isValidDate: isValidDate,
    addDays: addDays,
    addBusinessDays: addBusinessDays,
    isWeekend: isWeekend,
    formatDate: formatDate,
    mentionsSecrets: mentionsSecrets,
    buildPlan: buildPlan,
    buildWelcomeText: buildWelcomeText,
    buildChecklistText: buildChecklistText,
    icsEscape: icsEscape,
    icsFold: icsFold,
    buildIcs: buildIcs,
    buildAiPrompt: buildAiPrompt
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OnboardLib = api;
})(this);
