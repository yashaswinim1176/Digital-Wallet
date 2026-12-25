# Hackathon Demonstration Guide — Digital Wallet Application (DWA)

**Course:** Object Oriented Programming with Java (1BCS302)  
**Format:** Live Core Java Console Demonstration + Optional Standalone Website Companion

---

## 1. Project Introduction

The **Digital Wallet Application (DWA)** is a pure Core Java console application that simulates a digital payment platform—allowing users to create wallet accounts, deposit funds, transfer money atomically between wallets, pay utility bills, inspect balances, view transaction history, and run synchronized multithreaded operations.

---

## 2. Problem Statement

Traditional financial demos often rely on heavy frameworks or databases, obscuring the underlying object-oriented principles. Students need a clean, zero-dependency Java application that demonstrates encapsulation, inheritance, interfaces, polymorphism, custom checked exceptions, collections, enums, wrapper classes, and thread safety in a realistic domain.

---

## 3. Proposed Solution

A package-structured Core Java application using only standard JDK classes (`java.math.BigDecimal`, `java.time.LocalDateTime`, `java.util.HashMap`, `java.util.ArrayList`, `java.util.Scanner`, and `java.lang.Thread` / `Runnable`). A separate standalone HTML/CSS/JS companion site (`website/`) visually illustrates the user experience without replacing the Java console deliverable.

---

## 4. System Architecture

```text
Main.java
  └── service.WalletSystem (HashMap<String, DigitalWallet>, Menu Loop, Input Safety)
        ├── model.WalletUser extends model.User (Inheritance)
        ├── model.DigitalWallet implements service.WalletOperations (Polymorphism)
        │     ├── model.Transaction (Immutable Ledger Entry)
        │     ├── model.TransactionType (Enum)
        │     ├── exception.InvalidAmountException (Checked Exception)
        │     └── exception.InsufficientBalanceException (Checked Exception)
        ├── service.TransactionProcessingThread implements Runnable
        └── service.TransactionHistoryThread implements Runnable
```

---

## 5. Module-Wise Mapping Table

| Module | Marks | Mapped Files | Key Concepts Demonstrated |
| :--- | :--- | :--- | :--- |
| **Module 1** | 15 | `Main.java`, `service/WalletSystem.java` | `while` loop, `switch-case`, `showMenu()`, `handleMenuChoice(int)`, safe `Scanner` parsing |
| **Module 2** | 20 | `model/WalletUser.java`, `model/DigitalWallet.java`, `service/WalletSystem.java` | Constructors, encapsulation, `HashMap` storage, `addMoney()`, `transferMoney()`, `displayBalance()` |
| **Module 3** | 20 | `model/User.java`, `model/WalletUser.java`, `service/WalletOperations.java`, `model/DigitalWallet.java` | `extends`, `super()`, `implements`, `@Override`, runtime polymorphism (`WalletOperations wo = wallet;`) |
| **Module 4** | 20 | `model/`, `service/`, `exception/` packages | Custom checked exceptions, `validateTransaction(double)`, `try / catch / finally`, `FAILED` logging without balance change |
| **Module 5** | 15 | `service/TransactionProcessingThread.java`, `service/TransactionHistoryThread.java`, `model/TransactionType.java`, `model/DigitalWallet.java` | `Runnable`, `Thread.start()`, `join()`, synchronization, `enum TransactionType`, `Double`/`Integer` autoboxing & unboxing |
| **Cross-Cutting** | — | All files | Naming conventions, Javadoc comments, `BigDecimal` precision, deadlock-free lock ordering |

---

## 6. Class Responsibilities

| Class / Interface / Enum | Package | Responsibility |
| :--- | :--- | :--- |
| `Main` | default | Launches `WalletSystem` and closes resources cleanly in `finally` |
| `User` | `model` | Base class holding `name` and `mobileNumber` |
| `WalletUser` | `model` | Subclass extending `User`, adding `walletId` (`int`) and formatted `walletCode` (`WALLET100X`) |
| `DigitalWallet` | `model` | Maintains balance (`BigDecimal` + `Double`), `transactionCount` (`Integer`), `ArrayList<Transaction>`, implements `WalletOperations`, synchronizes mutations |
| `Transaction` | `model` | Immutable record of each `SUCCESS` or `FAILED` transaction with timestamp and table formatting |
| `TransactionType` | `model` | Type-safe enum: `ADD_MONEY`, `TRANSFER`, `BILL_PAYMENT` |
| `WalletOperations` | `service` | Interface declaring `processTransaction()` and `showTransactionHistory()` |
| `WalletSystem` | `service` | Coordinator managing `HashMap` of wallets, menu loop, validation prompts, polymorphism & thread demo |
| `TransactionProcessingThread` | `service` | `Runnable` executing validation, balance update, and status reporting on a worker thread |
| `TransactionHistoryThread` | `service` | `Runnable` reading and printing a synchronized snapshot of transaction history |
| `InsufficientBalanceException` | `exception` | Checked exception when outgoing transaction exceeds available balance |
| `InvalidAmountException` | `exception` | Checked exception when transaction amount is `<= 0`, `NaN`, or `Infinite` |

---

## 7. Live Demo Walkthrough (Suggested 5-Minute Script)

