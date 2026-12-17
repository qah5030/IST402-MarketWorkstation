# Gemini Live audio — December 10, 2026

Gemini is the default audio provider. The application does not require OpenAI credits for this path and never automatically switches to paid OpenAI. Google lists a free tier for Gemini Live, but availability and quotas must be verified for the user's project. Use an unbilled project with free-tier access; this app does not change Google's billing settings or enforce an external account spending cap.

## Setup

1. Sign in to https://aistudio.google.com/apikey and create a project API key using a project with free-tier access. Do not enable paid billing for this demonstration.
2. Put it in the ignored `backend/.env` as `GEMINI_API_KEY=...`. Keep existing OpenRouter and OpenAI settings on their own lines; do not replace their keys.
3. Set `GEMINI_AUDIO_MODEL=gemini-3.8-live`, or another currently available Live model with free-tier access for this project.
4. Restart the backend, refresh the workstation, choose Gemini, and click Connect mic. Allow microphone access, ask about the simulated account, then listen for the spoken response. Disconnect after the demonstration.

## Implementation

The browser captures microphone samples through an AudioWorklet, converts them to signed PCM16 at 16 kHz, and sends chunks over the local `/ws/audio/gemini` WebSocket. FastAPI authenticates the upstream Gemini WebSocket using a server-side header; the long-lived API key is never sent to the browser or put in a URL. The backend sends fixed model setup and a snapshot of bars, indicators, feed age and simulated account. The browser is permitted to send audio/end messages only, not arbitrary provider setup or trading instructions.

Gemini responses provide PCM audio, transcriptions and interruption notifications. The browser schedules 24 kHz output on Web Audio, clears queued playback on interruption, and closes capture tracks, nodes, contexts and sockets on disconnect/failure. The assistant has no order tools and cannot change the simulated account.

## Verification status

- Backend tests cover missing keys, denied cross-origin access, input bounds, PCM encoding, header authentication, setup/context, bidirectional forwarding and cleanup, and provider quota rejection using mocked services.
- Browser checks distinguish optional OpenAI errors from default Gemini errors, prove no automatic paid fallback, and exercise mocked capture chunks through the PCM transport with mocked provider audio/transcript output.
- PCM checks verify signed little-endian encoding, clipping, resampling of a known waveform, and exact capture-worklet batching. The headless browser did not provide a reliable real-time audio render clock, so capture processing and transport wiring were tested separately rather than claiming a successful hardware microphone capture.
- The build passes. These checks are not evidence of a successful live Gemini service call or a real user's two-way spoken conversation.
- A Gemini key is now configured locally. A real Gemini Live session successfully transcribed locally synthesized speech and returned spoken PCM audio plus an account-grounded transcript. This verifies actual provider input/output through the backend relay, not a physical browser microphone or speaker. A refreshed Part 4.3 MP4 now captures labeled synthetic input and real provider output. The student should still rehearse their physical microphone and speakers before a live presentation.

## References

- Pricing/free-tier table: https://aistudio.google.com/docs/pricing#gemini-3.8-live
- Live API protocol: https://aistudio.google.com/api-reference/live
- Continuous PCM audio: https://aistudio.google.com/docs/live-api

Latest local checks: **33 backend tests, 6 browser checks, 3 PCM/worklet checks, and production build passed**. The feed browser test now restores a running feed before testing and reconnects in cleanup, so an interrupted earlier run cannot leave the next run starting in a paused state. These results do not change the pending live-provider verification status.

## Live-provider result — December 10, 2026

The synthetic question was “What is my simulated account balance? Please answer briefly.” Gemini transcribed it correctly and returned 371,522 bytes of audio, an assistant transcript reporting $10,000 cash/equity, and turn completion. No personal microphone audio or API key was saved in the evidence. See [live check](evidence/gemini-live-audio-check.json).

## Refreshed recorded demonstration

The new Part 4.3 MP4 shows a live Gemini browser-relay session using clearly labeled synthesized capture input. Gemini returned 241,920 bytes of PCM audio and completed its turn. The exported soundtrack mixes the synthesized question with the actual returned Gemini samples. Provider waits are shortened, while the question and response are preserved. This is a live API demonstration, not evidence that the student’s physical microphone/speaker has been tested. The current report and MP4 identify that boundary.
