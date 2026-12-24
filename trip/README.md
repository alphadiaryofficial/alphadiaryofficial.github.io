# Trip and card planner

A static page in `trip/` with two views. **How to go** shows ways to reach a place from an Indian city, the likely cost, visa steps, a day plan and a dated to-do list. **Which card pays** shows which credit card should pay for each part of the trip. No server, no accounts. A visitor's cards and prices stay in their own browser, and the page never asks for card numbers.

| File | What it holds |
|---|---|
| `trip/cards.js` | Card facts: fees, forex markup, reward rates, caps, source of each card |
| `trip/engine.js` | The calculation: best split across cards, caps, forex fee with GST |
| `trip/places.js` | Destination facts: visa rules, direct routes, cost ranges, day plans, nearby airports |
| `trip/go.js` | The calculation for ways to go, cost, warnings and steps |
| `trip/index.html` | The page, both views |
| `trip/style.css`, `trip/theme.js` | The look, and the light or dark button |
| `trip/look.js` | Which picture and tile colour each place gets, and each card's colours |
| `trip/scene.js` | The drawn scene for each place, in layers. Movement itself is in `style.css` |
| `trip/pics/`, `trip/fonts/` | Pictures (Microsoft Fluent Emoji, MIT licence in the folder) and the Anek font (SIL Open Font License) |
| `trip/*.test.js` | Checks. Run `node --test trip/*.test.js` |

## Keeping the card facts right

Banks change terms often, so recheck every card at least once a month.

1. Open the card's `url` and compare the markup, rates, caps and fee.
2. Edit the card in `cards.js`. Rates are rupees back per ₹100 after applying the point value in `pv`.
3. Use `src: 'bank'` only when the main rates come from the bank's own page or terms. Otherwise use `'review'`.
4. If a forex markup can't be confirmed, use 3.5 with `fxOk: false`.
5. Update `CHECKED` once every card has been rechecked, then run the tests.

Take facts from banks' own pages. Comparison sites are useful for spotting changes, but don't copy their databases: CardAdvisor's terms, for example, forbid scraping at scale and reusing its content.

## Keeping destinations right

- Recheck visa rules on each country's official site at least once a month, and update `CHECKED` in `places.js`. `visa` is a function of the travel date and trip length, so a rule that changes on a known day can be entered ahead (see Malaysia).
- `direct` lists reported non-stop routes. They came from news and travel guides, so confirm them against airline schedules.
- Cost ranges are estimates. The "More comfort" and solo multipliers in `go.js`, the tour costs and the train times and fares are our own rough figures.
- Figures checked least well so far: Nepal and Maldives daily costs, Mauritius and Philippines routes, and the Dubai visa price. Oman and Georgia were left out because no reliable fares, routes or daily costs were found.
- IndiGo stopped flying to Almaty, Baku, Tbilisi, Tashkent and Ho Chi Minh City in 2026. Check whether it returns.
- Places within India set `india: true`, which adds trains, drops passport and forex steps, and leaves spending abroad at zero in the card view. Fares are one range for the whole country, so nearby cities usually pay less. Recheck the notes for Kashmir, Himachal, Ladakh and Meghalaya often, because closures change.
- To add a place, copy an entry in `PLACES`. It needs a day plan for its `hub` and for every arrival city in `direct`; the tests check this. Give it a picture in `pics/` and a line in `look.js` and `scene.js` too.
- Card colours are only a reminder. Don't use banks' real card artwork or logos.

## What it assumes

- Visa fees earn nothing, because banks often treat them as government payments.
- After a cap, a card earns its lower rate, or nothing if the bank says so or the terms are unclear.
- Yearly fees of cards already held are ignored. Welcome gifts, milestones and instant discounts are not counted.
- One point value per card. Points can be worth more as airline miles.
- Flights fall in this statement. Hotels, tours and visa fees fall in the next one if the box is ticked. Spending abroad falls in a later one.

## Not built yet

- **Live fares.** Visitors type in the prices they see. Live prices need a fare provider's API and a server to hold its key.
- **Bank offers.** Weekly card discounts on travel sites are not tracked.
- **YES BANK.** Its site could not be read, so its cards are missing. BOBCARD, AU, SBI Card and Scapia also rely on review sites.
