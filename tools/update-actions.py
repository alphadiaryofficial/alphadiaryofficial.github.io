#!/usr/bin/env python3
"""Keep a list of NSE stock splits and bonus issues in history/actions.csv.

The trade journal uses it to adjust your share count and buy price on each ex-date,
so a 1:1 bonus turns 10 shares bought at ₹400 into 20 shares at ₹200 and the
daily report shows no false fall. Closing prices in history/ stay as traded.

Sources, for every trading day:
  1. NSE's corporate-actions file (Bc<ddmmyy>.csv inside the daily PR<ddmmyy>.zip),
     which lists "BONUS 1:2" or "FVSPLT FRM RS 10 TO RS 2" with the ex-date.
  2. A check of the closing prices for gaps that file misses: a fall of 30% or more
     in one day is a split if NSE gave the stock a new ISIN that day, and a bonus if
     the fall matches a common bonus ratio such as 1:1 to within 2.5%. A bonus found
     this way is marked "bonus?" and the app leaves it off until you tick it, since a
     demerger can look the same.

Lines look like:  symbol,ex_date,factor,kind,detail
                  IGL,2025-01-31,2,bonus,BONUS 1:1
factor = shares you hold after the ex-date for each share before it.

Usage:
  python3 tools/update-actions.py                     # catch up to the last price day
  python3 tools/update-actions.py --from 2023-01-01   # rebuild from a date
"""
import argparse, csv, datetime as dt, io, json, re, sys, time, zipfile
from fractions import Fraction
from pathlib import Path
import importlib.util
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parent.parent
HIST = ROOT / "history"
META = HIST / "meta.json"
OUT = HIST / "actions.csv"
_spec = importlib.util.spec_from_file_location("uh", ROOT / "tools" / "update-history.py")
uh = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(uh)

SPLIT = re.compile(r"(?:SPLT|SPLIT|SUB[- ]?DIV|CONSOL)[^/]*?(?:FRM|FROM)\s*R[SE]\.?\s*([\d.]+)[^/]*?TO\s*R[SE]\.?\s*([\d.]+)", re.I)
BONUS = re.compile(r"BONUS\s*(\d+)\s*:\s*(\d+)", re.I)
# Only the common bonus ratios (1:2, 1:1, 3:2, 2:1, 3:1, 4:1, 5:1); anything else is more likely a demerger or a crash
BONUS_RATIOS = [Fraction(3, 2), Fraction(2), Fraction(5, 2), Fraction(3), Fraction(4), Fraction(5), Fraction(6)]
FV_RATIOS = sorted({Fraction(x, y) for x in (1, 2, 5, 10, 100) for y in (1, 2, 5, 10) if x > y})

def parse_purpose(p):
    """Factor and kind from a Bc purpose, or None for dividends, meetings, rights…"""
    f, kinds = Fraction(1), []
    for a, b in BONUS.findall(p):
        if int(b):
            f *= Fraction(int(a) + int(b), int(b)); kinds.append("bonus")
    for x, y in SPLIT.findall(p):
        if float(y):
            f *= Fraction(x) / Fraction(y); kinds.append("split")
    return (f, "+".join(kinds)) if kinds and f != 1 else None

def bc_actions(day):
    """Actions NSE listed in the day's corporate-actions file: {(sym, ex_date): (factor, kind, detail)}."""
    d = day.strftime("%d%m%y")
    data = uh.get(f"https://nsearchives.nseindia.com/archives/equities/bhavcopy/pr/PR{d}.zip")
    if data is None:
        return None
    z = zipfile.ZipFile(io.BytesIO(data))
    # Bc<ddmmyy>.csv until late 2025, then bc<ddmmyyyy>.csv with ISO dates
    name = next((n for n in z.namelist() if n.lower() in (f"bc{d}.csv", f"bc{day:%d%m%Y}.csv")), None)
    out = {}
    if not name:
        return out
    for r in csv.DictReader(io.StringIO(z.read(name).decode("utf-8", "ignore"))):
        r = {k.strip(): (v or "").strip() for k, v in r.items() if k}
        if r.get("SERIES") not in uh.SERIES or not r.get("SYMBOL"):
            continue
        got = parse_purpose(r.get("PURPOSE", ""))
        ex = None
        for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%b-%Y"):
            try:
                ex = dt.datetime.strptime(r.get("EX_DT", ""), fmt).date(); break
            except ValueError:
                pass
        if not ex:
            continue
        if got:
            out[(r["SYMBOL"], ex.isoformat())] = (got[0], got[1], " ".join(r["PURPOSE"].split()))
    return out

