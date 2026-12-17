# IST 402 — Assignment 4.3: AI-Assisted Automated Trading and Interaction

Repository: [https://github.com/qah5030/IST402-MarketWorkstation](https://github.com/qah5030/IST402-MarketWorkstation)  
Assessed implementation commit: [`a1deac7a999e5cb01af55d5722f96de035cc7cab`](https://github.com/qah5030/IST402-MarketWorkstation/commit/a1deac7a999e5cb01af55d5722f96de035cc7cab)  
This is a cumulative application. Supporting evidence and videos are linked on the repository's current main branch. The repository is public for grader access.

Demonstration/process screencast: [Part 4.3 recorded demo, about 35 seconds](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/videos/part-4.3-demo.mp4).

The final recording shows real text/vision responses, a checked automatic hold, and Gemini Live speech input/output. Narration and microphone input are synthesized and labeled; the returned Gemini voice is actual provider output. No personal microphone/speaker rehearsal is claimed.

## Completed integrations

The decision endpoint sends recent market bars, indicators and crossover signals, feed status/age, and the simulated account to a model. The current verified model is `nvidia/nemotron-3.5-super-vl:free` through OpenRouter. Its response must match a strict JSON schema containing only buy/sell/hold and an explanation. Invalid output does not become an order.

Before a simulated action, the application independently requires fresh live data, a completed signal candle, agreement between the AI action and the computed crossover, unchanged candle time/revision after the provider call, and a candle that has not already been processed. A lock prevents overlapping decisions. Processed-candle markers and account snapshots are committed together. AI can veto a crossover with a hold; it cannot invent an actionable signal. The bot invokes the decision path automatically on newly completed bars and displays its last result.

The chatbot receives live workstation context and explains observations and simulated activity. Chart vision receives the actual visible chart as a PNG, rather than a text-only chart description. Both use live provider requests. Neither chatbot prose nor vision output authorizes trades.

## Live observations and tests

The live text, decision and vision requests returned HTTP 200 in the recorded walkthrough. The automatic bot returned a checked hold, skipped execution and preserved $10,000 cash with no position. This is evidence of that hold path, not a claim that a live AI buy was filled. Deterministic mocked tests separately verify that a matching valid buy can fill once, repeated processing skips, mismatched actions skip and malformed responses do not change the account.

The backend suite passed 33 tests, the production build passed and six browser checks passed. They cover unavailable providers, stale input, invalid response schemas, execution idempotency and audio configuration failure. Mocked checks and live-provider observations are identified separately in the evidence log.

## Verified Gemini audio integration

The backend relays PCM audio through Gemini Live without exposing the server key. The recorded check sent a synthesized 16 kHz PCM question through the browser capture boundary and received 241,920 bytes of genuine Gemini PCM audio, with a completed turn and transcript. The question asked for the simulated account balance; the model answered $10,000. This verifies a provider round trip using synthetic input, not a physical device test.

The final demo also shows successful HTTP 200 chat and chart-vision requests and a fresh checked automatic hold. No real order was placed; the account remained $10,000. Repeatable transport/worklet tests use mocks and are distinct from these live calls. Three PCM/worklet tests passed. OpenAI remains an optional paid provider; its earlier live request failed for exhausted credit, so the working demonstration uses Gemini.

## Process revision and model limitations

The initial model produced no usable completion, which was rejected without changing the account. A paid alternative returned HTTP 402, and Google free endpoints returned HTTP 429. A free NVIDIA vision model returned usable JSON and was selected with reasoning disabled and a larger output budget. One observed response repeated itself, and a decision explanation included an inconsistent numerical comparison. These are reasons to retain the deterministic checks and treat model explanations as fallible.

One relevant generated-code decision is the post-response revision check: the model call is asynchronous, so the source candle may change while the provider is responding. Rechecking its time and revision prevents a response from acting on an obsolete candle. The evidence log links the failed approaches, changed files, tests and remaining uncertainty.

## Submission status

The repository, source documentation, redacted evidence, disclosure and separate report/video are prepared. Personal microphone/speaker rehearsal, Canvas submission and the student's in-class presentation remain user actions; no completion is claimed for them. The student must review the code and be able to explain the application personally.

Supporting documents: [system design](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/DESIGN.md), [verification](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/VERIFICATION.md), [process evidence](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/EVIDENCE-LOG.md), [live request results](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/part-4.3-requests.json), [automatic bot outcome](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/automatic-bot.json), [observed AI limitations](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/AI-LIMITATIONS.md), [tool/model disclosure](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/AI-USE.md), [recording/presentation guide](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/RECORDING-GUIDE.md).

Earlier clean-source and cloud verification (historical checkpoint): [clean checkout and GitHub Actions evidence](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/CLEAN-CHECKOUT.md).

Updated evidence: [final recorded results](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/final-demo-results.json). Videos shorten provider waits and preserve the spoken question and reply. The demo is AI-assisted, not represented as the student speaking.
