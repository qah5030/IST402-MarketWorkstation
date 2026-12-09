# IST 402 — Assignment 4.1: Market Data and the Dashboard

Repository: [https://github.com/qah5030/IST402-MarketWorkstation](https://github.com/qah5030/IST402-MarketWorkstation)  
Assessed implementation commit: [`478a5ae2ffd715ca1912d59152fa79dd223ae48b`](https://github.com/qah5030/IST402-MarketWorkstation/commit/478a5ae2ffd715ca1912d59152fa79dd223ae48b)  
This is a cumulative application. Supporting evidence and videos are linked on the repository's current main branch. The repository is private; instructor access must be confirmed before submission.

Demonstration: [Part 4.1 captioned browser video, about 38 seconds](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/videos/part-4.1.webm).

## Completed work

Signal Desk is a local Vue frontend, FastAPI backend and SQLite database. The dashboard connects to Yahoo Finance through `yfinance.AsyncWebSocket` and shows BTC-USD minute candlesticks with corresponding observed volume. FastAPI persists each validated observation, forms candles, and sends chart state to Vue through an application WebSocket. The interface shows its data source, source age, feed status and whether the current candle is provisional. TradingView Lightweight Charts provides the financial chart and volume series.

BTC-USD was selected because streaming observations can be available outside equity-market hours. The app still checks actual timestamps rather than treating frequent refreshes as proof of fresh data. The recorded video shows real observations reaching the chart and database, an intentionally unavailable feed, reconnection and recorded replay.

## Data and design decisions

Raw observations retain content-based identity, symbol, source, source time, receipt time, price and cumulative day volume. Exact retransmissions are ignored. Distinct values at the same source timestamp remain in the audit log; the latest receipt is used when rebuilding that minute. Out-of-order observations rebuild their affected candle and can revise its OHLC values and observed volume. A late cumulative-volume observation also corrects the next available candle's baseline. Bars retain revision counters and completion state.

The volume series uses positive deltas from Yahoo's cumulative volume, rather than repeatedly adding the whole day total. The first cumulative reading is only a baseline. Missing ticks can therefore undercount volume. Historical Yahoo candles have a separate source label and can warm up the indicators; streaming candles take priority at overlapping timestamps.

Recorded replay rebuilds a separate in-memory database from a prefix of raw observations in receipt order. Its clock is the last included receipt time, so it cannot reveal a later correction before that correction arrived. Replay does not change the live paper account. An explicitly labeled synthetic fixture provides additional offline testing.

## Verification and process

The cumulative backend suite passed 23 tests; the Vue production build and three browser checks passed. Tests cover duplicate messages, revisions, late timestamps, volume baselines, incomplete candles, database reopening, receipt-order replay and a duplicate-write-lock regression. The live evidence includes real observation identities and both timestamp types.

Two failures led to changes. Python initially had no usable default CA path, so the backend was configured to use certifi while retaining certificate verification. The disconnect browser test also showed that cancelling the Yahoo client could lead to a reconnect. A feed-generation check now prevents an obsolete client from updating or restarting the feed. A duplicate INSERT early return was also corrected to release its SQLite transaction.

## Limitations

Yahoo availability, gaps and timing are outside the application's control. Observed tick volume is not guaranteed exchange-complete volume. The application is intended for one local backend and is not an authenticated hosted service. Instructor access and Canvas upload have not been completed by these software checks.

Supporting documents: [README/startup](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/README.md), [schema and data flow](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/DESIGN.md), [verification](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/VERIFICATION.md), [curated process log](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/EVIDENCE-LOG.md), [live observations](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/yahoo-observations.json), [AI disclosure](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/AI-USE.md).

Clean-source and cloud verification: [23 backend tests, production build and passed GitHub Actions](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/CLEAN-CHECKOUT.md).
