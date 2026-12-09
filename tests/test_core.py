import math
import pandas as pd
import pytest
from backend.core import Store, Account, indicators, backtest, fixture

def test_duplicate_revision_late_and_volume(tmp_path):
    s=Store(tmp_path/'test.db')
    assert s.ingest('X',120,10,100,received=121)=='inserted'
    assert s.ingest('X',120,10,100,received=122)=='duplicate'
    s.ingest('X',150,12,120,received=151)
    s.ingest('X',130,9,110,received=181)
    bar=s.bars('X',now=181)[0]
    assert (bar['open'],bar['high'],bar['low'],bar['close'],bar['volume'])==(10,12,9,12,20)
    assert bar['complete']==1 and bar['revision']==3
    assert s.db.execute('SELECT COUNT(*) FROM observations').fetchone()[0]==3

def test_late_tick_revises_following_volume(tmp_path):
    s=Store(tmp_path/'test.db')
    s.ingest('X',120,10,100,received=121)
    s.ingest('X',181,12,150,received=182)
    assert s.bars('X',now=200)[1]['volume']==50
    s.ingest('X',150,11,130,received=201)
    assert s.bars('X',now=201)[1]['volume']==20

def test_persistence_and_incomplete(tmp_path):
    path=tmp_path/'persist.db'; s=Store(path)
    s.ingest('X',120,10,received=121)
    assert Store(path).bars('X',now=150)[0]['complete']==0
    assert Store(path).bars('X',now=181)[0]['complete']==1

@pytest.mark.parametrize('bad',[float('nan'),float('inf'),-1,0])
def test_bad_prices_rejected(tmp_path,bad):
    with pytest.raises(ValueError): Store(tmp_path/'bad.db').ingest('X',120,bad)

def test_incremental_matches_pandas_and_batch():
    bars=fixture(); results=indicators(bars)
    close=pd.Series([b['close'] for b in bars])
    for window,key in [(5,'fast'),(20,'slow')]:
        reference=close.rolling(window).mean()
        for i,r in enumerate(results):
            assert r[key] is None if math.isnan(reference.iloc[i]) else r[key]==pytest.approx(reference.iloc[i])
            assert r[key]==indicators(bars[:i+1])[-1][key]
    difference=close.rolling(5).mean()-close.rolling(20).mean()
    expected=['buy' if i and difference.iloc[i-1]<=0<difference.iloc[i] else 'sell' if i and difference.iloc[i-1]>=0>difference.iloc[i] else 'hold' for i in range(len(close))]
    assert [r['signal'] for r in results]==expected

def test_open_candle_cannot_trigger():
    bars=fixture(); bars[-1]['complete']=0; bars[-1]['close']=1e9
    assert indicators(bars)[-1]['signal']=='provisional'
    assert backtest(bars)['orders']==backtest(bars[:-1])['orders']

def test_account_known_example():
    a=Account(1000); a.execute('buy',100,1); a.execute('buy',120,2)
    assert a.cash==778 and a.quantity==2 and a.cost==111
    assert a.snapshot(130)['unrealized']==38
    a.execute('sell',130,3)
    assert a.cash==1037 and a.realized==37 and a.quantity==0
    assert a.execute('sell',130,4)['status'].startswith('rejected')
    assert Account(20).execute('buy',100,1)['status'].startswith('rejected')

def test_backtest_next_open_no_lookahead():
    bars=fixture(); results=indicators(bars); bt=backtest(bars)
    for order in bt['orders']:
        i=next(i for i,b in enumerate(bars) if b['time']==order['time'])
        assert results[i-1]['signal']==order['action']
        assert order['price']==bars[i]['open']
    for n in (30,60,90):
        prefix=backtest(bars[:n])
        assert prefix['orders']==[o for o in bt['orders'] if o['time']<=bars[n-1]['time']]

def test_same_timestamp_correction_keeps_audit_and_rebuilds(tmp_path):
    s=Store(tmp_path/'correction.db')
    s.ingest('X',120,100,100,received=121)
    s.ingest('X',120,10,100,received=122)
    bar=s.bars('X',now=181)[0]
    assert bar['high']==10 and bar['close']==10 and bar['revision']==2
    assert s.db.execute('SELECT COUNT(*) FROM observations').fetchone()[0]==2

def test_duplicate_releases_write_transaction(tmp_path):
    path=tmp_path/'parallel.db'; first=Store(path); second=Store(path)
    first.ingest('X',120,10,100,received=121)
    first.ingest('X',120,10,100,received=122)
    # A duplicate must not retain SQLite's write lock across independent connections.
    assert second.ingest('X',121,11,101,received=123)=='revised'
