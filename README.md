# Alpha Diary

*Know if you're beating the market.* A stock trade journal for Indian investors.

A single-page web app (`index.html`) for journaling Indian stock trades. Open it in a browser, or host it on GitHub Pages. Data stays in the browser; use **Settings → Download full backup** to keep a copy.

## Sections
- **Dashboard** – total assets, exposure, P&L, active risk, XIRR, and comparison with Nifty 50, Nifty 500, Nifty Smallcap 250, Parag Parikh Flexi Cap and HDFC Flexi Cap. Compare using your deposits & withdrawals (like a fund) or your buys & sells. With several portfolios, a combined table.
- **Positions** – cards or table with live prices, stop loss, target, risk as % of assets, current R and reward:risk. Import a broker holdings CSV (each row becomes an opening buy) or download your positions.
- **Trades** – add/edit with NSE symbol autocomplete; charges are worked out automatically from your broker unless you type them.
- **Funds** – deposits and withdrawals → cash, total assets, exposure.
- **Charges** – per-trade brokerage, STT, exchange, SEBI, stamp duty, GST and DP charges for Zerodha, Dhan, Fyers, Groww, Angel One or custom rates; what your trades would cost at each broker; other charges (AMC, MTF interest…).
- **Daily report** – value, M2M, booked and total P&L for every trading day since 2023, with a chart. Splits and bonuses are applied on their ex-date (listed on the Positions page, where each can be switched off).
- **Diary** – daily entries with mood, market sentiment, Nifty %, lessons; calendar view.
- **Analytics** – win rate, profit factor, expectancy, max drawdown, trade-by-trade P&L, by month and by setup.
- **Settings** – portfolios, Google Sheet price sync, benchmarks, CSV import, backup and restore, and automatic backups to your Google Drive (through a small Apps Script you install once: `tools/drive-backup.gs`).

## Data sources
- Benchmarks: https://api.mfapi.in (AMFI NAVs; indices via index funds).
- Live prices and indices: your published Google Sheet (`live-prices-sheet.xlsx` template, built by `tools/make-price-sheet.py`).
- Daily closing prices: NSE bhavcopies in `history/<year>/<SYMBOL>.csv`, added each weekday evening by a GitHub Action (`tools/update-history.py`).
- Splits and bonuses: `history/actions.csv`, from NSE's daily corporate-action files plus a check of price falls for anything those files miss (`tools/update-actions.py`).
- NSE symbol list: `nse-symbols.js`, rebuilt by `tools/update-nse-symbols.py`.
- Broker rates: each broker's pricing page, checked 21 Dec 2026 (see the `BROKERS` table in `index.html`).

## Selling it: accounts, cloud sync and Pro plans

The app can run as a paid product: users sign in with an emailed code, their
journal syncs across devices, new accounts get a free trial, and Pro plans are
paid through Razorpay. It stays a free personal tool until you fill in
`config.js`. Setup steps, costs and things to check before charging money are in
[docs/SELLING-SETUP.md](docs/SELLING-SETUP.md).

## Trip and card planner

A separate page in `trip/` that shows how to reach a place, what it may cost and which credit card should pay for each booking. It does not touch the journal's data. See [docs/TRIP-PLANNER.md](docs/TRIP-PLANNER.md).
