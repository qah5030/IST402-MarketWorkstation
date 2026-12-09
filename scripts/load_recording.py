"""Load bundled public Yahoo observations for offline receipt-order replay.
Run from repo root: python -m scripts.load_recording
This does not update the live feed status or pretend observations are current.
"""
import json
from pathlib import Path
from backend.core import Store
root=Path(__file__).resolve().parents[1]
store=Store(root/'backend/data/market.sqlite')
recording=json.loads((root/'docs/evidence/yahoo-observations.json').read_text())
for r in sorted(recording['recent'],key=lambda x:x['received_time']):
    store.ingest(r['symbol'],r['source_time'],r['price'],r['day_volume'],r['source'],r['received_time'])
print('Loaded',len(recording['recent']),'recorded observations; live status is unchanged.')
