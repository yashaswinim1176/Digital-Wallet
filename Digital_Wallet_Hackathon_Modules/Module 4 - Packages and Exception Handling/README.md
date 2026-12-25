# Module 4 — Packages & Exception Handling (20 Marks)

Mandatory packages:
- `model` — user and wallet model classes.
- `service` — wallet validation/business logic.
- `exception` — custom exceptions.

Mandatory checked exceptions:
- `InsufficientBalanceException extends Exception`
- `InvalidAmountException extends Exception`

Mandatory method:
`validateTransaction(double amount) throws InsufficientBalanceException, InvalidAmountException`

Compile from this module folder:
```bash
javac -d out src/model/*.java src/exception/*.java src/service/*.java src/Main.java
```
Run:
```bash
java -cp out Main
```
