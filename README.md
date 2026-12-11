# ELITE AVIATOR AI

A dark neon-green, browser-based dashboard for manually recording Aviator multipliers and reviewing historical statistics. The analysis is descriptive; it does not predict the next round, exploit the game, or guarantee a betting edge.

## Features
- Manual multiplier entry with validation
- Local browser storage (no account or database required)
- Historical mean, median, minimum, maximum and band distribution
- Recent 30-round timeline
- Experimental descriptive analysis comparing recent and full-history samples
- Delete individual records or clear the dataset
- CSV import and export
- Responsive desktop and mobile layout
- Zero npm dependencies

## Run locally
Requires Node.js 18 or newer.

```bash
npm start
```

Open `http://localhost:3000`.

## Deploy to Render
1. Push this folder to a GitHub repository.
2. In Render, choose **New + → Web Service** and connect the repository.
3. Set **Root Directory** to the project folder if it is inside a larger repository.
4. Set **Build Command** to `npm install` (there are no dependencies) or leave the build step empty if Render permits it.
5. Set **Start Command** to `npm start`.
6. Deploy. The server listens on Render's `PORT` environment variable.

## Data and privacy
Round history is stored in the browser's `localStorage` on the device and browser where it was entered. It is not uploaded to the Node server and will not automatically sync between devices. Export CSV backups if you want to preserve or move your history. Clearing browser site data can remove saved entries.

## Important limitation
Aviator outcomes are designed to be random. Past multipliers and streaks do not disclose the next result. The dashboard reports only what is present in the entered dataset; it does not claim 90% accuracy or recommend stakes.
