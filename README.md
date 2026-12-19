# TradeTrace

An independent, fully local Obsidian plugin for manual trade and backtesting notes, screenshots, a calendar, and RR performance metrics. It has no online account system, cloud sync, broker imports, AI integration, analytics, update checks, or other network features.

## Features

### Trade defaults

Set the default account, symbol, strategy, and risk amount in dollars under **Settings → TradeTrace**. New trades use these values automatically, but every value can be changed in the individual trade form. Existing trades always keep their saved values.

Account, symbol, and strategy fields offer autocomplete suggestions based on your existing trades. Clicking the arrow on the right of the field lists every suggestion, and typing narrows the list down to the matching ones. You can enter new values without configuring them first. The same suggestion dropdown is available on the default account, symbol, and strategy fields in the settings, so you no longer have to type them by hand.

The timeframe dropdown supports 1 m, 5 m, and 15 m. A new trade inherits the entry date, entry time, and timeframe from the most recent trade. With no previous trades, it uses the current date and time and 5 m.

### Trade form

- Editable account, symbol, optional strategy, and dollar risk amount.
- Entry date and time in **DD/MM/YY HH:mm** format with 24-hour time, plus **Now** and calendar buttons. The calendar button opens a **DD/MM/YYYY** date field with calendar selection and 00–23 hour and 00–59 minute selectors, then synchronizes the formatted entry-time field. Markdown storage retains the existing internal date format for compatibility.
- Optional duration and timeframe.
- Long/short direction dropdown, defaulting to Long.
- Optional entry price, exit price, RR, and maximum RR. RR can be entered by itself while both prices remain blank.
- Entry and exit prices are hidden by default. Turn on the **Show entry and exit prices** switch to reveal them; their values are kept either way.
- Read-only Profit / Loss, calculated as **RR × risk amount**. If RR is blank and both prices are present, it uses **exit − entry** for Long or **entry − exit** for Short. The price-based fallback represents one unit of the symbol because there is no position-size field. The field updates live and is saved in the note.
- Checkbox for whether the trading plan was followed.
- Rating from 1 to 5 stars.
- A **What did I learn?** field for the lessons taken from the trade, followed by the notes of what happened.
- Pasted screenshots.
- Previous/next image carousel with image removal.

While the trade modal is open, paste screenshots with Ctrl+V (Cmd+V on macOS); the images field does not need to be focused. Clipboard images exposed as either browser clipboard items or files are supported. Pasted images are stored in `Trading Journal/attachments/` and embedded in the trade note. Removing an image from a trade removes its reference from that note but does not delete the image file from the vault.

### Filters

Select **+ Add filter** above the trades to add any number of filter rows. Every active row is combined with **AND**. Incomplete rows have no effect until a value is selected.

Available categorical filters:

- Account
- Symbol
- Strategy, including **Unassigned**
- Side
- Timeframe
- Followed plan
- Rating

Risk, RR, and PnL support `is`, `is at least (≥)`, and `is at most (≤)` comparisons.

Value suggestions respond to the other active filters. For example, selecting **Account is FXReplay** limits Strategy suggestions to strategies used by FXReplay. Use the remove button on a row or **Clear all** to reset the journal.

Filters affect the trade log, gallery, calendar, and yearly/monthly/weekly metrics. The filter header shows how many trades match.

### Calendar and metrics

The main journal view contains a monthly calendar with one entry per matching trade. Select a calendar entry to edit it. Click a day to start a new trade on that date, which opens the same form as the **New trade** button with the entry date already set. Use the arrow buttons to change months, **Today** to return to the current month, or **Last Trade** to jump to the month of your most recent trade. The month and year dropdowns jump straight to any month; the year list covers every year that holds trades, together with the current year and its neighbours.

Yearly, monthly, and ISO-week tables each show:

- Total trades
- Win rate
- Trades won
- Total RR
- Maximum consecutive winning trades (`Const. trades +`)
- Maximum consecutive losing trades (`Const. trades -`)

A positive RR is a win and a negative RR is a loss. Win rate uses trades with an RR value as its denominator. Blank RR and 0R trades count toward total trades but reset both streaks.

### Trade log, gallery, and learnings

Use the **Trade log / Gallery / Learnings** buttons at the top of the main page to switch displays. Trade log mode shows matching trades as rows, including strategy and direction. Gallery mode shows one card per matching trade with symbol, strategy, direction, entry time, and RR. Trades with multiple images have previous/next controls and an image counter in their own card. Click an image to edit its trade. Trades without images remain available in trade log mode.

Learnings mode collects the **What did I learn?** notes of every matching trade, newest first. Each entry shows the note under a line with the symbol, side, entry time, strategy, and RR, plus a button that opens the trade. The header counts how many of the matching trades have notes, so trades without one are easy to spot.

### Strategies

The settings panel lists every strategy used by your trades with the number of trades that use it. The rename button next to a strategy changes its name on every trade that uses it, so a renamed strategy never leaves old trades behind. The default strategy follows the rename when it was the renamed one.

### Trading plan

The settings panel contains a trading-plan editor. **Save trading plan** writes `Trading Journal/Trading Plan.md`, which can also be edited directly in Obsidian.

### Open the journal

Click the TradeTrace icon in Obsidian’s left ribbon. The command palette also provides **Open trading journal** and **New trade** commands.

## Install manually

1. Run `npm install` and `npm run build` in this directory.
2. Create `.obsidian/plugins/local-trading-journal/` inside your vault.
3. Copy `main.js`, `manifest.json`, and `styles.css` into that folder.
4. Restart Obsidian or reload plugins, then enable **TradeTrace** under **Settings → Community plugins**.
5. Open the plugin settings and configure your defaults and trading plan.

You can also copy this whole directory into `.obsidian/plugins/local-trading-journal/` after building.

## Storage

Trades are ordinary Markdown notes stored in `Trading Journal/` by default:

```markdown
---
type: local-trading-journal-trade
schemaVersion: 2
accountName: "FXReplay"
symbol: "EURUSD"
strategy: "London Breakout"
riskAmount: 100
entryTime: "2026-11-28T09:30"
duration: "45m"
direction: long
timeframe: 5m
entry: 100
exit: null
rr: 2
profitLoss: 200
maxRR: 3.5
followedPlan: true
rating: 4
images: ["Trading Journal/attachments/example.png"]
---
# EURUSD Long

## Notes

Waited for confirmation and followed the plan.

## What did I learn?

Chasing the first candle made me enter late.

## Images

![[Trading Journal/attachments/example.png]]
```

Entry and exit prices are not used to calculate RR; enter the RR you want to record. Existing notes from earlier versions can still be read. Notes without a direction default to Long, and notes without a strategy default to Unassigned. They are upgraded to the current fields when edited. Notes without a **What did I learn?** section are read with an empty one.

## Privacy

The plugin only reads and writes files in your Obsidian vault and its own local settings. It contains no remote requests, external accounts, tracking, or sync code. Your vault backup or Obsidian Sync settings remain separate and under your control.

## Development

```sh
npm install
npm run typecheck
npm run build
```

`npm run dev` rebuilds `main.js` when source files change. The plugin has no runtime package dependencies; `obsidian` is supplied by Obsidian.

This is an original implementation and is not affiliated with Journalit.
