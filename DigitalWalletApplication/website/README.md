# Digital Wallet Application — Website Companion

This is a **standalone visual companion** built with pure **HTML5, CSS3, and Vanilla JavaScript** (no React, Angular, Vue, backend, or database required).

It visually demonstrates the Digital Wallet Application features with browser-local demo state (`localStorage`). It does **not** connect to or replace the mandatory Core Java console application in `../src/`.

## Run Locally

### Option 1: Open directly
Double-click `index.html` in any modern browser.

### Option 2: Serve with Python (recommended)
```bash
cd DigitalWalletApplication/website
python3 -m http.server 8080
```
Then open `http://localhost:8080`.

### Option 3: Serve with Node
```bash
npx serve DigitalWalletApplication/website
```

## Features Included
- Wallet overview dashboard with real-time KPI totals (balance, transaction count, money added, money transferred)
- Create wallet accounts with unique `WALLET100X` IDs and mobile number validation
- Add money with validation and failed attempt logging
- Atomic transfer between wallets with confirmation modal
- Simulated bill payments (Electricity, Water, Mobile, Internet) with quick presets
- Filterable and searchable transaction history table with CSV export
- Responsive mobile drawer navigation and accessible focus states
