#!/usr/bin/env python3
"""Save the latest official NSE closes of the indices that Google Finance doesn't carry
to history/indices.json. The app moves each close by the day's median change of the
ETFs that track the index, to show it live in "Markets today".

Source: NSE's daily index file ind_close_all_DDMMYYYY.csv.
Usage: python3 tools/update-indices.py"""
import csv, datetime, io, json, sys, urllib.request
from pathlib import Path

WANT = ["Nifty Midcap 100", "Nifty Midcap 150", "Nifty Smallcap 100", "Nifty Smallcap 250"]
dest = Path(__file__).resolve().parent.parent / "history" / "indices.json"

def get(day):
    u = f"https://nsearchives.nseindia.com/content/indices/ind_close_all_{day:%d%m%Y}.csv"
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0", "Accept": "text/csv"})
        return urllib.request.urlopen(req, timeout=30).read().decode("utf-8-sig")
    except Exception:
        return None

day = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)  # IST
for _ in range(10):
    if day.weekday() < 5 and (text := get(day)):
        break
    day -= datetime.timedelta(days=1)
else:
    sys.exit("No NSE index file found in the last 10 days")
rows = {" ".join(r["Index Name"].split()).lower(): r for r in csv.DictReader(io.StringIO(text))}
out = {"date": f"{day:%Y-%m-%d}", "close": {}, "change": {}}
for name in WANT:
    r = rows.get(name.lower())
    if r:
        out["close"][name] = float(r["Closing Index Value"])
        try: out["change"][name] = float(r["Change(%)"]) / 100
        except ValueError: pass
if len(out["close"]) < len(WANT):
    print("missing:", [n for n in WANT if n not in out["close"]], file=sys.stderr)
dest.write_text(json.dumps(out, indent=1) + "\n")
print(f"Wrote {dest} for {out['date']}")
