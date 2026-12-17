"""Build server-side village groups from the LGD parquet export (requires duckdb)."""
from collections import defaultdict
from pathlib import Path
import json
import gzip
import re
import sys
import unicodedata

import duckdb


def clean(value):
    value = unicodedata.normalize("NFD", value.lower())
    value = re.sub(r"[\u0300-\u036f]", "", value)
    return " ".join(value.replace("|", " ").replace(",", " ").split())


groups = defaultdict(set)
rows = duckdb.read_parquet(sys.argv[1]).select(
    "state_name, district_name, subdistrict_name, village_name"
)
for state, district, tehsil, village in rows.fetchall():
    state = clean(state).removeprefix("the ")
    key = (state, clean(district), clean(tehsil))
    name = clean(village)
    groups[key].add(name)
    # Many Himalayan villages include a survey number in parentheses.
    groups[key].add(re.sub(r"\s*\([\d /.-]+\)$", "", name).strip())

target = Path(__file__).resolve().parents[1] / "data/villages.json.gz"
rows = [[*key, "|" + "|".join(sorted(names)) + "|"] for key, names in sorted(groups.items())]
data = json.dumps(rows, ensure_ascii=False).encode()
compressed = gzip.compress(data, mtime=0)
target.write_bytes(compressed)
