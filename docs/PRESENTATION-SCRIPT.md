# Signal Desk — presentation script and click guide

Use this as a rehearsal script, then explain the code in your own words. The three short videos are separate Canvas deliverables; this script is for the longer live walkthrough. The videos use synthesized narration and explicitly labeled synthetic microphone input. Provider responses and application results are real observations. They are not recordings of the student's own voice.

## Before presenting

- Start backend on 8004 and frontend on 5174. Open http://127.0.0.1:5174/.
- Verify the feed says receiving and its source age is recent. Stop any automatic bot before beginning.
- Keep `.env`, API key pages, private browser tabs and terminal secrets off screen.
- Select Gemini for audio. Test your actual microphone and speakers before class; automated capture tests and a synthetic live API check do not replace that device check.
- If a provider fails, show its actual status and describe the limitation. Do not present a failed request as a successful integration.

## 1. Introduce the application

**Show:** dashboard, chart and simulated account.

“Signal Desk is a local market workstation. It connects live market observations, indicators, a simulated account, and AI explanations. The frontend uses Vue, the backend uses FastAPI, and SQLite stores the observations and activity. Every trade stays inside the simulation.”

## 2. Trace the market data

**Do:** point to Yahoo Finance, source age, feed status, candles and volume. Click Inspect SQLite records and expand the result.

“Yahoo Finance streams Bitcoin price observations to the backend. The backend records the source time and the time the observation arrived, then forms one-minute candles and sends updates to the browser through a WebSocket. A candle shows its opening, high, low and closing prices. The current candle is provisional until its interval ends.”

“SQLite keeps observation identities and revisions. Exact duplicates are ignored. Late observations can revise an affected candle. Recorded replay uses receipt order so a correction cannot appear before it arrived. The volume display uses positive differences between cumulative source readings, so missing observations can undercount volume.”

**Optional brief action:** Test feed disconnect → point to unavailable status → Reconnect feed. Do not leave the feed paused.

## 3. Explain and evaluate the strategy

**Do:** choose Synthetic · DEMO, point to SMA 5 and SMA 20, click Backtest current data, and show the order ledger.

“This clearly labeled synthetic fixture makes the crossover strategy easy to inspect. The moving averages use five and twenty completed closing prices. An upward crossover creates a buy signal, and a downward crossover creates a sell signal. An unfinished candle cannot trigger a trade.”

“The backtest waits until the next candle opens to fill a close-time signal and charges one dollar per fill. That ordering matters because the current closing price was not known at the current opening price. The ledger shows filled and rejected orders, while the results show return, drawdown and final equity.”

**Do:** return to Yahoo view. If time permits, Load Yahoo history and show its separate results.

“Historical Yahoo data can be evaluated separately. The parameters are fixed at five and twenty bars. One instrument and a short sample do not prove future performance. The simulator also leaves out spread, slippage and market impact.”

## 4. Connect AI decisions to accountability

**Do:** in Yahoo view, click Start automatic bot, wait for Last automatic decision, expand it, then Stop automatic bot.

“The AI receives recent market observations, indicators, feed freshness and the paper account. Its response must contain a valid buy, sell or hold action and an explanation. The application independently checks the completed crossover, data freshness, completed context revisions and whether that candle has already been processed. An explanation alone cannot authorize an order.”

“Here is the decision, the action taken or skipped, and the resulting account. A hold is a valid result. The system is demonstrating a checked decision process, rather than forcing a trade for the presentation.”

## 5. Demonstrate chat, vision and speech

**Do:** ask the copilot: “Explain the current account and latest completed signal in one sentence.” Then Interpret chart image.

“The chatbot explains the workstation's actual data and simulated activity. Vision receives a PNG of the visible chart. Its interpretation can be inaccurate, so it does not control the trading account.”

**Do:** select Gemini, Connect mic, allow access, and ask: “What does my simulated account currently hold?” Pause for the spoken answer, then Disconnect.

“Gemini Live handles two-way audio and receives a context snapshot when the session connects. The backend keeps the API key and relays audio to the provider. The audio assistant cannot place trades. In the automated demo clip, microphone input is synthesized and the returned voice is actual Gemini output. The clip does not claim that synthesized input is my own voice.”

## 6. Explain one revision and one verification result

“An early OpenAI audio attempt accepted the key but rejected the actual connection because the account had no credits. That showed why credential creation alone was not proof that audio worked. Gemini Live was added as the default free-tier option, with no automatic switch to paid OpenAI.”

“One important code decision is checking the completed signal context again after the model returns. Data can change while the application waits for a provider, so a response based on an older revision must be skipped.”

“Moving averages were checked against pandas and incremental prefixes. Accounting was checked with known examples. The audio worklet and PCM format were tested separately from mocked transport checks, and real Gemini input and output were verified using synthesized speech. Those tests establish specific behaviors; they do not make the strategy profitable or make every model explanation correct.”

## Quick answers for likely questions

| Question | Answer |
| --- | --- |
| Why Bitcoin? | It can provide observations outside equity-market hours, but source freshness still has to be checked. |
| Why two timestamps? | Source time describes when the market observation occurred; receipt time describes when the application learned about it. |
| Why next-bar fills? | A completed close cannot be used to trade at that candle's earlier open. |
| What if the model says buy without a crossover? | The application skips the action. AI cannot create its own actionable crossover. |
| What if the feed is stale? | The chart retains stored data, the status identifies the problem, and AI execution is refused. |
| What if AI is wrong? | Model explanations are fallible. Deterministic schema, signal and accounting checks constrain execution. |
| Why Gemini? | The configured project has working Live API access and Google lists a free tier. Quotas and account access can change. |
| Was the demo voice yours? | No. The automated clip labels synthesized input and actual Gemini response. The student presents and explains the work personally. |
| Did the bot make a real trade? | No. Every order is simulated; there is no broker connection. |
