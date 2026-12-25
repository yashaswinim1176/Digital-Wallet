# Testing Report — Digital Wallet Application (DWA)

## Environment Notice (Important)

| Check | Status | Details |
| :--- | :--- | :--- |
| Java JDK (`javac` / `java`) in sandbox | **Not Available** | `java` and `javac` are not installed in this container (`/usr/lib/jvm` absent). Java source files could **not** be compiled or executed inside this environment. |
| Static Java Source Audit | **Completed** | All 12 `.java` files reviewed line by line for package declarations, imports, Java 8 API compatibility, checked exceptions, synchronization, and required method signatures. |
| Live Web App Build (Vite + React + TS) | **Executed** | Verified via `compile_applet` and `lint_applet`. |
| Standalone `website/` Syntax Check | **Manual Review** | Pure HTML5 / CSS3 / Vanilla JS audited; browser automation is not available in this turn. |

> **Honesty policy:** No Java runtime test below is falsely marked as executed. Run the verification checklist locally with JDK 8+ before your live hackathon demo.

---

## 1. Java Compilation Command (Run Locally)

```bash
cd DigitalWalletApplication
mkdir -p out
javac -encoding UTF-8 -d out src/exception/*.java src/model/*.java src/service/*.java src/Main.java
java -Dfile.encoding=UTF-8 -cp out Main
```

---

## 2. Static Audit of Mandatory Java Requirements

| Module | Requirement | File(s) Verified | Static Audit Result |
| :--- | :--- | :--- | :--- |
| Module 1 | `showMenu()` and `handleMenuChoice(int choice)` | `src/service/WalletSystem.java` | Present, continuous `while (running)` loop, `switch` routing options 1–8 |
| Module 1 | Safe non-numeric input handling | `src/service/WalletSystem.java` | `readInt()` and `readDouble()` use `scanner.nextLine()` + `try/catch (NumberFormatException)` |
| Module 2 | `WalletUser`, `DigitalWallet`, `WalletSystem` | `src/model/WalletUser.java`, `src/model/DigitalWallet.java`, `src/service/WalletSystem.java` | Present with constructors, getters/setters, `HashMap` storage |
| Module 2 | Mandatory fields `walletId`, `Double walletBalance`, `Integer transactionCount` | `src/model/DigitalWallet.java` | Present with exact wrapper types |
| Module 2 | Mandatory methods `addMoney()`, `transferMoney()`, `displayBalance()` | `src/model/DigitalWallet.java` | Present (no-arg and overloaded parameter variants) |
| Module 3 | Inheritance `WalletUser extends User` using `super()` | `src/model/User.java`, `src/model/WalletUser.java` | Present (`name`, `mobileNumber`, `int walletId`, plus `getWalletCode()`) |
| Module 3 | Interface `WalletOperations` with `processTransaction()` and `showTransactionHistory()` | `src/service/WalletOperations.java`, `src/model/DigitalWallet.java` | Present and implemented with `@Override` |
| Module 3 | Runtime polymorphism `WalletOperations wo = wallet; wo.processTransaction();` | `src/service/WalletSystem.java` | Used actively in Option 6 and Option 7 |
| Module 4 | Packages `model`, `service`, `exception` | `src/model`, `src/service`, `src/exception` | All files declare exact matching packages |
| Module 4 | Checked exceptions `InsufficientBalanceException`, `InvalidAmountException` | `src/exception/*.java` | Both extend `Exception` |
| Module 4 | `validateTransaction(double amount) throws InsufficientBalanceException, InvalidAmountException` | `src/model/DigitalWallet.java` | Exact signature present; rejects `NaN`, `Infinity`, `<= 0`, and insufficient balance |
| Module 4 | Failed transactions do not modify balance & log `FAILED` | `src/model/DigitalWallet.java` | Confirmed in `addMoney`, `transferMoney`, and `payBill` |
| Module 5 | `TransactionProcessingThread` & `TransactionHistoryThread` implementing `Runnable` | `src/service/TransactionProcessingThread.java`, `src/service/TransactionHistoryThread.java` | Exact class and thread names used with `.start()` and `.join()` |
| Module 5 | `enum TransactionType { ADD_MONEY, TRANSFER, BILL_PAYMENT }` | `src/model/TransactionType.java` | Used throughout `Transaction`, `DigitalWallet`, `WalletSystem`, and thread tasks |
| Module 5 | `Double` and `Integer` wrapper autoboxing/unboxing | `src/model/DigitalWallet.java` | Demonstrated explicitly in `demonstrateWrapperClasses()` and every balance update |
| Concurrency | Deadlock-free atomic transfer | `src/model/DigitalWallet.java` | Dual-monitor lock ordered by `walletId.compareTo(...)` |

