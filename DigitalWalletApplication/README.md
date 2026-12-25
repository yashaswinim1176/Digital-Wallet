# Digital Wallet Application (DWA)

**Course:** Object Oriented Programming with Java (1BCS302)  
**Primary Deliverable:** Core Java Console Application (`src/`)  
**Optional Companion:** Standalone HTML5 / CSS3 / Vanilla JS Website (`website/`)

---

## Project Overview

The Digital Wallet Application simulates a digital payment platform using pure Core Java (Java 8 or newer) with zero external libraries, zero databases, and zero GUI frameworks. All wallet accounts and transactions are maintained safely in memory using Java Collections (`HashMap`, `ArrayList`) with synchronized concurrency protection and `BigDecimal` arithmetic.

### Supported Features
1. Create Wallet Account (unique `WALLET1001`, `WALLET1002`, ... IDs, ₹0.00 initial balance)
2. Add Money (positive finite validation, `ADD_MONEY` record)
3. Transfer Money (atomic, deadlock-free dual-wallet locking, `TRANSFER` record)
4. Pay Bills (Electricity, Water, Mobile Recharge, Internet, `BILL_PAYMENT` record)
5. Check Wallet Balance (ID, name, mobile, balance, transaction count)
6. View Transaction History (formatted table with `SUCCESS` and `FAILED` records)
7. Concurrency, Polymorphism & Wrapper Demonstration (runs `transactionProcessingThread` and `transactionHistoryThread` concurrently)
8. Exit gracefully

---

## Folder Structure

```text
DigitalWalletApplication/
├── src/
│   ├── model/
│   │   ├── User.java
│   │   ├── WalletUser.java
│   │   ├── DigitalWallet.java
│   │   ├── Transaction.java
│   │   └── TransactionType.java
│   ├── service/
│   │   ├── WalletOperations.java
│   │   ├── WalletSystem.java
│   │   ├── TransactionProcessingThread.java
│   │   └── TransactionHistoryThread.java
│   ├── exception/
│   │   ├── InsufficientBalanceException.java
│   │   └── InvalidAmountException.java
│   └── Main.java
├── website/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── README.md
├── README.md
├── TESTING_REPORT.md
└── HACKATHON_DEMO_GUIDE.md
```

---

## Compile & Run the Java Console Application

Requires **JDK 8 or newer** (`javac` and `java`).

From inside the `DigitalWalletApplication/` directory:

```bash
mkdir -p out
javac -encoding UTF-8 -d out src/exception/*.java src/model/*.java src/service/*.java src/Main.java
java -Dfile.encoding=UTF-8 -cp out Main
```

On Windows PowerShell (if `₹` does not render):
```powershell
chcp 65001
javac -encoding UTF-8 -d out src/exception/*.java src/model/*.java src/service/*.java src/Main.java
java -Dfile.encoding=UTF-8 -cp out Main
```

---

## Run the Standalone Website Companion

The website under `website/` is purely static HTML5, CSS3, and Vanilla JavaScript. It keeps its own demo data in `localStorage` and is completely independent of the Java console application.

```bash
cd DigitalWalletApplication/website
python3 -m http.server 8080
```
Open `http://localhost:8080` in your browser, or simply open `website/index.html` directly.

### Hosting Options
You can deploy the `DigitalWalletApplication/website/` directory to any static host:
- **GitHub Pages:** Push `website/` contents to a repository branch and enable Pages.
- **Netlify:** Drag and drop the `website/` folder into Netlify Drop or connect the repository with publish directory `DigitalWalletApplication/website`.
- **Cloudflare Pages / Vercel:** Set the root/output directory to `DigitalWalletApplication/website` with no build step required.

---

## Design Decisions & Rounding Safety

- **Mandatory Wrapper Classes:** `DigitalWallet` declares `private Double walletBalance;` and `private Integer transactionCount;` to satisfy Modules 2 and 5, demonstrating autoboxing and unboxing.
- **Financial Precision:** Internally, all balance additions and subtractions use `BigDecimal` scaled to 2 decimal places (`RoundingMode.HALF_UP`). The updated result is synchronized back into `Double walletBalance` after each calculation so IEEE-754 floating-point drift (such as `0.1 + 0.2 = 0.30000000000000004`) cannot corrupt balances.
- **Atomic & Deadlock-Free Transfers:** `transferMoney(DigitalWallet receiver, double amount)` locks both wallet monitors in canonical lexicographical order of `walletId`. Concurrent opposite-direction transfers (`WALLET1001 → WALLET1002` and `WALLET1002 → WALLET1001`) cannot deadlock or drop/duplicate funds.
- **Simulated Payments:** No real banking gateway or external API is connected. All bill payments and wallet balances are simulations.

---

## Known Limitations

- **In-memory Java storage:** Because databases and external libraries are prohibited, Java console wallets reset when the process exits.
- **Java compiler unavailable in this cloud sandbox:** The environment where this repository was generated does not have a JDK (`javac`/`java`) installed. See `TESTING_REPORT.md` for full status and exact local test instructions.
- **Currency glyph rendering on legacy Windows consoles:** Older non-UTF-8 terminals may require `chcp 65001` and `-Dfile.encoding=UTF-8` to display `₹` properly.
