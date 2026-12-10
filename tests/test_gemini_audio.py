import asyncio
import base64
import json
import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect
from backend.app import app
from backend import gemini_audio as gemini

ORIGIN={'origin':'http://127.0.0.1:5174'}

def test_config_never_exposes_keys(monkeypatch):
    monkeypatch.setenv('GEMINI_API_KEY','not-a-real-key')
    result=TestClient(app).get('/api/audio/config').json()
    assert result['gemini_configured'] and result['default_provider']=='gemini'
    assert 'not-a-real-key' not in json.dumps(result)

def test_missing_key_is_clear(monkeypatch):
    monkeypatch.delenv('GEMINI_API_KEY',raising=False);monkeypatch.delenv('GOOGLE_API_KEY',raising=False)
    with TestClient(app).websocket_connect('/ws/audio/gemini',headers=ORIGIN) as ws:
        assert 'GEMINI_API_KEY' in ws.receive_json()['message']

def test_cross_origin_audio_is_rejected():
    with pytest.raises(WebSocketDisconnect) as error:
        with TestClient(app).websocket_connect('/ws/audio/gemini',headers={'origin':'https://other.example'}): pass
    assert error.value.code==1008

@pytest.mark.parametrize('message',[{'type':'trade','action':'buy'},{'type':'audio','data':'invalid!!'},{'type':'audio','data':base64.b64encode(b'odd').decode()},{'type':'audio','data':'A'*40000}])
def test_invalid_audio_cannot_reach_provider(message):
    with pytest.raises(ValueError): gemini.audio_input(message)

def test_pcm_protocol_and_transcriptions():
    encoded=base64.b64encode(b'\x00\x00\xff\x7f').decode()
    assert gemini.audio_input({'type':'audio','data':encoded})['realtimeInput']['audio']['mimeType']=='audio/pcm;rate=16000'
    events=list(gemini.output_events({'serverContent':{'interrupted':True,'inputTranscription':{'text':'hello'},'outputTranscription':{'text':'hi'},'modelTurn':{'parts':[{'inlineData':{'mimeType':'audio/pcm;rate=24000','data':encoded}}]},'turnComplete':True}}))
    assert [e['type'] for e in events]==['interrupted','transcript','transcript','audio','turn_complete']
    assert events[3]['sample_rate']==24000

def test_bidirectional_relay_with_mocked_provider(monkeypatch):
    class Provider:
        def __init__(self):self.sent=[];self.audio_received=asyncio.Event();self.returned=False;self.closed=False
        async def __aenter__(self):return self
        async def __aexit__(self,*args):self.closed=True
        async def send(self,text):
            data=json.loads(text);self.sent.append(data)
            if 'realtimeInput' in data:self.audio_received.set()
        async def recv(self):return '{"setupComplete":{}}'
        def __aiter__(self):return self
        async def __anext__(self):
            await self.audio_received.wait()
            if self.returned:await asyncio.Event().wait()
            self.returned=True
            return json.dumps({'serverContent':{'outputTranscription':{'text':'Account is simulated'},'modelTurn':{'parts':[{'inlineData':{'mimeType':'audio/pcm;rate=24000','data':'AAAAAA=='}}]},'turnComplete':True}})
    provider=Provider(); captured={}
    def connect(url,**kwargs):captured.update(url=url,**kwargs);return provider
    monkeypatch.setenv('GEMINI_API_KEY','test-key');monkeypatch.setattr(gemini,'connect',connect)
    with TestClient(app).websocket_connect('/ws/audio/gemini',headers=ORIGIN) as ws:
        assert ws.receive_json()['type']=='ready'
        ws.send_json({'type':'audio','data':'AAAAAA=='})
        assert ws.receive_json()['type']=='transcript'
        assert ws.receive_json()['type']=='audio'
        assert ws.receive_json()['type']=='turn_complete'
    assert 'test-key' not in captured['url']
    assert captured['additional_headers']['x-goog-api-key']=='test-key'
    assert provider.sent[0]['setup']['generationConfig']['responseModalities']==['AUDIO']
    assert 'simulated workstation' in provider.sent[0]['setup']['systemInstruction']['parts'][0]['text']
    assert provider.sent[1]['realtimeInput']['audio']['data']=='AAAAAA=='
    assert provider.closed

def test_provider_quota_error_is_not_a_success(monkeypatch):
    class Provider:
        async def __aenter__(self):return self
        async def __aexit__(self,*args):pass
        async def send(self,text):pass
        async def recv(self):return json.dumps({'error':{'code':429,'message':'quota exceeded'}})
    monkeypatch.setenv('GEMINI_API_KEY','test-key');monkeypatch.setattr(gemini,'connect',lambda *a,**k:Provider())
    with TestClient(app).websocket_connect('/ws/audio/gemini',headers=ORIGIN) as ws:
        error=ws.receive_json()
        assert error['type']=='error' and 'free-tier quota' in error['message']
