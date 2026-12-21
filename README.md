# Trade journal

A single-page web app (`index.html`) for journaling Indian stock trades. Open it in a browser, or host it on GitHub Pages. Data stays in the browser; use **Settings → Download full backup** to keep a copy.

## Sections
- **Dashboard** – total assets, exposure, P&L, active risk, XIRR, and comparison with Nifty 50, Nifty 500, Nifty Smallcap 250, Parag Parikh Flexi Cap and HDFC Flexi Cap. Compare using your deposits & withdrawals (like a fund) or your buys & sells. With several portfolios, a combined table.
- **Positions** – cards or table with live prices, stop loss, target, risk as % of assets, current R and reward:risk.
- **Trades** – add/edit with NSE symbol autocomplete; charges are worked out automatically from your broker unless you type them.
- **Funds** – deposits and withdrawals → cash, total assets, exposure.
- **Charges** – per-trade brokerage, STT, exchange, SEBI, stamp duty, GST and DP charges for Zerodha, Dhan, Fyers, Groww, Angel One or custom rates; what your trades would cost at each broker; other charges (AMC, MTF interest…).
- **Diary** – daily entries with mood, market sentiment, Nifty %, lessons; calendar view.
- **Analytics** – win rate, profit factor, expectancy, max drawdown, trade-by-trade P&L, by month and by setup.
- **Settings** – portfolios, Google Sheet price sync, benchmarks, CSV import, backup.

## Data sources
- Benchmarks: https://api.mfapi.in (AMFI NAVs; indices via index funds).
- Live prices and indices: your published Google Sheet (`live-prices-sheet.xlsx` template, built by `tools/make-price-sheet.py`).
- NSE symbol list: `nse-symbols.js`, rebuilt by `tools/update-nse-symbols.py`.
- Broker rates: each broker's pricing page, checked 21 Dec 2026 (see the `BROKERS` table in `index.html`).
