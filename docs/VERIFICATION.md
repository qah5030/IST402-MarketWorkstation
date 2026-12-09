# Verification results

Verified locally on December 8, 2026. Raw terminal results and browser request logs are in [evidence](evidence/).

| Check | Result | Scope |
| --- | --- | --- |
| Backend tests | 23 passed | Observation identity/duplicates, same-time and late revisions, volume deltas, reopening SQLite, duplicate write-lock release, pandas SMA/crossover reference, batch versus prefix, incomplete bars, accounting, no look-ahead, schema rejection, older-context revision during a model call, provider absence, idempotency and replay receipt clock. Model-action tests are mocked. |
| Frontend build | Passed | Vue/Vite production compilation. |
| Browser tests | 3 passed | Fixture/backtest/replay, visible feed disconnect/reconnect, missing audio key failure. No fake provider success. |
| Yahoo live streaming | Observed | Real BTC-USD observations reached SQLite and the browser WebSocket chart. Source and receipt timestamps retained. Part 4.1 recording shows the path and unavailable-feed test. |
| Yahoo history/backtest | Observed | Historical minute bars loaded into a separate source and evaluated. See captured JSON; numbers are sample-specific, not a profitability claim. |
| Live text | HTTP 200 | NVIDIA model through OpenRouter returned workstation-grounded text. One response repeated itself. |
| Live decision API | HTTP 200 | Valid hold JSON parsed; no execution was requested during inspection. |
| Live automatic bot | Observed hold/skip | Bot invoked the provider, checked a hold and skipped execution, preserving $10,000 cash/no position. See [automatic bot](evidence/automatic-bot.json). No live autonomous buy/fill is claimed. |
| Live chart vision | HTTP 200 | Actual rendered PNG sent; provider returned an image interpretation. This does not prove every interpretation is correct. |
| Live two-way audio | NOT VERIFIED | No OpenAI key was available. Backend/browser error tests pass, but a live session and two-way speech demonstration remain required. |
| Recordings | Three captioned browser walkthroughs | Separate videos for Parts 4.1, 4.2 and 4.3; each intended to be 30–60 seconds. Part 4.3 clearly identifies the missing audio capability. |

## Independent reference and accounting

SMA and crossover outputs are compared to pandas rolling windows across every fixture close, with incremental prefixes compared to full-batch outputs. The synthetic backtest yields approximately $10,028.79 final equity, 0.29% return and 0.05% maximum drawdown; its six orders include one rejected sell from an initially empty position. This artificial oscillating fixture verifies behavior; it is not investment evidence.

Fee-inclusive known accounting: buy at 100 and 120 with $1 fees from $1,000; mark both at 130; then sell. Cash progresses to $778 then $1,037, with $38 unrealized before sale and $37 realized after sale.

## Interpretation limits

- Provider text and vision can be wrong, inconsistent or repetitive. [Observed examples](AI-LIMITATIONS.md) are retained. Deterministic checks govern orders.
- Yahoo tick volume is an observed positive-delta estimate, not guaranteed exchange-complete volume. Missing observations, clock differences and vendor revisions remain possible.
- Backtests use corrected historical data, a single selected instrument, fixed parameters and a short sample. They omit spread/slippage and cannot establish future performance. A positive return is not required by the rubric.
- The live bot demonstrated a checked hold, while deterministic mocked tests demonstrated a matching buy and duplicate suppression. These are distinct claims.
- Instructor access, Canvas uploads, and the student's live presentation are not verified by local software tests.

## Reproduction

Run the README commands without credentials for deterministic tests and fixture/replay behavior. Provider integrations require appropriate keys and current provider availability. The clean-checkout result and GitHub Actions status are recorded in `CLEAN-CHECKOUT.md` when available; the workflow's existence alone is not a passed cloud run.
