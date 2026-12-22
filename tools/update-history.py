#!/usr/bin/env python3
"""Keep daily closing prices of every NSE stock in history/<year>/<SYMBOL>.csv.

Reads NSE's daily bhavcopy (end-of-day prices for all listed securities) for each
trading day after the last one already stored, and appends one line per stock:
    2026-12-18,1452.30
The trade journal reads these files to draw the daily report and M2M history.

Usage:
  python3 tools/update-history.py                 # catch up to today
  python3 tools/update-history.py --from 2023-01-01   # first run / backfill
Prices are as traded. Splits and bonuses are listed separately in history/actions.csv
(tools/update-actions.py); the app adjusts your share count on each ex-date.
"""
import argparse, csv, datetime as dt, io, json, sys, time, urllib.error, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "history"
META = OUT / "meta.json"
SERIES = {"EQ", "BE", "BZ", "SM", "ST", "SZ", "RR"}  # equities, ETFs, SME and REITs; not bonds or G-secs
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36"
MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*", "Referer": "https://www.nseindia.com/"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(2 + attempt * 3)
        except Exception:
            time.sleep(2 + attempt * 3)
    raise RuntimeError("download failed: " + url)

def closes_for(day):
    """{symbol: close} for one trading day, or None on a holiday."""
    ymd = day.strftime("%Y%m%d")
    data = get(f"https://nsearchives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_{ymd}_F_0000.csv.zip")
    new = data is not None
    if not new:
        if day >= dt.date(2024, 7, 8):
            return None
        d = f"{day.day:02d}{MON[day.month-1]}{day.year}"
        data = get(f"https://nsearchives.nseindia.com/content/historical/EQUITIES/{day.year}/{MON[day.month-1]}/cm{d}bhav.csv.zip")
        if data is None:
            return None
    z = zipfile.ZipFile(io.BytesIO(data))
    rows = csv.DictReader(io.StringIO(z.read(z.namelist()[0]).decode("utf-8", "ignore")))
    sym_k, ser_k, cls_k = ("TckrSymb", "SctySrs", "ClsPric") if new else ("SYMBOL", "SERIES", "CLOSE")
    out, rank = {}, {}
    for r in rows:
        sym, ser = (r.get(sym_k) or "").strip(), (r.get(ser_k) or "").strip()
        if ser not in SERIES or not sym or "/" in sym:
            continue
        try:
            c = float(r[cls_k])
        except (TypeError, ValueError):
            continue
        k = 0 if ser == "EQ" else 1
        if sym not in out or k < rank[sym]:
            out[sym], rank[sym] = c, k
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="start")
    ap.add_argument("--to", dest="end")
    a = ap.parse_args()
    meta = json.loads(META.read_text()) if META.exists() else {}
    last = dt.date.fromisoformat(meta["last"]) if meta.get("last") else None
    start = dt.date.fromisoformat(a.start) if a.start else (last + dt.timedelta(days=1) if last else dt.date.today() - dt.timedelta(days=7))
    if last and start <= last:
        start = last + dt.timedelta(days=1)
    end = dt.date.fromisoformat(a.end) if a.end else dt.date.today()
    day, added = start, 0
    while day <= end:
        if day.weekday() < 5:
            c = closes_for(day)
            if c:
                iso = day.isoformat()
                folder = OUT / str(day.year)
                folder.mkdir(parents=True, exist_ok=True)
                for sym, close in c.items():
                    with open(folder / f"{sym}.csv", "a") as f:
                        f.write(f"{iso},{close:g}\n")
                meta["last"] = iso
                meta.setdefault("from", iso)
                added += 1
                META.write_text(json.dumps(meta, indent=1) + "\n")  # saved each day so a rerun resumes cleanly
                print(iso, len(c), "stocks", flush=True)
            time.sleep(0.4)
        day += dt.timedelta(days=1)
    if added:
        meta["updated"] = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
        META.write_text(json.dumps(meta, indent=1) + "\n")
    print(f"Added {added} trading days; history now {meta.get('from')} to {meta.get('last')}")

if __name__ == "__main__":
    sys.exit(main())
