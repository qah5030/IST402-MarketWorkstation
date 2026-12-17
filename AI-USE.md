# AI tool and model disclosure

Codex was used on December 8, 2026 to read the assignment requirements, implement and review Vue/FastAPI/SQLite code, write automated tests, inspect the running app, prepare documentation and reports, and record browser demonstrations. Codex was identified as based on the GPT-6 family; its exact model variant was not exposed in this session and should not be guessed. No other coding agent or delegated sub-agent was used. The student must review and be able to explain the submitted code and results.

The in-application provider is OpenRouter. An existing local OpenRouter key was configured without putting the key in chat, source control or evidence. The initial configured model produced empty usable content when its completion budget was insufficient. A strict decision check rejected that output without executing an order. An attempted switch to `openai/gpt-4o-mini` was rejected with HTTP 402 because the account had no purchased credits. Google Gemma free endpoints returned upstream HTTP 429. A live smoke test of `nvidia/nemotron-3.5-super-vl:free` returned valid decision JSON, so this vision-capable free model was selected with reasoning disabled and a 1,600-token output limit. Free-provider availability and rate limits can change. Runtime verification artifacts report the actual successes and failures.

The selected model is used for trading-decision JSON, grounded chatbot replies and chart-PNG interpretation. Application code validates JSON and independently gates any simulated execution. Model output never directly changes cash or positions.

OpenAI's real-time API is the implemented audio integration, using a server-created client secret and browser WebRTC. No OpenAI API key was available. No live two-way audio session or model identity for an actual audio call is claimed. The configured default `AUDIO_MODEL=gpt-realtime` is a setting, not evidence that the model was used.

The writing-style skill was consulted. Its search returned an unrelated academic email; no suitable assignment-report writing reference was selected. Reports use direct language and observed facts. They must not be described as the student's unaided writing.

No AI-generated financial result was substituted for calculated results. The synthetic fixture is explicitly labeled; mocked model tests are independent of live-provider observations. The evidence log includes failures and revised approaches. No humanizer or AI detector was used for this assignment.

## December 10 update: Gemini audio alternative

After the OpenAI credential endpoint accepted a key, the actual audio SDP exchange returned HTTP 429 with `credit_balance_exhausted`. A credential response was not treated as a successful audio session. Codex added an inline error message and a Gemini Live alternative after checking Google's current free-tier pricing and protocol documentation. Gemini receives audio plus a workstation snapshot through a server-side WebSocket relay. Model configuration is `gemini-3.8-live`; this is not a claim that a live call succeeded. Automated checks use labeled mocked services and a synthetic microphone. No real user microphone audio was captured by the agent. The user's key and live two-way speech verification are still needed.

## Final demonstration recordings

Codex recorded the running local app and prepared three edited MP4 walkthroughs. Parts 4.1 and 4.2 use macOS synthesized narration; this is not the student’s voice. Part 4.3 injects locally synthesized PCM at the browser capture boundary and records actual Gemini Live audio/transcripts, alongside actual text/vision responses and an actual automatic checked hold. There are no mocked provider responses in these final videos. Video edits shorten waits; the audio question and provider response are preserved. FFmpeg encodes the clips and mixes provider PCM with the synthetic question. The headless audio device did not establish physical microphone/speaker playback, which remains a device-rehearsal limitation. The student must personally present and understand the work.

A missing MODEL_ID setting caused a text request to hit a paid default and fail with HTTP 402. The free NVIDIA model setting was restored and the OpenRouter default was changed to its free model identifier, avoiding an accidental paid default when this setting is absent. Live text and vision requests in the final recording returned HTTP 200.
