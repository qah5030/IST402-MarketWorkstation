import asyncio
import json
import pytest
from fastapi.testclient import TestClient
from fastapi import HTTPException
from backend import app as module
from backend.core import Store, Account, fixture

@pytest.fixture
def client(tmp_path,monkeypatch):
    monkeypatch.setattr(module,'store',Store(tmp_path/'api.db'))
    monkeypatch.setattr(module,'account',Account())
    return TestClient(module.app)

def test_demo_backtest_and_replay(client):
    assert len(client.get('/api/state?mode=demo').json()['bars'])==180
    assert len(client.get('/api/replay?source=demo&cursor=25').json()['bars'])==25
    assert client.get('/api/backtest?mode=demo').json()['orders']
    assert client.get('/api/replay?cursor=-1').status_code==400

def test_origin_and_input_validation(client):
    assert client.post('/api/bot/start',headers={'Origin':'https://evil.example'}).status_code==403
    assert client.post('/api/vision',json={'message':'check'}).status_code==400
    assert client.post('/api/chat',json={'message':''}).status_code==422

def test_audio_missing_key(client,monkeypatch):
    monkeypatch.delenv('OPENAI_API_KEY',raising=False)
    assert client.post('/api/audio/session').status_code==503

def test_provider_unavailable(client,monkeypatch):
    monkeypatch.delenv('OPENAI_API_KEY',raising=False);monkeypatch.delenv('OPENROUTER_API_KEY',raising=False)
    r=client.post('/api/chat',json={'message':'explain'})
    assert r.status_code==503 and 'No mock' in r.json()['detail']

def test_stale_decision_rejected(client,monkeypatch):
    monkeypatch.setitem(module.feed,'last_source',None)
    assert client.post('/api/decision?execute=true').status_code==409
    assert module.account.cash==10000

def setup_context(monkeypatch):
    b=fixture()[35:60]
    for bar in b: bar.update(fast=1,slow=0,signal='buy')
    snapshot={'bars':b,'feed':{'stale':False,'status':'receiving'},'account':{}}
    monkeypatch.setattr(module,'context',lambda:snapshot)
    monkeypatch.setattr(module,'state',lambda:{**snapshot,'bars':b+[dict(b[-1],time=b[-1]['time']+60,complete=0)]})

def test_invalid_ai_response_cannot_trade(client,monkeypatch):
    setup_context(monkeypatch)
    async def fake(*args):return '{"action":"BUY","explanation":"bad","quantity":999}'
    monkeypatch.setattr(module,'ask',fake)
    r=client.post('/api/decision?execute=true')
    assert r.status_code==502 and module.account.cash==10000

def test_checked_trade_and_idempotency(client,monkeypatch):
    setup_context(monkeypatch)
    async def fake(*args):return json.dumps({'action':'buy','explanation':'Matches completed crossover'})
    monkeypatch.setattr(module,'ask',fake)
    first=client.post('/api/decision?execute=true')
    assert first.status_code==200 and first.json()['order']['status']=='filled'
    assert client.post('/api/decision?execute=true').json()['order'] is None
    assert module.account.quantity==.01

def test_mismatch_skips(client,monkeypatch):
    setup_context(monkeypatch)
    async def fake(*args):return '{"action":"sell","explanation":"disagrees"}'
    monkeypatch.setattr(module,'ask',fake)
    assert client.post('/api/decision?execute=true').json()['order'] is None
    assert module.account.quantity==0

def test_recorded_replay_respects_receipt_time(client):
    module.store.ingest(module.SYMBOL,120,100,100,received=121)
    module.store.ingest(module.SYMBOL,150,110,130,received=151)
    first=client.get('/api/replay?cursor=1').json()
    second=client.get('/api/replay?cursor=2').json()
    assert first['bars'][0]['high']==100 and first['bars'][0]['complete']==0
    assert second['bars'][0]['high']==110

def test_older_completed_revision_during_model_call_skips(client,monkeypatch):
    setup_context(monkeypatch)
    snapshot=module.context()
    async def fake(*args):
        # A late correction to an older candle affects the signal context even
        # if the final signal candle's own revision counter is unchanged.
        snapshot['bars'][-2]['revision']+=1
        return '{"action":"buy","explanation":"old context"}'
    monkeypatch.setattr(module,'ask',fake)
    assert client.post('/api/decision?execute=true').json()['order'] is None
    assert module.account.quantity==0