1. Compile and start:
   ```bash
   javac -encoding UTF-8 -d out src/exception/*.java src/model/*.java src/service/*.java src/Main.java
   java -Dfile.encoding=UTF-8 -cp out Main
   ```
2. **Option 1** — Create `Aarav` (`9876543210`) → `WALLET1001`, then create `Meera` (`9845012345`) → `WALLET1002`.
3. **Option 2** — Add `₹1000` to `WALLET1001` → Balance `₹1000.00`.
4. **Option 3** — Transfer `₹300` from `WALLET1001` to `WALLET1002` → Sender `₹700.00`, Receiver `₹300.00`.
5. **Option 4** — Pay Electricity bill of `₹100` from `WALLET1001` → Balance `₹600.00`.
6. **Exception Demo** — Attempt transfer of `₹10000` from `WALLET1001` (`InsufficientBalanceException`), then add `₹0` (`InvalidAmountException`). Verify balance is still `₹600.00`.
7. **Option 6** — Show transaction history table for `WALLET1001` (shows both `SUCCESS` and `FAILED` entries).
8. **Option 7** — Run Concurrency, Polymorphism & Wrapper demo (shows `WalletOperations` polymorphic call, concurrent `transactionProcessingThread` & `transactionHistoryThread`, and `Double`/`Integer` autoboxing/unboxing).
9. **Option 8** — Exit cleanly.

---

## 8. Sample Expected Console Output

```text
Wallet created successfully!
Wallet ID: WALLET1001
User Name: Aarav
Balance: ₹0.00

Transfer successful!
Transaction ID : TXN1002
Sender Wallet  : WALLET1001
Receiver Wallet: WALLET1002
Amount         : ₹300.00
Sender Balance : ₹700.00

[InsufficientBalanceException] Insufficient balance in WALLET1001. Available: ₹600.00, Requested: ₹10000.00
Transfer transaction completed.
```

---

## 9. Possible Viva Questions & Answers

1. **Why did you use `BigDecimal` internally while keeping `Double walletBalance`?**  
   Binary floating-point (`double`) cannot represent decimals like `0.1` exactly, causing rounding drift in financial totals. `BigDecimal` with `RoundingMode.HALF_UP` guarantees exact paise-level arithmetic, while `Double walletBalance` satisfies the hackathon wrapper-class requirement and is updated after each exact calculation.

2. **How do you prevent deadlocks during simultaneous transfers between two wallets?**  
   Both wallets' private lock objects are acquired in deterministic lexicographical order based on `walletId.compareTo(...)`. Since every thread locks the smaller ID first, circular wait—and therefore deadlock—is impossible.

3. **Why are `InsufficientBalanceException` and `InvalidAmountException` checked exceptions?**  
   Extending `Exception` (rather than `RuntimeException`) forces every caller to explicitly handle or declare business-rule failures via `try/catch` or `throws`, making it impossible to silently ignore invalid financial states.

4. **Where is runtime polymorphism used in the actual application?**  
   In `WalletSystem`, Option 6 and Option 7 hold a `DigitalWallet` instance through a `WalletOperations` interface reference (`WalletOperations wo = wallet;`) and invoke `wo.showTransactionHistory()` and `wo.processTransaction()`. The JVM dispatches to `DigitalWallet`'s overridden implementations at runtime.

5. **Why does `WalletUser` extend `User`?**  
   Common user identity fields (`name`, `mobileNumber`) belong in `User`, while wallet-specific identity (`walletId`, `walletCode`, associated `DigitalWallet`) extends it in `WalletUser`, initialized via `super(name, mobileNumber)`.

6. **How do `transactionProcessingThread` and `transactionHistoryThread` avoid corrupted reads?**  
   `DigitalWallet` synchronizes all balance and `ArrayList<Transaction>` updates on a private monitor `lock`, and `getTransactionsSnapshot()` returns an unmodifiable defensive copy captured inside the lock. The history thread iterates over that snapshot safely even while the processing thread modifies the wallet.

7. **Why use `enum TransactionType` instead of strings?**  
   Strings allow typos like `"ADD_MONY"` that fail silently at runtime. An enum restricts transaction types strictly to `ADD_MONEY`, `TRANSFER`, and `BILL_PAYMENT` at compile time.

8. **Give an example of autoboxing and unboxing in your code.**  
   In `DigitalWallet`, `this.walletBalance = 0.0;` autoboxes primitive `double` into `Double`. In `displayBalance()`, `double currentBalance = walletBalance;` unboxes `Double` back to primitive `double`. Similarly, `transactionCount = transactionCount + 1;` unboxes `Integer` to `int`, increments it, and autoboxes the result back to `Integer`.

9. **What happens if a user enters `"abc"` at the menu prompt?**  
   `readInt()` reads the full line using `scanner.nextLine()` and parses it with `Integer.parseInt()`. A `NumberFormatException` is caught cleanly, an error message is printed, and the `while` loop re-displays the menu without crashing or skipping inputs.

10. **Does the website connect to the Java console app?**  
    No. The website under `website/` is a standalone HTML/CSS/JS companion storing demo data in browser `localStorage`, keeping the Core Java console application completely self-contained and dependency-free.
