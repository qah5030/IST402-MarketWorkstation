"""Deterministic market observations, indicators and simulated accounting."""
import hashlib
import json
import math
import sqlite3
import time
from collections import deque
from pathlib import Path

class Store:
    def __init__(self, path):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript('''
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS observations (
          id TEXT PRIMARY KEY, symbol TEXT, source TEXT, source_time REAL,
          received_time REAL, price REAL, day_volume REAL, payload TEXT);
        CREATE TABLE IF NOT EXISTS bars (
          symbol TEXT, source TEXT, time INTEGER, open REAL, high REAL, low REAL,
          close REAL, volume REAL, complete INTEGER, revision INTEGER,
          PRIMARY KEY(symbol,source,time));
        CREATE TABLE IF NOT EXISTS events (
          id INTEGER PRIMARY KEY, created REAL, kind TEXT, payload TEXT);
        ''')
        self.db.commit()

    def event(self, kind, payload):
        self.db.execute('INSERT INTO events(created,kind,payload) VALUES(?,?,?)',
                        (time.time(), kind, json.dumps(payload)))
        self.db.commit()

    def events(self, entries):
        with self.db:
            self.db.executemany('INSERT INTO events(created,kind,payload) VALUES(?,?,?)',
                [(time.time(),kind,json.dumps(payload)) for kind,payload in entries])

    def ingest(self, symbol, ts, price, volume=0, source='Yahoo Finance', received=None):
        if not all(math.isfinite(x) for x in (ts, price, volume)) or price <= 0 or volume < 0:
            raise ValueError('Invalid market observation')
        received = received or time.time()
        canonical = json.dumps([symbol, source, ts, price, volume], separators=(',', ':'))
        identity = hashlib.sha256(canonical.encode()).hexdigest()
        cursor = self.db.execute('INSERT OR IGNORE INTO observations VALUES(?,?,?,?,?,?,?,?)',
            (identity, symbol, source, ts, received, price, volume, canonical))
        if not cursor.rowcount:
            self.db.commit()
            return 'duplicate'
        bucket = int(ts // 60 * 60)
        # Rebuild from ordered source observations, including late arrivals. Receipt time
        # resolves equal source timestamps. A late observation does not trigger trading.
        rows = self.db.execute('''SELECT * FROM observations WHERE symbol=? AND source=?
            AND source_time>=? AND source_time<? ORDER BY source_time,received_time,id''',
            (symbol,source,bucket,bucket+60)).fetchall()
        rows = list({r['source_time']:r for r in rows}.values())
        prices = [r['price'] for r in rows]
        # Yahoo supplies cumulative day volume: sum only nonnegative consecutive deltas.
        # First tick has no baseline; session resets contribute zero, never day volume.
        prev = self.db.execute('''SELECT day_volume FROM observations WHERE symbol=? AND source=?
             AND source_time<? ORDER BY source_time DESC,received_time DESC LIMIT 1''',
             (symbol,source,bucket)).fetchone()
        baseline = prev[0] if prev else rows[0]['day_volume']
        bar_volume = 0
        for r in rows:
            bar_volume += max(0, r['day_volume'] - baseline)
            baseline = r['day_volume']
        existing = self.db.execute('SELECT revision FROM bars WHERE symbol=? AND source=? AND time=?',
                                  (symbol,source,bucket)).fetchone()
        self.db.execute('''INSERT OR REPLACE INTO bars VALUES(?,?,?,?,?,?,?,?,?,?)''',
            (symbol,source,bucket,prices[0],max(prices),min(prices),prices[-1],bar_volume,
             int(bucket+60 <= received), existing[0]+1 if existing else 1))
        # A late cumulative volume tick can alter the next bucket's first delta.
        following = self.db.execute('SELECT time FROM bars WHERE symbol=? AND source=? AND time>? ORDER BY time LIMIT 1',
                                   (symbol,source,bucket)).fetchone()
        if following:
            next_rows = self.db.execute('SELECT source_time,day_volume FROM observations WHERE symbol=? AND source=? AND source_time>=? AND source_time<? ORDER BY source_time,received_time,id',
                (symbol,source,following[0],following[0]+60)).fetchall()
            next_volume = 0
            for r in {r['source_time']:r for r in next_rows}.values():
                next_volume += max(0,r['day_volume']-baseline); baseline = r['day_volume']
            self.db.execute('UPDATE bars SET volume=?, revision=revision+1 WHERE symbol=? AND source=? AND time=?',
                            (next_volume,symbol,source,following[0]))
        self.db.commit()
        return 'revised' if existing else 'inserted'

    def bars(self, symbol, source='Yahoo Finance', now=None):
        now = now if now is not None else time.time()
        self.db.execute('UPDATE bars SET complete=1 WHERE symbol=? AND source=? AND time+60<=? AND complete=0',
                        (symbol,source,now))
        self.db.commit()
        return [dict(r) for r in self.db.execute('SELECT * FROM bars WHERE symbol=? AND source=? ORDER BY time', (symbol,source))]

class Rolling:
    def __init__(self, window):
        self.window, self.values, self.total = window, deque(), 0.0
    def add(self, value):
        self.values.append(value); self.total += value
        if len(self.values)>self.window: self.total -= self.values.popleft()
        return self.total/self.window if len(self.values)==self.window else None

def indicators(bars, short=5, long=20):
    if not 1 <= short < long: raise ValueError('Require 1 <= short < long')
    fast, slow, previous, result = Rolling(short), Rolling(long), None, []
    for bar in bars:
        # Incomplete bars are visible but never enter the strategy calculations.
        if not bar['complete']:
            result.append({**bar,'fast':None,'slow':None,'signal':'provisional'}); continue
        a,b = fast.add(bar['close']), slow.add(bar['close'])
        signal='hold'
        if a is not None and b is not None:
            difference = a-b
            if previous is not None:
                if previous <= 0 < difference: signal='buy'
                elif previous >= 0 > difference: signal='sell'
            previous=difference
        result.append({**bar,'fast':a,'slow':b,'signal':signal})
    return result

class Account:
    def __init__(self, cash=10000):
        self.initial=cash; self.cash=cash; self.quantity=0; self.cost=0; self.realized=0; self.orders=[]
    def snapshot(self, price=0):
        return dict(initial=self.initial,cash=self.cash,quantity=self.quantity,cost=self.cost,
                    realized=self.realized,unrealized=self.quantity*(price-self.cost),
                    equity=self.cash+self.quantity*price,orders=self.orders)
    def execute(self, action, price, timestamp, reason='SMA crossover', fee=1, units=1):
        if action not in ('buy','sell') or not math.isfinite(price) or price<=0:
            return None
        quantity = units if action=='buy' else self.quantity
        status = 'filled'
        if action=='buy' and self.cash < price*quantity+fee: status='rejected: insufficient cash'
        if action=='sell' and self.quantity==0: status='rejected: no position'
        if status=='filled':
            if action=='buy':
                self.cost=(self.cost*self.quantity+price*quantity+fee)/(self.quantity+quantity)
                self.quantity+=quantity; self.cash-=price*quantity+fee
            else:
                self.realized+=quantity*(price-self.cost)-fee
                self.cash+=quantity*price-fee; self.quantity=0; self.cost=0
        order=dict(action=action,quantity=quantity,price=price,time=timestamp,fee=fee,status=status,reason=reason)
        self.orders.append(order)
        return order

def backtest(bars):
    account=Account(); pending=None; curve=[]
    units=.01 if bars and bars[0].get('symbol')=='BTC-USD' else 1
    for bar in indicators(bars):
        if not bar['complete']: continue
        # A signal on close t can execute only at the NEXT observed bar's open.
        if pending: account.execute(pending,bar['open'],bar['time'],units=units)
        pending=bar['signal'] if bar['signal'] in ('buy','sell') else None
        curve.append({'time':bar['time'],'equity':account.snapshot(bar['close'])['equity']})
    settled=[b for b in bars if b['complete']]
    price=settled[-1]['close'] if settled else 0
    state=account.snapshot(price)
    peak=account.initial; drawdown=0
    for point in curve:
        peak=max(peak,point['equity']); drawdown=max(drawdown,(peak-point['equity'])/peak)
    return {**state,'return_pct':100*(state['equity']/account.initial-1),'max_drawdown_pct':100*drawdown,
            'curve':curve,'pending':pending,'assumptions':f'Long only; buy {units} units; sell entire position; next-bar open; $1 per fill; no slippage; unfilled last signal.'}

def fixture():
    # Deliberately synthetic, reproducible oscillation for accounting/replay checks.
    bars=[]; last=100
    for i in range(180):
        close=100+8*math.sin(i/9)+i*.025
        bars.append(dict(symbol='DEMO',source='Synthetic fixture',time=1736168400+i*60,
                         open=last,high=max(last,close)+.5,low=min(last,close)-.5,
                         close=close,volume=200+int(100*abs(math.cos(i))),complete=1,revision=1))
        last=close
    return bars
