#!/usr/bin/env python3
"""Build live-prices-sheet.xlsx: a Google Sheets template using GOOGLEFINANCE.
Upload to Google Drive, save as Google Sheets, then share it (anyone with the link can view).

Rows: market indices, the Nifty 500, every other NSE-listed stock (tools/equity-list.csv,
NSE's EQUITY_L.csv) and every NSE ETF (tools/etf-list.csv, NSE's eq_etfseclist.csv).
Refresh both lists with: python3 tools/update-nse-symbols.py"""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.worksheet.datavalidation import DataValidation

INDICES = [  # (symbol, Google Finance exchange, display name)
    ("NIFTY_50", "INDEXNSE", "Nifty 50"),
    ("SENSEX", "INDEXBOM", "BSE Sensex"),
    ("NIFTY_BANK", "INDEXNSE", "Nifty Bank"),
    ("NIFTY_IT", "INDEXNSE", "Nifty IT"),
    ("NIFTY_NEXT_50", "INDEXNSE", "Nifty Next 50"),
    ("NIFTY_500", "INDEXNSE", "Nifty 500"),
    ("INDIA_VIX", "INDEXNSE", "India VIX"),
    # Google Finance's names for the mid and small cap indices vary; rows it
    # doesn't know show "Check symbol" and the app skips them.
    ("NIFTY_MIDCAP_100", "INDEXNSE", "Nifty Midcap 100"),
    ("NIFTY_MIDCAP_150", "INDEXNSE", "Nifty Midcap 150"),
    ("NIFTY_SMLCAP_100", "INDEXNSE", "Nifty Smallcap 100"),
    ("NIFTY_SMALLCAP_100", "INDEXNSE", "Nifty Smallcap 100"),
    ("NIFTY_SMLCAP_250", "INDEXNSE", "Nifty Smallcap 250"),
    ("BSE-MIDCAP", "INDEXBOM", "BSE Midcap"),
    ("BSE-SMLCAP", "INDEXBOM", "BSE Smallcap"),
]
# Every Nifty 500 stock (tools/nifty500.csv, from NSE's official index list), so one shared sheet covers most portfolios.
import csv, os
with open(os.path.join(os.path.dirname(__file__), "nifty500.csv"), newline="") as f:
    N500 = [(r["Symbol"].strip(), r["Company Name"].strip()) for r in csv.DictReader(f) if r.get("Symbol")]
def _rows(name):
    with open(os.path.join(os.path.dirname(__file__), name), newline="", encoding="utf-8-sig") as f:
        return [{k.strip(): (v or "").strip() for k, v in r.items() if k} for r in csv.DictReader(f)]
def etf_name(r):
    u, n = " ".join(r.get("Underlying Asset", "").split()), r.get("SecurityName", "")
    u = u.split(" - ")[0].split("- ")[0].strip()[:48]
    return u if "ETF" in u.upper() or "BEES" in u.upper() else f"ETF: {u or n}"
ALL_EQ = {r["SYMBOL"]: " ".join(r["NAME OF COMPANY"].split()) for r in _rows("equity-list.csv") if r.get("SYMBOL")}
ETFS = {r["Symbol"]: etf_name(r) for r in _rows("etf-list.csv") if r.get("Symbol")}
NAMES = {**ALL_EQ, **dict(N500)}
# Nifty 500 first (Google fills the top rows first), then the other stocks, then ETFs
N500_SYMS = [s for s, _ in N500]
STOCKS = N500_SYMS + sorted(set(ALL_EQ) - set(N500_SYMS) - set(ETFS))
NAMES.update(ETFS)
STOCKS += sorted(set(ETFS) - set(STOCKS))
# REITs: Google Finance only knows them by BSE code, so Exchange holds the full ticker (BOM:542602)
REITS = [(r["Symbol"], "BOM:" + r["BSE code"], r["Name"]) for r in _rows("reits.csv")]
INDIGO, IDX_FILL, ALT_FILL = "4F46E5", "EEF0FF", "F6F7FC"

wb = Workbook(); ws = wb.active; ws.title = "Prices"
ws.append(["Symbol","Exchange","Price","Change %","Prev close","Name","Status","Updated"])
for c in ws[1]:
    c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor=INDIGO)
    c.alignment = Alignment(horizontal="center", vertical="center")
