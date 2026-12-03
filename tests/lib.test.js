const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib.js');

const base = {
  businessName: 'Gold Coast Gardens', ownerName: 'Alex', contactLine: '0400 000 000',
  clientName: 'Sam Lee', serviceName: 'Fortnightly garden care', startDate: '2026-12-04'
};

test('dates: validation, adding days across month and year, readable format', () => {
  assert.ok(L.isValidDate('2028-02-29'));
  assert.ok(!L.isValidDate('2027-02-29'));
  assert.ok(!L.isValidDate('04/12/2026'));
  assert.equal(L.addDays('2026-12-28', 7), '2027-01-04');
  assert.equal(L.formatDate('2026-12-04'), 'Fri 4 Dec 2026');
  assert.equal(L.addDays('nope', 1), '');
});

test('business days skip weekends and roll a weekend start to Monday', () => {
  assert.equal(L.addBusinessDays('2026-12-04', 1), '2026-12-07'); // Fri + 1 = Mon
  assert.equal(L.addBusinessDays('2026-12-04', 5), '2026-12-11');
  assert.equal(L.addBusinessDays('2026-12-05', 0), '2026-12-07'); // Sat start -> Mon
  assert.equal(L.addBusinessDays('2026-12-24', 3), '2026-12-29'); // public holidays are not skipped
});

test('plan sorts milestones by day, keeps entry order for ties, and dates them', () => {
  const plan = L.buildPlan(base, [
    { day: 7, task: 'Second visit' },
    { day: '0', task: 'Welcome sent' },
    { day: 7, task: 'Invoice' },
    { day: '', task: '' }
  ]);
  assert.deepEqual(plan.errors, []);
  assert.deepEqual(plan.milestones.map(m => m.task), ['Welcome sent', 'Second visit', 'Invoice']);
  assert.equal(plan.milestones[1].date, '2026-12-11');
});

test('invalid milestones are reported and left out', () => {
  const plan = L.buildPlan(base, [
    { day: -1, task: 'Too early' },
    { day: 2.5, task: 'Half day' },
    { day: 400, task: 'Too late' },
    { day: 3, task: '' },
    { day: 1, task: 'OK' }
  ]);
  assert.equal(plan.milestones.length, 1);
  assert.equal(plan.errors.length, 4);
  assert.match(plan.errors[0], /Milestone 1: day must be a whole number from 0 to 365/);
  assert.match(plan.errors[3], /Milestone 4: add what happens/);
});

test('missing start date and empty timeline are both reported', () => {
  const plan = L.buildPlan({}, []);
  assert.deepEqual(plan.errors, ['Choose a start date.', 'Add at least one milestone.']);
});

test('weekend milestones warn, unless business days only is on', () => {
  const ms = [{ day: 1, task: 'Saturday job' }];
  assert.match(L.buildPlan(base, ms).warnings[0], /1 milestone falls on a weekend/);
  const plan = L.buildPlan(Object.assign({}, base, { businessDaysOnly: true }), ms);
  assert.deepEqual(plan.warnings, []);
  assert.equal(plan.milestones[0].date, '2026-12-07');
});

