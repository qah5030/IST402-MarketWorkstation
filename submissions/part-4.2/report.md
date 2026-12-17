# IST 402 — Assignment 4.2: Indicators, Simulated Trading, and Backtesting

Repository: [https://github.com/qah5030/IST402-MarketWorkstation](https://github.com/qah5030/IST402-MarketWorkstation)  
Assessed implementation commit: [`a1deac7a999e5cb01af55d5722f96de035cc7cab`](https://github.com/qah5030/IST402-MarketWorkstation/commit/a1deac7a999e5cb01af55d5722f96de035cc7cab)  
This is a cumulative application. Supporting evidence and videos are linked on the repository's current main branch. The repository is public for grader access.

Demonstration: [Part 4.2 captioned browser video, about 37 seconds](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/videos/part-4.2-demo.mp4).

## Completed work

The dashboard displays SMA 5 and SMA 20 over completed candle closes. Their crossover generates buy, sell or hold signals. The simulated account records orders and fills, cash, position quantity, average cost, realized and unrealized profit or loss, and marked equity. Backtests show account results, order history, return and maximum drawdown. Yahoo historical data and the synthetic fixture can be evaluated separately.

## Strategy and accounting

An upward crossover occurs when fast-minus-slow moves from nonpositive to positive; a downward crossover moves from nonnegative to negative. The first initialized relationship is not treated as a crossover. Unfinished candles stay visible but do not enter the strategy calculation.

The account starts with $10,000 and does not borrow or sell short. BTC buys use 0.01 units; the low-priced DEMO fixture buys one unit. A sell closes the position. Each fill charges $1. Rejected orders remain visible without charging fees. Buy fees enter the cost basis, realized P/L subtracts the sale fee and cost basis, and unrealized P/L uses the current mark. A known test starts with $1,000, buys at $100 and $120 with $1 fees, then sells both at $130. It correctly leaves $1,037 cash and $37 realized P/L.

Backtesting stores a close-time signal as pending and fills it at the next completed bar's opening price. A final signal with no following bar stays unfilled. This sequencing prevents using a candle's closing information to trade at that same candle's earlier opening price.

## Results and verification

Pandas rolling means provide an independent numerical reference for both SMAs. Crossover results are derived separately from those reference series. Every incremental prefix matches the corresponding batch result. Tests also confirm that an extreme price on an unfinished candle cannot trigger a strategy action, and that extending the historical input does not change earlier simulated orders.

The synthetic fixture produced about $10,028.79 final equity, 0.29% return and 0.05% maximum drawdown. Its six orders include one rejected sell from the initially empty account. This fixture is deliberately artificial and tests behavior rather than market profitability. The stored Yahoo historical sample used in the refreshed video produced $9,963.08 final equity from $10,000, with 32 recorded orders. Those values describe only the captured sample and assumptions.

The cumulative suite passed 33 backend tests, six browser checks and the production build. GitHub Actions runs automated verification on pushes and pull requests. The cloud result and clean-source reproduction evidence are linked separately; the existence of a workflow alone is not evidence that it passed.

## Interpretation and limitations

The backtest uses corrected vendor history and one currently available instrument. It does not establish exactly what data a trader received historically, nor does it address survivorship bias with a broader instrument universe. The short sample limits conclusions. The 5/20 parameters were fixed rather than tuned to maximize returns, but that does not establish generalization. No spread, slippage, liquidity or market-impact model is included. Historical returns do not establish future performance.

Supporting documents: [strategy/accounting design](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/DESIGN.md), [verification](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/VERIFICATION.md), [historical result JSON](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/evidence/historical-backtest.json), [tests](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/tests/test_core.py), [GitHub Actions](https://github.com/qah5030/IST402-MarketWorkstation/actions), [process log](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/EVIDENCE-LOG.md), [AI disclosure](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/AI-USE.md).

Earlier clean-source and cloud verification (historical checkpoint): [clean checkout and GitHub Actions evidence](https://github.com/qah5030/IST402-MarketWorkstation/blob/main/docs/CLEAN-CHECKOUT.md).