ws.row_dimensions[1].height = 24
thin = Side(style="thin", color="E2E5F1")
STOCKS = [s for s in STOCKS if s not in {r[0] for r in REITS}]
rows = [(s, e, n) for s, e, n in INDICES] + [(s, "NSE", NAMES[s]) for s in STOCKS] + REITS
rows += [(None, None, None)] * 100
last = len(rows) + 1
for r, (sym, ex, name) in enumerate(rows, start=2):
    ws.cell(r, 1, sym); ws.cell(r, 2, ex)
    tk = f'IF(ISNUMBER(SEARCH(":",B{r})),B{r},IF(B{r}="","NSE",B{r})&":"&TRIM(A{r}))'
    ws.cell(r, 3, f'=IF(A{r}="","",IFERROR(GOOGLEFINANCE({tk},"price"),""))').number_format = '#,##0.00'
    ws.cell(r, 4, f'=IF(C{r}="","",IFERROR(GOOGLEFINANCE({tk},"changepct")/100,""))').number_format = '+0.00%;-0.00%;0.00%'
    ws.cell(r, 5, f'=IF(OR(C{r}="",D{r}=""),"",C{r}/(1+D{r}))').number_format = '#,##0.00'
    ws.cell(r, 6, name if name else f'=IF(C{r}="","",IFERROR(GOOGLEFINANCE({tk},"name"),""))')
    ws.cell(r, 7, f'=IF(A{r}="","",IF(C{r}="","Check symbol","OK"))')
    is_idx = bool(ex and ex.startswith('INDEX'))
    fill = IDX_FILL if is_idx else (ALT_FILL if r % 2 == 0 else None)
    for c in range(1, 9):
        ws.cell(r, c).border = Border(bottom=thin)
        if fill and c < 8: ws.cell(r, c).fill = PatternFill("solid", fgColor=fill)
    ws.cell(r, 1).font = Font(bold=True, color=INDIGO if is_idx else "1B1F3B")
# thicker line between indices and stocks
for c in range(1, 9):
    ws.cell(len(INDICES) + 1, c).border = Border(bottom=Side(style="medium", color=INDIGO))
ws["H2"] = "=NOW()"; ws["H2"].number_format = "dd-mmm-yyyy hh:mm"
for col, w in zip("ABCDEFGH", [20,11,12,11,12,34,14,18]): ws.column_dimensions[col].width = w
ws.freeze_panes = "A2"
dv = DataValidation(type="list", formula1='"NSE,BOM,INDEXNSE,INDEXBOM"', allow_blank=True, showErrorMessage=False)
ws.add_data_validation(dv); dv.add(f"B2:B{last}")
rng = lambda col: f"{col}2:{col}{last}"
ws.conditional_formatting.add(rng("D"), CellIsRule(operator="greaterThan", formula=["0"], font=Font(color="047857", bold=True)))
ws.conditional_formatting.add(rng("D"), CellIsRule(operator="lessThan", formula=["0"], font=Font(color="C81E1E", bold=True)))
ws.conditional_formatting.add(rng("G"), FormulaRule(formula=['G2="Check symbol"'], font=Font(color="C81E1E", bold=True), fill=PatternFill("solid", fgColor="FFE0E8")))
ws.conditional_formatting.add(rng("G"), FormulaRule(formula=['G2="OK"'], font=Font(color="047857", bold=True)))

g = wb.create_sheet("How to use")
lines = [("Live price sheet for your trade journal",1),("",0),
("Set up (one time)",2),
("1. Upload this file to Google Drive, open it, then File → Save as Google Sheets. Prices appear within a minute.",0),
("2. The shaded rows at the top are market indices (Exchange INDEXNSE or INDEXBOM). Keep the ones you want; delete any that show 'Check symbol' (Google Finance doesn't carry every index).",0),
("3. Every NSE-listed stock and ETF is already listed: Nifty 500 first, then the other stocks A–Z, then ETFs A–Z. To add a new listing, type its NSE symbol in column A of an empty row at the bottom. Columns C–G fill in by themselves.",0),
("   With about 3,000 rows, the sheet can take a few minutes to fill after opening, and a few rows may briefly show 'Check symbol' while Google catches up.",0),
("4. Leave Exchange as NSE. For a BSE-only stock, choose BOM and type its BSE code (e.g. 500325) as the symbol.",0),
("   REITs are near the bottom: Google Finance knows them only by BSE code, so their Exchange cell holds the full ticker (e.g. BOM:542602) and the Symbol stays the NSE name the app uses.",0),
("5. Any row showing 'Check symbol' has a ticker Google Finance doesn't recognise: check the symbol on nseindia.com.",0),
("",0),
("Connect it to the app",2),
("6. Share → General access → Anyone with the link (Viewer) → Copy link. (File → Share → Publish to web with the Prices tab as CSV also works.)",0),
("7. Paste the link in the app under Settings → Live prices (or put it in config.js as pricesSheetUrl so every device and every user gets it automatically).",0),
("8. The app reads the sheet when it opens and every 5 minutes. Google Finance prices can be up to 20 minutes delayed.",0),
("",0),
("Rules so the app can read it",2),
("• Keep the header row as it is: the app looks for the Symbol, Exchange, Price, Change % and Name columns by name.",0),
("• Rows whose Exchange starts with INDEX show on the app's Dashboard as 'Markets today'. Add more indices the same way, e.g. NIFTY_AUTO with INDEXNSE.",0),
("• Add rows at the bottom. 100 empty rows there already have formulas; to add more, copy the last row down.",0),
("• Anyone with the link can see this sheet's tickers and prices, nothing else from your Drive.",0)]
for i, (t, s) in enumerate(lines, 1):
    c = g.cell(i, 1, t); c.alignment = Alignment(wrap_text=True, vertical="top")
    if s == 1: c.font = Font(bold=True, size=16, color=INDIGO)
    if s == 2: c.font = Font(bold=True, size=12, color="E11D74")
g.column_dimensions["A"].width = 110
wb.save("live-prices-sheet.xlsx")
print("Wrote live-prices-sheet.xlsx")
