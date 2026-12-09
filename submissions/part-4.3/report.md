# IST 402 — Assignment 4.3: AI-Assisted Automated Trading and Interaction

Repository: [https://github.com/qah5030/IST402-MarketWorkstation](https://github.com/qah5030/IST402-MarketWorkstation)  
Assessed implementation commit: [`478a5ae2ffd715ca1912d59152fa79dd223ae48b`](https://github.com/qah5030/IST402-MarketWorkstation/commit/478a5ae2ffd715ca1912d59152fa79dd223ae48b)  
This is a cumulative application. Supporting evidence and videos are linked on the repository's current main branch. The repository is private; instructor access must be confirmed before submission.

Demonstration/process screencast: [Part 4.3 captioned browser video, about 37 seconds](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/videos/part-4.3.webm).

**Outstanding requirement:** the real-time audio integration is implemented, but no OpenAI API key was available. Two-way live speech has not been demonstrated. This part is not fully complete against the assignment requirements.

## Completed integrations

The decision endpoint sends recent market bars, indicators and crossover signals, feed status/age, and the simulated account to a model. The current verified model is `nvidia/nemotron-3.5-super-vl:free` through OpenRouter. Its response must match a strict JSON schema containing only buy/sell/hold and an explanation. Invalid output does not become an order.

Before a simulated action, the application independently requires fresh live data, a completed signal candle, agreement between the AI action and the computed crossover, unchanged candle time/revision after the provider call, and a candle that has not already been processed. A lock prevents overlapping decisions. Processed-candle markers and account snapshots are committed together. AI can veto a crossover with a hold; it cannot invent an actionable signal. The bot invokes the decision path automatically on newly completed bars and displays its last result.

The chatbot receives live workstation context and explains observations and simulated activity. Chart vision receives the actual visible chart as a PNG, rather than a text-only chart description. Both use live provider requests. Neither chatbot prose nor vision output authorizes trades.

## Live observations and tests

The live text, decision and vision requests returned HTTP 200 in the recorded walkthrough. The automatic bot returned a checked hold, skipped execution and preserved $10,000 cash with no position. This is evidence of that hold path, not a claim that a live AI buy was filled. Deterministic mocked tests separately verify that a matching valid buy can fill once, repeated processing skips, mismatched actions skip and malformed responses do not change the account.

The backend suite passed 23 tests, the production build passed and three browser checks passed. They cover unavailable providers, stale input, invalid response schemas, execution idempotency and audio configuration failure. Mocked checks and live-provider observations are identified separately in the evidence log.

## Audio implementation and remaining gap

The backend creates a short-lived OpenAI session secret without exposing the server key. The browser uses WebRTC to send microphone audio and play returned speech. Transcript and error events are handled; disconnection releases microphone tracks and connection resources. The audio assistant receives a context snapshot and cannot place orders.

With no OpenAI key configured, the demonstrated result is a clear HTTP 503 configuration error and disconnected state. The recording does not claim this error satisfies the required live audio demonstration. A real key, successful two-way session and replacement evidence/video are still required.

## Process revision and model limitations

The initial model produced no usable completion, which was rejected without changing the account. A paid alternative returned HTTP 402, and Google free endpoints returned HTTP 429. A free NVIDIA vision model returned usable JSON and was selected with reasoning disabled and a larger output budget. One observed response repeated itself, and a decision explanation included an inconsistent numerical comparison. These are reasons to retain the deterministic checks and treat model explanations as fallible.

One relevant generated-code decision is the post-response revision check: the model call is asynchronous, so the source candle may change while the provider is responding. Rechecking its time and revision prevents a response from acting on an obsolete candle. The evidence log links the failed approaches, changed files, tests and remaining uncertainty.

## Submission status

The repository, source documentation, redacted evidence, disclosure and separate report/video are prepared. Live audio, instructor access, Canvas submission and the student's in-class presentation remain outstanding. The student must review the code and be able to explain the application personally.

Supporting documents: [system design](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/DESIGN.md), [verification](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/VERIFICATION.md), [process evidence](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/EVIDENCE-LOG.md), [live request results](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/part-4.3-requests.json), [automatic bot outcome](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/automatic-bot.json), [observed AI limitations](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/AI-LIMITATIONS.md), [tool/model disclosure](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/AI-USE.md), [recording/presentation guide](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/RECORDING-GUIDE.md).

Clean-source and cloud verification: [23 backend tests, production build and passed GitHub Actions](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/CLEAN-CHECKOUT.md).
