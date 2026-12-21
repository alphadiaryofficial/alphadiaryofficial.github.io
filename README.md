# Trade journal

A single-file web app (`index.html`) for journaling stock trades and comparing your portfolio against:
Nifty 50, Nifty 500, Nifty Smallcap 250, Parag Parikh Flexi Cap and HDFC Flexi Cap (plus any mutual fund you add).

## Use it
Open `index.html` in a browser (double-click it, or host it on GitHub Pages / Netlify). Data is saved in that browser's local storage; use **Download full backup** to keep a copy or move devices.

## How the comparison works
- Every BUY invests the same rupees in each benchmark on that date; every SELL withdraws the same rupees.
- Your XIRR and each benchmark's XIRR are computed from those identical cash flows, so they are directly comparable.
- Benchmark NAVs come from https://api.mfapi.in (AMFI data). Indices use a direct-growth index fund as proxy, which includes a small expense ratio.

## Moving from Google Sheets
Benchmarks & data → Import: paste rows with a header (Date, Symbol, Type, Qty, Price, optional Charges, Setup, Notes).
For current prices, keep `=GOOGLEFINANCE("NSE:"&A2,"price")` in your sheet and paste `SYMBOL,PRICE` lines into Holdings → Paste prices.
