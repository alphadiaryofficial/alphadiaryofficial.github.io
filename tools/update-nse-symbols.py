#!/usr/bin/env python3
"""Rebuild nse-symbols.js from NSE's list of listed equities and ETFs.
Also saves both lists to tools/equity-list.csv and tools/etf-list.csv for make-price-sheet.py.

Usage:
  python3 tools/update-nse-symbols.py            # downloads EQUITY_L.csv from NSE
  python3 tools/update-nse-symbols.py EQUITY_L.csv   # or use a file you downloaded
The CSV is published by NSE at https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv
"""
import csv, io, json, sys, urllib.request
from pathlib import Path

URLS = ["https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv",
        "https://archives.nseindia.com/content/equities/EQUITY_L.csv"]

def fetch():
    for u in URLS:
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0", "Accept": "text/csv"})
            return urllib.request.urlopen(req, timeout=30).read().decode("utf-8-sig")
        except Exception as e:
            print("failed:", u, e, file=sys.stderr)
    sys.exit("Could not download EQUITY_L.csv; download it in a browser and pass the file path.")

text = Path(sys.argv[1]).read_text(encoding="utf-8-sig") if len(sys.argv) > 1 else fetch()
rows = list(csv.DictReader(io.StringIO(text)))
rows = [{k.strip().upper(): (v or "").strip() for k, v in r.items() if k} for r in rows]
out = {}
for r in rows:
    sym, name = r.get("SYMBOL", ""), " ".join(r.get("NAME OF COMPANY", "").split())
    if sym and "|" not in sym and "\n" not in name:
        out[sym] = name.replace("|", "/")
if len(out) < 500:
    sys.exit(f"Only {len(out)} symbols parsed; is this the right file?")
tools = Path(__file__).resolve().parent
if len(sys.argv) == 1:
    (tools / "equity-list.csv").write_text(text, encoding="utf-8")
    try:
        req = urllib.request.Request("https://nsearchives.nseindia.com/content/equities/eq_etfseclist.csv", headers={"User-Agent": "Mozilla/5.0"})
        (tools / "etf-list.csv").write_text(urllib.request.urlopen(req, timeout=30).read().decode("utf-8-sig"), encoding="utf-8")
    except Exception as e:
        print("ETF list not refreshed:", e, file=sys.stderr)
etf_file = tools / "etf-list.csv"
if etf_file.exists():
    for r in csv.DictReader(io.StringIO(etf_file.read_text(encoding="utf-8-sig"))):
        r = {k.strip(): (v or "").strip() for k, v in r.items() if k}
        sym = r.get("Symbol", "")
        if sym and sym not in out:
            u = " ".join(r.get("Underlying Asset", "").split()).split(" - ")[0].split("- ")[0].strip()[:48]
            out[sym] = (u if "ETF" in u.upper() or "BEES" in u.upper() else f"ETF: {u or r.get('SecurityName', '')}").replace("|", "/")
reit_file = tools / "reits.csv"
if reit_file.exists():
    for r in csv.DictReader(io.StringIO(reit_file.read_text(encoding="utf-8"))):
        out.setdefault(r["Symbol"], r["Name"] if "REIT" in r["Name"].upper() else r["Name"] + " (REIT)")
body = "\n".join(f"{s}|{n}" for s, n in sorted(out.items()))
dest = Path(__file__).resolve().parent.parent / "nse-symbols.js"
dest.write_text("// NSE listed equities, ETFs and REITs (SYMBOL|Name), from NSE EQUITY_L.csv, eq_etfseclist.csv and tools/reits.csv.\n"
                "// Regenerate with: python3 tools/update-nse-symbols.py\n"
                f"window.NSE_SYMBOLS={json.dumps(body, ensure_ascii=False)};\n", encoding="utf-8")
print(f"Wrote {len(out)} symbols to {dest}")
