# Baseline Terminal

A live personal markets terminal that runs in the browser and installs like an app.

**Live:** https://baseline-terminal.vercel.app

| Screen | What it does |
| --- | --- |
| Desk | Market mood gauge, automatic brief, watchlist, signal scanner, sector heat map, headlines and economic calendar |
| Map | 100 most traded stocks, the day's risers and fallers, or the largest coins, as moving bubbles or tiles |
| Bots | Rule-based bots that trade pretend money by themselves, with a live race and a log of every move |
| Portfolio | Live value, risk by holding, stress test and 1,800 alternative mixes |
| Globe | Spinning globe with growth, inflation, jobs and trade balance for 24 economies, plus exchange hours |
| Charts | Candles, averages, Bollinger bands, RSI and volume for any ticker |
| Flow | Streaming bitcoin and ether: liquidity map in 2D or 3D, footprint, order book, cumulative delta and big sweeps |
| Lab | Four trading rules tested on about ten years of prices, tuned on the first 70% and scored on the rest |
| Quant | 3D options, yield-curve and volatility surfaces, return distribution, correlations and speculator positioning |
| Seasons | Average moves by month and weekday |
| Trades | $100,000 paper account with stops, targets, price alerts and a backup file for moving devices |
| Practice | Trade a hidden stretch of real history and see if you beat holding |

## How it works

Plain HTML, CSS and JavaScript modules with no build step. Small Vercel functions in `api/` fetch and tidy public data, and no API keys are used. Paper trades, alerts, bots, the portfolio and the watchlist stay in the visitor's own browser.

Data: Yahoo Finance (may be delayed), Coinbase, Deribit, US Treasury, CFTC, Cboe, World Bank, Google News and ForexFactory. Charts use TradingView Lightweight Charts and D3.

Backtests leave out dividends and past results do not predict future ones. For learning, not financial advice.

Built with Claude.
