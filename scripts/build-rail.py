"""Extract paired endpoints from Indian Railways Trains at a Glance 2026, Train_Name_Index.pdf."""
import json
from pathlib import Path
import re
import sys
from pypdf import PdfReader

pairs = {}
for page in PdfReader(sys.argv[1]).pages:
    cells = []

    def visit(text, cm, tm, *_):
        if text.strip():
            cells.append((round(tm[4]), round(tm[5]), text.strip()))

    page.extract_text(visitor_text=visit)
    for x, y, number in cells:
        if not re.fullmatch(r"[0-9]{5}/[0-9]{5}", number):
            continue
        if not (100 <= x <= 111 or 350 <= x <= 361):
            continue
        def column(offset):
            return " ".join(t for a, b, t in cells if abs(a-x-offset) <= 2 and b == y)
        # Skip wrapped station names instead of accepting a partial match.
        if any(abs(a-x-d) <= 2 and 6 <= y-b <= 10 and
               not any(abs(u-x) <= 2 and v == b for u, v, _ in cells)
               for a,b,_ in cells for d in (39,92)):
            continue
        start, end = column(39), column(92)
        if start and end and all(re.fullmatch(r"[A-Za-z .()/-]+", s) for s in [start,end]):
            pairs.setdefault(tuple(sorted([start,end])),number)

target = Path(__file__).resolve().parents[1] / "supabase/functions/gemini-plan/rail.json"
target.write_text(json.dumps([[*pair,num] for pair,num in sorted(pairs.items())]), encoding="ascii")
print(len(pairs))
