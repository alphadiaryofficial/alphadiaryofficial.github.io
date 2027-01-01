# Konsa Card? (working name)

Add your credit cards by name, pick Online or In a shop, pick where you're paying, and see which card gives the most back. No card numbers, no login. Everything stays in the browser. Separate from Alpha Diary: it shares the site but no code or data.

- `rates.js`: the reward rules for every card and place. **This is the file to keep up to date.** Change a rule, update `CHECKED`, run the tests.
- In `rates.js`, `SECTIONS` holds the shops and websites grouped as on screen. Each is online only, in shops only, or both.
- People can type any shop we don't list (they pick its type) and add any card we don't list (name and % back). Both are saved only in their browser.
- `engine.js`: works out the reward: point blocks, limits, minimum orders, what happens after a limit.
- `index.html`: the app. `sw.js` and `manifest.webmanifest` make it installable and work offline.
- `test.js`: run `node cards/test.js`. Includes worked examples from the banks' own terms.

## Before launch
- Cards marked `seen: 'search'` (HDFC, AU, HSBC, Standard Chartered, YES, BOBCARD, Federal): we couldn't open the bank's page, so open each one, confirm the rates, then change them to `seen: 'page'`.
- Cards with `pvNote: NOVAL` use our guess for the value of one point. Find the bank's figure.
- Notes that say a monthly limit may apply: find the limit in the bank's terms and add it as `cap`.
- Cards without `fee`: confirm the yearly fee.
- SBI PRIME and ELITE: confirm the monthly limit on their higher rate.
- Check that the name is free to use (trademark, Play Store, domain).
- Move it to its own repository and address. Browser storage doesn't move with it, so do this before people start using it.
