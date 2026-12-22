# Konsa Card? (working name)

Add your credit cards by name, pick where you're paying, and see which card gives the most back. No card numbers, no login. Everything stays in the browser. Separate from Alpha Diary: it shares the site but no code or data.

- `rates.js`: the reward rules for every card and place. **This is the file to keep up to date.** Change a rule, update `CHECKED`, run the tests.
- `engine.js`: works out the reward: point blocks, limits, minimum orders, what happens after a limit.
- `index.html`: the app. `sw.js` and `manifest.webmanifest` make it installable and work offline.
- `test.js`: run `node cards/test.js`. Includes worked examples from the banks' own terms.

## Before launch
- HDFC cards are marked `seen: 'search'`: the bank's site blocks automated reading, so open each page, confirm the rates, then change them to `seen: 'page'`.
- SBI PRIME and ELITE: confirm the monthly limit on their higher rate.
- Check that the name is free to use (trademark, Play Store, domain).
- Move it to its own repository and address. Browser storage doesn't move with it, so do this before people start using it.
