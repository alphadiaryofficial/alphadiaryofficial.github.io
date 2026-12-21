#!/usr/bin/env python3
"""Rebuild nse-symbols.js from NSE's list of listed equities.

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
body = "\n".join(f"{s}|{n}" for s, n in sorted(out.items()))
dest = Path(__file__).resolve().parent.parent / "nse-symbols.js"
dest.write_text("// NSE listed equities (SYMBOL|Company name), from NSE EQUITY_L.csv.\n"
                "// Regenerate with: python3 tools/update-nse-symbols.py\n"
                f"window.NSE_SYMBOLS={json.dumps(body, ensure_ascii=False)};\n", encoding="utf-8")
print(f"Wrote {len(out)} symbols to {dest}")
