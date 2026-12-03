# AI Client Onboarding Builder

A free onboarding builder for Australian sole traders. When a client says yes, it turns your start date and milestones into a dated welcome message, your own onboarding checklist and a calendar file, so the client knows what happens next and you don't forget a step.

**[Open the app](https://joshuawayzwright.github.io/ai-client-onboarding/)**

![The app with a web design onboarding plan filled in](screenshot.png)

## Features

- Six starting points: general service, cleaning, trades, web or design, bookkeeping or admin, coaching or consulting. Everything is editable.
- Timeline counted from day 0, in calendar days or business days only (weekends skipped)
- Warns when a milestone lands on a weekend
- Warns if you ask the client for passwords, PINs or codes, and tells the client not to send them
- Client-facing welcome message: timeline, what you need from them (with a due date), access, contact details and payment note
- Your own checklist with tick boxes, plus a reminder to remove access when the job ends
- Calendar file (`.ics`) with each milestone as an all-day event, for Google Calendar, Outlook or Apple Calendar
- Copy, download as `.txt`, or print / save as PDF
- An AI prompt that tidies your wording without changing dates or payment terms
- Works on phones, in light and dark mode

## Privacy

Everything runs in your browser. The app has no server, accounts, cookies, analytics or tracking, and it doesn't send what you type anywhere. Nothing is saved: close the tab and it's gone. A strict Content Security Policy blocks the page from loading anything from other sites.

## What "AI" means here

This app **doesn't call an AI model**. It builds the plan and text itself, then gives you a ready-to-paste prompt for the AI assistant you already use (ChatGPT, Claude, Gemini and so on). The prompt tells the assistant not to change dates or payment terms, not to add promises, and not to ask for passwords.

## Limits

- Business-days mode skips weekends only. It doesn't know public holidays, which differ by state. Check dates around Christmas, New Year and Easter.
- It's a planning aid, not legal advice. It doesn't write contracts or terms of service.

## Run it yourself

No build step and no dependencies.

```bash
git clone https://github.com/joshuawayzwright/ai-client-onboarding.git
cd ai-client-onboarding
python3 -m http.server 8080   # then open http://localhost:8080
```

You can also just open `index.html` in a browser.

## Tests

```bash
npm test      # or: node --test "tests/*.test.js"
```

The tests cover the logic in `lib.js`: dates and business days, validation, warnings, text output, calendar file format (RFC 5545 escaping and folding) and every preset. CI runs them on every push and pull request.

## Files

| File | What it does |
|---|---|
| `index.html` | The page |
| `lib.js` | Plan logic, presets and text and calendar output (pure functions, tested) |
| `app.js` | Connects the form to `lib.js` |
| `style.css` | Styles, light and dark mode, print layout |
| `tests/` | Unit tests (Node's built-in test runner) |

## Licence

[MIT](LICENSE). Made by [Joshua Wright](https://github.com/joshuawayzwright) for [The Solo Service Provider](https://thesoloserviceprovider.com.au/), which has more toolkits for sole traders.
