# Design and data flow

Yahoo `yfinance.AsyncWebSocket` → validation → immutable SQLite observations → minute OHLCV bars → FastAPI `/ws` → Vue + TradingView Lightweight Charts. SQLite uses WAL and initializes tables on import. The source is BTC-USD because it can provide observations outside equity-market hours. Provider timing remains visible; a refreshed display does not prove a fresh source.

## SQLite schema

| Table | Identity | Fields and purpose |
| --- | --- | --- |
| observations | SHA-256 of symbol, source, source time, price and cumulative volume | Source time, receipt time, raw normalized payload, price, day volume. Exact retransmissions are ignored. Distinct corrections remain in the audit trail. |
| bars | symbol + source + minute start | OHLC, observed volume, complete flag, revision counter. A corrected or late tick rebuilds its minute from source-time order. |
| events | sequential id | Creation time, kind and JSON payload for checked decisions, processed candles and durable account snapshots. |

For equal source timestamps, the latest receipt wins the candle calculation while both raw observations remain stored. This is an explicit policy, because Yahoo does not provide a stable correction sequence here. A late observation can revise a closed bar. It does not retroactively alter completed account trades. Signals and AI decisions are checked against the current completed candle revision before execution.

Yahoo volume is cumulative day volume, so volume uses positive consecutive deltas rather than summing cumulative values. The first observed cumulative value is a baseline, not a trade. A decrease is treated as a session reset. Late records also recalculate the next available bucket's first volume delta. Missing ticks and the initial baseline can undercount volume; this is observed feed volume, not an assertion of complete exchange volume. Historical Yahoo bars retain Yahoo's historical interval volume and separate source labels.

Current candles are provisional until their minute ends according to the server clock. A bar is finalized only if observed; missing intervals are not invented. A source timestamp over five seconds in the future is rejected. Source age uses source time, while receipt time independently records arrival. Feed unavailability, intentional disconnection and source staleness remain visible.

## Replay and strategy

Recorded replay processes only the first N raw observations sorted by receipt time, rebuilding an isolated in-memory store. Its clock is the last included receipt, so future revisions and candle completion are not visible early. The synthetic demo replays an explicit completed-candle prefix. Neither changes the live account or fabricates a live feed.

The running sum SMA uses the most recent 5 and 20 completed closes. An upward transition from fast-minus-slow <= 0 to > 0 signals buy; a downward transition from >= 0 to < 0 signals sell. The first fully initialized relation is not a crossover. Unfinished candles are displayed without entering the rolling calculation. Batch-prefix results and pandas rolling means/crossovers serve as independent checks.

Backtesting consumes chronological complete bars. A close-time signal is pending until the next complete bar and fills at that next bar's opening price. The last pending signal stays unfilled. Tests compare prefixes with the same prefix of the full run to guard against look-ahead. Historical data may contain later vendor corrections; this is a corrected-data historical backtest, not proof of what a historical trader actually received. Backtest universes include one chosen surviving instrument and one day of available history, leaving survivorship and sample-selection limitations. Parameters were fixed at 5/20 rather than tuned for a positive result. No parameter search or out-of-sample profitability claim is made.

## Simulated execution and accounting

The account starts with $10,000, no borrowing and no shorting. BTC buys use 0.01 units; the synthetic low-priced fixture buys one unit. Sells close the entire position. Each fill charges $1; rejected orders are recorded without charging a fee. Buy cost basis includes its fee. Realized P/L is sale proceeds minus sale fee minus the position cost basis. Unrealized P/L is quantity × (mark minus average cost). Equity is cash plus market value. No slippage, spread, fractional rounding, market depth or liquidity model is included.

Example: $1,000 cash; buy one at $100 plus $1, then one at $120 plus $1 → cash $778, quantity 2, average cost $111. At $130, unrealized P/L is $38. Sell both for $260 minus $1 → cash $1,037 and realized P/L $37.

The live AI execution clock differs from historical execution: it uses the most recent observed price after the completed signal candle. A lock prevents overlapping decisions. A processed-candle event prevents repeated orders on the same signal. Account snapshots are persisted across restarts. This is an educational simulator; no broker interfaces exist.

## AI service boundaries

Text, decision JSON and vision use OpenRouter's chat completions API with the configured model. Decision context contains recent bars, SMA values and crossover, feed age/status, and the simulated account/order history. The strict schema accepts only action buy/sell/hold and an explanation. Extra fields, invalid types/actions, malformed JSON, outages and stale context fail closed. A matching completed crossover, unchanged completed context, freshness and an unprocessed candle are necessary before a simulated action. A valid hold or disagreement is logged as skipped. No natural-language output can call an order endpoint.

Chat receives the live workstation context, including if the user is viewing DEMO; that distinction is stated in the interface. Vision receives the actual visible chart PNG and a question, with image size capped. Vision does not authorize trading. Model output is advisory and may be wrong.

OpenAI WebRTC audio requests a short-lived client secret from the backend. The browser negotiates SDP with OpenAI, sends microphone tracks, plays returned audio and displays transcript events. The server API key is never returned. Audio receives a context snapshot on connection and cannot trade. Permission errors, negotiation failures and provider errors release tracks and connections. No live audio success is claimed without a configured key and observed two-way session.

## Local security and scope

Bind services to loopback. Vite proxies API/WebSocket traffic. Cross-origin HTTP mutations and WebSocket origins are restricted to the local frontend. The localhost API is not an authenticated multi-user service and must not be exposed publicly. Credentials and live databases stay ignored. The source repo is private; instructor sharing must be arranged separately.

## References

- [Assignment overview](https://psu.instructure.com/courses/2484533/pages/assignment-4-overview-live-market-workstation)
- [Yahoo streaming through yfinance](https://ranaroussi.github.io/yfinance/reference/api/yfinance.AsyncWebSocket.html)
- [Lightweight Charts](https://github.com/tradingview/lightweight-charts)
- [OpenRouter chat API](https://openrouter.ai/docs/api/reference/overview)
- [OpenAI WebRTC real-time audio](https://developers.openai.com/api/docs/guides/voice-webrtc?voice-api=realtime)
