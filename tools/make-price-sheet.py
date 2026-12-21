#!/usr/bin/env python3
"""Build live-prices-sheet.xlsx: a Google Sheets template using GOOGLEFINANCE.
Upload to Google Drive, save as Google Sheets, then publish the Prices tab as CSV."""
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
    ("NIFTY_MIDCAP_100", "INDEXNSE", "Nifty Midcap 100"),
    ("NIFTY_SMLCAP_100", "INDEXNSE", "Nifty Smallcap 100"),
    ("NIFTY_500", "INDEXNSE", "Nifty 500"),
    ("INDIAVIX", "INDEXNSE", "India VIX"),
]
STOCKS = ["RELIANCE","HDFCBANK","ICICIBANK","INFY","TCS","BHARTIARTL","ITC","LT","SBIN","KOTAKBANK",
"AXISBANK","HINDUNILVR","BAJFINANCE","BAJAJFINSV","BAJAJ-AUTO","M&M","MARUTI","TITAN","SUNPHARMA","HCLTECH",
"WIPRO","TECHM","ASIANPAINT","ULTRACEMCO","GRASIM","NESTLEIND","TATASTEEL","JSWSTEEL","HINDALCO","COALINDIA",
"NTPC","POWERGRID","ONGC","ADANIENT","ADANIPORTS","BEL","CIPLA","DRREDDY","APOLLOHOSP","EICHERMOT",
"HDFCLIFE","SBILIFE","SHRIRAMFIN","TATACONSUM","TRENT","ETERNAL","JIOFIN","INDIGO","MAXHEALTH","POLYCAB"]
STOCK_ROWS = 300
INDIGO, IDX_FILL, ALT_FILL = "4F46E5", "EEF0FF", "F6F7FC"

wb = Workbook(); ws = wb.active; ws.title = "Prices"
ws.append(["Symbol","Exchange","Price","Change %","Prev close","Name","Status","Updated"])
for c in ws[1]:
    c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor=INDIGO)
    c.alignment = Alignment(horizontal="center", vertical="center")
ws.row_dimensions[1].height = 24
thin = Side(style="thin", color="E2E5F1")
rows = [(s, e, n) for s, e, n in INDICES] + [(s, "NSE", None) for s in STOCKS]
rows += [(None, None, None)] * (STOCK_ROWS - len(STOCKS))
last = len(rows) + 1
for r, (sym, ex, name) in enumerate(rows, start=2):
    ws.cell(r, 1, sym); ws.cell(r, 2, ex)
    tk = f'IF(B{r}="","NSE",B{r})&":"&TRIM(A{r})'
    ws.cell(r, 3, f'=IF(A{r}="","",IFERROR(GOOGLEFINANCE({tk},"price"),""))').number_format = '#,##0.00'
    ws.cell(r, 4, f'=IF(C{r}="","",IFERROR(GOOGLEFINANCE({tk},"changepct")/100,""))').number_format = '+0.00%;-0.00%;0.00%'
    ws.cell(r, 5, f'=IF(C{r}="","",IFERROR(GOOGLEFINANCE({tk},"closeyest"),""))').number_format = '#,##0.00'
    ws.cell(r, 6, name if name else f'=IF(C{r}="","",IFERROR(GOOGLEFINANCE({tk},"name"),""))')
    ws.cell(r, 7, f'=IF(A{r}="","",IF(C{r}="","Check symbol","OK"))')
    fill = IDX_FILL if name else (ALT_FILL if r % 2 == 0 else None)
    for c in range(1, 9):
        ws.cell(r, c).border = Border(bottom=thin)
        if fill and c < 8: ws.cell(r, c).fill = PatternFill("solid", fgColor=fill)
    ws.cell(r, 1).font = Font(bold=True, color=INDIGO if name else "1B1F3B")
# thicker line between indices and stocks
for c in range(1, 9):
    ws.cell(len(INDICES) + 1, c).border = Border(bottom=Side(style="medium", color=INDIGO))
ws["H2"] = "=NOW()"; ws["H2"].number_format = "dd-mmm-yyyy hh:mm"
for col, w in zip("ABCDEFGH", [20,11,12,11,12,34,14,18]): ws.column_dimensions[col].width = w
ws.freeze_panes = "A2"
dv = DataValidation(type="list", formula1='"NSE,BOM,INDEXNSE,INDEXBOM"', allow_blank=True)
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
("3. Below them, type your stock symbols in column A (the NSE symbol, e.g. RELIANCE, HDFCBANK, M&M). Columns C–G fill in by themselves.",0),
("4. Leave Exchange as NSE. For a BSE-only stock, choose BOM and type its BSE code (e.g. 500325) as the symbol.",0),
("5. Any row showing 'Check symbol' has a ticker Google Finance doesn't recognise: check the symbol on nseindia.com.",0),
("",0),
("Connect it to the app",2),
("6. File → Share → Publish to web. Under Link, choose the 'Prices' tab and 'Comma-separated values (.csv)', then click Publish.",0),
("7. Copy the link it gives you (it ends in output=csv) and paste it in the app under Benchmarks & data → Live prices.",0),
("8. The published copy refreshes about every 5 minutes. Google Finance prices can be up to 20 minutes delayed.",0),
("",0),
("Rules so the app can read it",2),
("• Keep the header row as it is: the app looks for the Symbol, Exchange, Price, Change % and Name columns by name.",0),
("• Rows whose Exchange starts with INDEX show on the app's Dashboard as 'Markets today'. Add more indices the same way, e.g. NIFTY_AUTO with INDEXNSE.",0),
("• Add rows anywhere below. 300 stock rows already have formulas; to add more, copy the last row down.",0),
("• Publish only the Prices tab. Anyone with the link can see these tickers and prices, nothing else from your Drive.",0)]
for i, (t, s) in enumerate(lines, 1):
    c = g.cell(i, 1, t); c.alignment = Alignment(wrap_text=True, vertical="top")
    if s == 1: c.font = Font(bold=True, size=16, color=INDIGO)
    if s == 2: c.font = Font(bold=True, size=12, color="E11D74")
g.column_dimensions["A"].width = 110
wb.save("live-prices-sheet.xlsx")
print("Wrote live-prices-sheet.xlsx")