test('asking for passwords or codes triggers a warning; a password manager does not', () => {
  assert.ok(L.mentionsSecrets('Send me your Xero password'));
  assert.ok(L.mentionsSecrets('bank PIN'));
  assert.ok(L.mentionsSecrets('the 2FA code'));
  assert.ok(!L.mentionsSecrets('Share through your password manager'));
  assert.ok(!L.mentionsSecrets('Add me as a user'));
  const plan = L.buildPlan(Object.assign({}, base, { access: 'Website password' }), [{ day: 0, task: 'Go' }]);
  assert.match(plan.warnings.join(' '), /Don't ask clients to send passwords/);
});

test('welcome message includes dated timeline, needs, access advice and sign-off', () => {
  const d = Object.assign({}, base, {
    needs: 'Gate code arrangement\nPhotos of the yard', needsBy: '2026-12-06', access: 'Side gate',
    channel: 'Text', responseTime: 'within 1 business day', paymentNote: 'Invoice after each visit, due in 7 days.'
  });
  const plan = L.buildPlan(d, [{ day: 0, task: 'Welcome sent' }, { day: 3, task: 'First visit' }]);
  const text = L.buildWelcomeText(d, plan);
  assert.match(text, /^Subject: Welcome aboard: next steps for Fortnightly garden care/);
  assert.match(text, /Hi Sam Lee,/);
  assert.match(text, /Mon 7 Dec 2026: First visit/);
  assert.match(text, /WHAT I NEED FROM YOU \(by Sun 6 Dec 2026\)\n  - Gate code arrangement/);
  assert.match(text, /Please don't send passwords or codes by email or text/);
  assert.match(text, /I usually reply within 1 business day/);
  assert.match(text, /PAYMENT\n  Invoice after each visit, due in 7 days\./);
  assert.match(text, /Alex\nGold Coast Gardens\n0400 000 000$/);
});

test('welcome message leaves out empty sections and uses placeholders', () => {
  const plan = L.buildPlan({ startDate: '2026-12-04' }, [{ day: 0, task: 'Start' }]);
  const text = L.buildWelcomeText({ startDate: '2026-12-04' }, plan);
  assert.match(text, /Hi \[Client\],/);
  assert.doesNotMatch(text, /ACCESS|PAYMENT|STAYING IN TOUCH|WHAT I NEED/);
});

test('checklist has tick boxes, day numbers, weekend flags and an access clean-up step', () => {
  const d = Object.assign({}, base, { needs: 'Photos', access: 'Hosting account' });
  const plan = L.buildPlan(d, [{ day: 1, task: 'Visit' }]);
  const text = L.buildChecklistText(d, plan);
  assert.match(text, /ONBOARDING CHECKLIST: Sam Lee \(Fortnightly garden care\)/);
  assert.match(text, /\[ \] Sat 5 Dec 2026 \(day 1\): Visit  ⚠ weekend/);
  assert.match(text, /COLLECT FROM CLIENT\n  \[ \] Photos/);
  assert.match(text, /remove it when the job ends/);
});

test('ics escaping and UTF-8 aware folding follow RFC 5545', () => {
  assert.equal(L.icsEscape('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const long = 'SUMMARY:' + 'é'.repeat(80);
  const folded = L.icsFold(long);
  folded.split('\r\n').forEach((line) => assert.ok(Buffer.byteLength(line, 'utf8') <= 75));
  assert.equal(folded.split('\r\n').map((l, i) => (i ? l.slice(1) : l)).join(''), long);
});

test('ics file has one all-day event per milestone with a stable UID and CRLF endings', () => {
  const plan = L.buildPlan(base, [{ day: 0, task: 'Welcome, sent' }, { day: 27, task: 'Review' }]);
  const ics = L.buildIcs(base, plan, '2026-12-03T09:30:15.123Z');
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.match(ics, /DTSTAMP:20261203T093015Z/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.match(ics, /UID:20261204-0-sam-lee@ai-client-onboarding/);
  assert.match(ics, /SUMMARY:Sam Lee: Welcome\\, sent/);
  assert.ok(!/[^\r]\n/.test(ics), 'every line ends with CRLF');
});

test('AI prompt forbids changing dates or asking for passwords, and includes the draft', () => {
  const plan = L.buildPlan(base, [{ day: 0, task: 'Start' }]);
  const prompt = L.buildAiPrompt(base, plan);
  assert.match(prompt, /Do NOT change any dates, prices or payment terms/);
  assert.match(prompt, /Do NOT ask the client to send passwords/);
  assert.match(prompt, /--- WELCOME MESSAGE DRAFT ---\nSubject:/);
});

test('every preset produces a valid plan with no errors', () => {
  Object.keys(L.PRESETS).forEach((key) => {
    const p = L.PRESETS[key];
    const plan = L.buildPlan(Object.assign({}, base, { needs: p.needs, access: p.access }), p.milestones);
    assert.deepEqual(plan.errors, [], key);
    assert.ok(!plan.warnings.some((w) => /passwords/.test(w)), key + ' preset should not ask for secrets');
  });
});
