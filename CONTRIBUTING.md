# Contributing

Thanks for helping improve the AI Client Onboarding Builder.

## Ground rules

- Keep it browser-only: no server, no analytics, no external scripts or stylesheets. CI checks this.
- Keep the logic in `lib.js` as pure functions and add a test in `tests/` for any change to it.
- Use Australian English and plain language.
- Never add copy that asks clients for passwords or codes, or that makes promises or guarantees.

## Making a change

1. Run `npm test` and make sure every test passes.
2. Open the app with `python3 -m http.server 8080` and check it on a phone-width window, in light and dark mode.
3. Open a pull request that says what changed and why.

For security problems, follow [SECURITY.md](SECURITY.md) instead of opening an issue.