def bhav_isins(day, cache={}):
    """{symbol: ISIN} for one trading day (cached)."""
    if day in cache:
        return cache[day]
    ymd = day.strftime("%Y%m%d")
    data = uh.get(f"https://nsearchives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_{ymd}_F_0000.csv.zip")
    new = data is not None
    if not new and day < dt.date(2024, 7, 8):
        mon = uh.MON[day.month - 1]
        data = uh.get(f"https://nsearchives.nseindia.com/content/historical/EQUITIES/{day.year}/{mon}/cm{day.day:02d}{mon}{day.year}bhav.csv.zip")
    out = {}
    if data:
        z = zipfile.ZipFile(io.BytesIO(data))
        sk, ek, ik = ("TckrSymb", "SctySrs", "ISIN") if new else ("SYMBOL", "SERIES", "ISIN")
        for r in csv.DictReader(io.StringIO(z.read(z.namelist()[0]).decode("utf-8", "ignore"))):
            if (r.get(ek) or "").strip() in uh.SERIES:
                out.setdefault((r.get(sk) or "").strip(), (r.get(ik) or "").strip())
    cache[day] = out
    return out

def nearest(r, ratios):
    best = min(ratios, key=lambda f: abs(float(f) / r - 1))
    return best, abs(float(best) / r - 1)

def price_gaps(start, end):
    """[(sym, prev_date, date, ratio)] where the close fell 30%+ in one day."""
    gaps = []
    for y in range(start.year - (start.month == 1), end.year + 1):
        folder = HIST / str(y)
        if not folder.is_dir():
            continue
        for f in folder.glob("*.csv"):
            prev = None
            for line in f.read_text().split():
                d, c = line.split(",")
                c = float(c)
                if prev and prev[1] > 0 and c > 0 and start.isoformat() <= d <= end.isoformat() and prev[1] / c >= 1.43:
                    gaps.append((f.stem, prev[0], d, prev[1] / c))
                prev = (d, c)
    return gaps

def load():
    acts = {}
    if OUT.exists():
        for r in csv.DictReader(OUT.open()):
            acts[(r["symbol"], r["ex_date"])] = (Fraction(r["factor"]), r["kind"], r["detail"])
    return acts

def save(acts):
    with OUT.open("w", newline="") as fh:
        w = csv.writer(fh, lineterminator="\n")
        w.writerow(["symbol", "ex_date", "factor", "kind", "detail"])
        for (s, d), (f, k, det) in sorted(acts.items(), key=lambda x: (x[0][1], x[0][0])):
            w.writerow([s, d, f"{float(f):.6g}", k, det])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="start")
    ap.add_argument("--prices-only", action="store_true", help="redo only the check of price falls")
    a = ap.parse_args()
    meta = json.loads(META.read_text())
    last_price = dt.date.fromisoformat(meta["last"])
    done = meta.get("actions_last")
    start = dt.date.fromisoformat(a.start) if a.start else (dt.date.fromisoformat(done) + dt.timedelta(days=1) if done else dt.date.fromisoformat(meta["from"]))
    acts = load()
    if a.prices_only:
        acts = {k: v for k, v in acts.items() if not v[2].startswith("Found from prices")}
    elif a.start:  # rebuild this stretch from scratch
        acts = {k: v for k, v in acts.items() if k[1] < a.start}
    # 1. NSE's own lists (each day's file names actions with ex-dates in the coming days)
    days = [start - dt.timedelta(days=10) + dt.timedelta(days=i) for i in range((last_price - start).days + 11)]
    days = [] if a.prices_only else [d for d in days if d.weekday() < 5]
    files = 0
    with ThreadPoolExecutor(4) as pool:  # a few at a time, oldest first, so later files win
        for day, got in zip(days, pool.map(bc_actions, days)):
            if got is not None:
                files += 1
                for k, v in got.items():
                    if k[1] >= start.isoformat():
                        acts[k] = v
                print(day, len(got), "splits/bonuses listed", flush=True)
    # 2. Price falls NSE's list missed
    known = {}
    for (s, d) in acts:
        known.setdefault(s, []).append(dt.date.fromisoformat(d))
    found = 0
    for sym, d0, d1, r in price_gaps(start, last_price):
        if re.search(r"-RE\d*$", sym):  # rights entitlements, not shares
            continue
        day = dt.date.fromisoformat(d1)
        if any(abs((day - k).days) <= 5 for k in known.get(sym, [])):
            continue
        i0, i1 = bhav_isins(dt.date.fromisoformat(d0)).get(sym), bhav_isins(day).get(sym)
        if i0 and i1 and i0 != i1:
            f, err = nearest(r, FV_RATIOS)
            if err < 0.2:
                acts[(sym, d1)] = (f, "split", f"Found from prices: new ISIN, fell {r:.2f}x")
                found += 1; print("split", sym, d1, f, flush=True)
                continue
        f, err = nearest(r, BONUS_RATIOS)
        if err < 0.025:
            b = f - 1
            acts[(sym, d1)] = (f, "bonus?", f"Found from prices: fell {r:.2f}x in a day, like a {b.numerator}:{b.denominator} bonus; could be a demerger")
            found += 1; print("bonus?", sym, d1, f, round(r, 3), flush=True)
    save(acts)
    meta["actions_last"] = last_price.isoformat()
    META.write_text(json.dumps(meta, indent=1) + "\n")
    print(f"{len(acts)} splits and bonuses in actions.csv ({found} found from prices); checked {files} NSE files up to {last_price}")

if __name__ == "__main__":
    sys.exit(main())
