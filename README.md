# Signal Desk — IST 402 Assignment 4

A local Vue/FastAPI/SQLite workstation for BTC-USD, with Yahoo streaming observations, candlesticks and volume, SMA 5/20, simulated accounting and backtesting, checked AI decisions, grounded chat, chart vision, and Gemini Live WebSocket audio with an optional OpenAI WebRTC route.

**All trading is simulated. Gemini Live is the default audio provider. Gemini Live input/output has been verified through the backend using synthesized speech. A refreshed Part 4.3 recording demonstrates labeled synthetic input and real Gemini output; physical microphone/speaker rehearsal remains needed; OpenAI rejected audio calls because its API account had no remaining credits.** Synthetic fixtures and mocked tests are labeled separately from live observations.

## Start from a clean checkout

Use Python 3.13 and Node 22 or later. Run commands from the repository root.

```sh
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
npm --prefix frontend ci
.venv/bin/python -m uvicorn backend.app:app --host 127.0.0.1 --port 8004
```

In another terminal:

```sh
npm --prefix frontend run dev
```

Open http://127.0.0.1:5174. SQLite initializes automatically at `backend/data/market.sqlite`. No credentials are needed for Yahoo, the synthetic fixture, replay or backtests. The system uses a verified CA bundle from certifi for Yahoo TLS; it does not disable certificate checks.

Set `OPENROUTER_API_KEY` and a vision-capable `MODEL_ID` (the verified free model was `nvidia/nemotron-3.5-super-vl:free`) in the ignored `.env` for text, decisions and vision. Alternatively set `OPENAI_API_KEY` and set `MODEL_ID` to an OpenAI model identifier for those capabilities. For the default Gemini audio option, set `GEMINI_API_KEY` and `GEMINI_AUDIO_MODEL=gemini-3.8-live`. Use a Google AI Studio project with free-tier Live API access; the app does not enable billing or guarantee quota availability. The optional paid OpenAI audio option uses `OPENAI_API_KEY` and `AUDIO_MODEL`. Connecting sends microphone audio and a workstation context snapshot to the selected provider. There is no automatic fallback to OpenAI. Keys stay on the backend. Do not commit `.env` or database files.

## Exercise the workstation

1. Watch Yahoo BTC-USD source age and feed status. Price is streamed from Yahoo to FastAPI, persisted, aggregated into minute bars, and sent to Vue over `/ws`.
2. Choose **Load Yahoo history** to warm up SMAs without waiting twenty live minutes. Historical bars are labeled `Yahoo historical` in API data; streaming bars override overlapping historical timestamps. Use **Historical backtest** for a separate historical-only evaluation.
3. Choose **Synthetic · DEMO** to inspect 180 reproducible candles. Backtest displays orders, fees, returns, drawdown and equity. This fixture is not real market performance.
4. Replay stored observations or the synthetic candle prefix. Real replay rebuilds bars in receipt order and only exposes records received by its replay clock.
5. Inspect SQLite records and test feed disconnect/reconnect. AI execution refuses stale or disconnected data.
6. Ask the copilot, interpret the visible chart PNG, inspect a decision, or enable the automatic bot. Decisions are checked against completed SMA crossover, source freshness, unchanged candle identity/revision and prior execution. AI can veto a signal; it cannot invent one. Live fills buy 0.01 BTC or sell the entire position at the latest observed price after the signal candle, charging $1.
7. Select Gemini for the free-tier option, then connect audio after configuring its key. OpenAI remains an explicitly selected paid alternative. The audio assistant explains a context snapshot and cannot place orders. Disconnect releases tracks and connection resources.

## Verify

```sh
.venv/bin/python -m pytest tests -q
npm --prefix frontend run build
cd frontend
npx playwright install chromium
npx playwright test
npm run test:audio
```

GitHub Actions runs these checks on pushes and pull requests. Browser checks cover fixture/backtest/replay, feed disconnection, and missing audio configuration; no external API keys are needed in CI.

## Evidence and submissions

- [System design and accounting](docs/DESIGN.md)
- [Verification results and limitations](docs/VERIFICATION.md)
- [Curated process evidence](docs/EVIDENCE-LOG.md)
- [AI tool and model disclosure](AI-USE.md)
- [Recording and presentation guide](docs/RECORDING-GUIDE.md)
- [Part 4.1 report](submissions/part-4.1/report.md)
- [Part 4.2 report](submissions/part-4.2/report.md)
- [Part 4.3 report](submissions/part-4.3/report.md)

Upload only each part's `report.md` to its matching Canvas item. The private repository and video links must be accessible to the instructor. Instructor access has not been established. Reports distinguish implemented features from missing live-audio evidence; the assignment is not fully satisfied until that evidence and the student presentation are completed.

For offline replay of a small real observation excerpt, run `python -m scripts.load_recording` with the project's virtual environment, then use replay in Yahoo view. The bundled excerpt preserves original times and does not establish a current live connection. Synthetic fixture replay remains available independently.

Current audio setup and verification: [Gemini audio guide](docs/GEMINI-AUDIO.md). Earlier reports/videos preserve the original implementation and must be refreshed after a successful live audio demonstration.