---

## 3. Functional Test Cases (12 Required Scenarios)

All 12 scenarios below are **ready for execution** once compiled locally with JDK 8+:

| Test ID | Scenario | Expected Result | Status (Sandbox) |
| :--- | :--- | :--- | :--- |
| TEST 1 | Create two wallet accounts | Unique IDs `WALLET1001` and `WALLET1002`, balance ₹0.00 each | Code Ready (JDK Not Installed) |
| TEST 2 | Add ₹1,000 to `WALLET1001` | Balance = ₹1,000.00, `ADD_MONEY`, `SUCCESS` | Code Ready (JDK Not Installed) |
| TEST 3 | Transfer ₹300 from `WALLET1001` to `WALLET1002` | Sender = ₹700.00, Receiver = ₹300.00, single shared Txn ID | Code Ready (JDK Not Installed) |
| TEST 4 | Pay Electricity bill of ₹100 from `WALLET1001` | Balance = ₹600.00, `BILL_PAYMENT`, `SUCCESS` | Code Ready (JDK Not Installed) |
| TEST 5 | Transfer ₹10,000 from `WALLET1001` | Throws `InsufficientBalanceException`; balance stays ₹600.00; logs `FAILED` | Code Ready (JDK Not Installed) |
| TEST 6 | Add ₹0 to `WALLET1001` | Throws `InvalidAmountException`; balance unchanged; logs `FAILED` | Code Ready (JDK Not Installed) |
| TEST 7 | Transfer to invalid wallet ID (e.g., `WALLET9999`) | Clean error message listing available wallets; no crash | Code Ready (JDK Not Installed) |
| TEST 8 | View transaction history | Tabular output showing Txn ID, Date, Type, Amount, Status, Description | Code Ready (JDK Not Installed) |
| TEST 9 | Run Option 7 (Concurrency Demonstration) | `transactionProcessingThread` and `transactionHistoryThread` start concurrently and join | Code Ready (JDK Not Installed) |
| TEST 10 | Check balance & count after multiple ops | Exact `BigDecimal`-derived balance & incremented `transactionCount` | Code Ready (JDK Not Installed) |
| TEST 11 | Enter non-numeric or out-of-range menu input | Friendly error printed; menu loop continues | Code Ready (JDK Not Installed) |
| TEST 12 | Choose Option 8 (Exit) | Exits loop gracefully and closes `Scanner` | Code Ready (JDK Not Installed) |

---

## 4. Website Companion Verification Checklist

When testing `DigitalWalletApplication/website/index.html` locally in a browser:

- [ ] Navigation tabs (Overview, Wallets, Pay Bills, Transactions) switch views smoothly
- [ ] Mobile drawer opens/closes cleanly below `768px` width
- [ ] Create Wallet validates empty name and non-10-digit mobile numbers
- [ ] Add Money updates balance, KPI cards, and transaction history; rejects `0` or negative amounts and records `FAILED`
- [ ] Transfer Money blocks same-wallet transfer, blocks insufficient balance (records `FAILED`), and opens confirmation dialog before valid atomic transfer
- [ ] Pay Bills switches categories (Electricity, Water, Mobile, Internet), supports quick presets, confirms before payment, and logs `BILL_PAYMENT`
- [ ] Transaction History filters (`All`, `Money Added`, `Transfers`, `Bill Payments`, `Successful`, `Failed`) and search input narrow rows accurately
- [ ] CSV Export downloads `<WALLET_ID>_transactions.csv`
- [ ] Zero browser console errors and no horizontal page overflow on mobile
