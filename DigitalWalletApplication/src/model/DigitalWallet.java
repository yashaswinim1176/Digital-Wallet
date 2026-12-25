package model;

import exception.InsufficientBalanceException;
import exception.InvalidAmountException;
import service.WalletOperations;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Represents a user's digital wallet and implements WalletOperations.
 * Uses BigDecimal internally for exact financial arithmetic while maintaining
 * mandatory Double and Integer wrapper fields for hackathon compliance.
 * All balance updates and transaction list mutations are synchronized.
 */
public class DigitalWallet implements WalletOperations {

    private static final AtomicInteger TXN_SEQUENCE = new AtomicInteger(1000);

    // Mandatory fields using Java wrapper classes (Module 2 & Module 5)
    private String walletId;
    private Double walletBalance;
    private Integer transactionCount;

    // Exact decimal balance to prevent floating-point rounding drift
    private BigDecimal exactBalance;
    private WalletUser owner;
    private final List<Transaction> transactions;
    private final Object lock = new Object();

    // Pending operation context for no-arg interface/polymorphism invocations
    private TransactionType pendingType;
    private double pendingAmount;
    private String pendingDescription;
    private DigitalWallet pendingReceiver;

    public DigitalWallet() {
        this("WALLET0000", new WalletUser("Guest User", "0000000000", 0));
    }

    public DigitalWallet(String walletId, WalletUser owner) {
        this.walletId = walletId;
        this.owner = owner;
        // Autoboxing: primitive double and int boxed into Double and Integer wrappers
        this.walletBalance = 0.0;
        this.transactionCount = 0;
        this.exactBalance = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        this.transactions = new ArrayList<>();
        if (this.owner != null) {
            this.owner.setWallet(this);
        }
    }

    private static String generateTransactionId() {
        return "TXN" + TXN_SEQUENCE.incrementAndGet();
    }

    private static double sanitizeAmountForLog(double amount) {
        return Double.isFinite(amount) ? amount : 0.0;
    }

    /**
     * Mandatory validation method enforcing positive finite amounts and
     * sufficient balance for outgoing transactions.
     */
    public void validateTransaction(double amount)
            throws InsufficientBalanceException, InvalidAmountException {
        validateAmount(amount);
        BigDecimal requested = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
        synchronized (lock) {
            if (exactBalance.compareTo(requested) < 0) {
                throw new InsufficientBalanceException(
                        String.format(
                                "Insufficient balance in %s. Available: ₹%.2f, Requested: ₹%.2f",
                                walletId,
                                exactBalance.doubleValue(),
                                requested.doubleValue()
                        )
                );
            }
        }
    }

    /**
     * Validates that a financial amount is a finite number strictly greater than zero.
     */
    public void validateAmount(double amount) throws InvalidAmountException {
        if (Double.isNaN(amount) || Double.isInfinite(amount)) {
            throw new InvalidAmountException("Amount must be a valid finite number.");
        }
        BigDecimal requested = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
        if (requested.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidAmountException(
                    String.format("Invalid amount: ₹%.2f. Amount must be greater than ₹0.00.", requested.doubleValue())
            );
        }
    }

    /**
     * Mandatory no-arg method from Module 2.
     * Executes a pending add-money amount if configured, otherwise prints usage info.
     */
    public void addMoney() {
        if (pendingAmount > 0.0) {
            try {
                Transaction tx = addMoney(
                        pendingAmount,
                        pendingDescription != null ? pendingDescription : "Wallet top-up"
                );
                System.out.println("Money added successfully! Transaction ID: " + tx.getTransactionId());
                displayBalance();
            } catch (InvalidAmountException e) {
                System.out.println("Add money failed: " + e.getMessage());
            } finally {
                clearPendingOperation();
            }
        } else {
            System.out.println("Use addMoney(amount, description) to deposit a positive amount into " + walletId + ".");
        }
    }

    /**
     * Deposits a validated positive amount into this wallet safely.
     */
    public Transaction addMoney(double amount, String description) throws InvalidAmountException {
        synchronized (lock) {
            try {
                validateAmount(amount);
                BigDecimal credit = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
                exactBalance = exactBalance.add(credit).setScale(2, RoundingMode.HALF_UP);
                // Autoboxing updated BigDecimal result into Double wrapper
                walletBalance = exactBalance.doubleValue();

                // Unboxing Integer -> int, incrementing, autoboxing int -> Integer
                int updatedCount = transactionCount + 1;
                transactionCount = updatedCount;

                Transaction record = new Transaction(
                        generateTransactionId(),
                        TransactionType.ADD_MONEY,
                        credit.doubleValue(),
                        "SUCCESS",
                        description != null && !description.trim().isEmpty() ? description.trim() : "Added money to wallet",
                        "EXTERNAL",
                        walletId,
                        exactBalance
                );
                transactions.add(record);
                return record;
            } catch (InvalidAmountException e) {
                recordFailedTransactionLocked(
                        TransactionType.ADD_MONEY,
                        amount,
                        "Add money failed: " + e.getMessage(),
                        "EXTERNAL",
                        walletId
                );
                throw e;
            }
        }
    }

    /**
     * Mandatory no-arg method from Module 2.
     * Executes a pending transfer if configured, otherwise prints usage info.
     */
    public void transferMoney() {
        if (pendingReceiver != null && pendingAmount > 0.0) {
            try {
                Transaction tx = transferMoney(pendingReceiver, pendingAmount);
                System.out.println("Transfer successful! Transaction ID: " + tx.getTransactionId());
                displayBalance();
            } catch (InsufficientBalanceException | InvalidAmountException e) {
                System.out.println("Transfer failed: " + e.getMessage());
            } finally {
                clearPendingOperation();
            }
        } else {
            System.out.println("Use transferMoney(receiver, amount) to transfer funds from " + walletId + ".");
        }
    }

    /**
     * Atomically transfers money from this wallet to receiver.
     * Uses deterministic lock ordering on walletId to prevent deadlocks
     * during concurrent bidirectional transfers.
     */
    public Transaction transferMoney(DigitalWallet receiver, double amount)
            throws InsufficientBalanceException, InvalidAmountException {
        if (receiver == null) {
            throw new InvalidAmountException("Receiver wallet does not exist.");
        }
        if (this.walletId.equalsIgnoreCase(receiver.getWalletId())) {
            synchronized (lock) {
                recordFailedTransactionLocked(
                        TransactionType.TRANSFER,
                        amount,
                        "Transfer failed: Sender and receiver wallets cannot be the same",
                        this.walletId,
                        receiver.getWalletId()
                );
            }
            throw new InvalidAmountException("Sender and receiver wallets must be different.");
        }

        DigitalWallet firstLock = this.walletId.compareTo(receiver.walletId) <= 0 ? this : receiver;
        DigitalWallet secondLock = (firstLock == this) ? receiver : this;

        synchronized (firstLock.lock) {
            synchronized (secondLock.lock) {
                try {
                    this.validateTransaction(amount);

                    BigDecimal transferAmount = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
                    String txnId = generateTransactionId();

                    // Debit sender
                    this.exactBalance = this.exactBalance.subtract(transferAmount).setScale(2, RoundingMode.HALF_UP);
                    this.walletBalance = this.exactBalance.doubleValue();
                    this.transactionCount = this.transactionCount + 1;

                    Transaction senderRecord = new Transaction(
                            txnId,
                            TransactionType.TRANSFER,
                            transferAmount.doubleValue(),
                            "SUCCESS",
                            "Transferred to " + receiver.getWalletId(),
                            this.walletId,
                            receiver.getWalletId(),
                            this.exactBalance
                    );
                    this.transactions.add(senderRecord);

                    // Credit receiver atomically inside the same dual lock
                    receiver.exactBalance = receiver.exactBalance.add(transferAmount).setScale(2, RoundingMode.HALF_UP);
                    receiver.walletBalance = receiver.exactBalance.doubleValue();
                    receiver.transactionCount = receiver.transactionCount + 1;

                    Transaction receiverRecord = new Transaction(
                            txnId,
                            TransactionType.TRANSFER,
                            transferAmount.doubleValue(),
                            "SUCCESS",
                            "Received from " + this.walletId,
                            this.walletId,
                            receiver.getWalletId(),
                            receiver.exactBalance
                    );
                    receiver.transactions.add(receiverRecord);

                    return senderRecord;
                } catch (InsufficientBalanceException | InvalidAmountException e) {
                    this.recordFailedTransactionLocked(
                            TransactionType.TRANSFER,
                            amount,
                            "Transfer to " + receiver.getWalletId() + " failed: " + e.getMessage(),
                            this.walletId,
                            receiver.getWalletId()
                    );
                    throw e;
                }
            }
        }
    }

    /**
     * Pays a utility/service bill from this wallet after validation.
     */
    public Transaction payBill(String category, double amount)
            throws InsufficientBalanceException, InvalidAmountException {
        String billCategory = (category != null && !category.trim().isEmpty())
                ? category.trim()
                : "General Bill";
        synchronized (lock) {
            try {
                validateTransaction(amount);

                BigDecimal billAmount = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
                exactBalance = exactBalance.subtract(billAmount).setScale(2, RoundingMode.HALF_UP);
                walletBalance = exactBalance.doubleValue();
                transactionCount = transactionCount + 1;

                Transaction record = new Transaction(
                        generateTransactionId(),
                        TransactionType.BILL_PAYMENT,
                        billAmount.doubleValue(),
                        "SUCCESS",
                        billCategory + " bill payment",
                        walletId,
                        billCategory.toUpperCase().replace(" ", "_"),
                        exactBalance
                );
                transactions.add(record);
                return record;
            } catch (InsufficientBalanceException | InvalidAmountException e) {
                recordFailedTransactionLocked(
                        TransactionType.BILL_PAYMENT,
                        amount,
                        billCategory + " bill failed: " + e.getMessage(),
                        walletId,
                        billCategory.toUpperCase().replace(" ", "_")
                );
                throw e;
            }
        }
    }

    /**
     * Records a failed transaction attempt WITHOUT modifying walletBalance.
     * Caller must hold this.lock.
     */
    private void recordFailedTransactionLocked(
            TransactionType type,
            double attemptedAmount,
            String reason,
            String sourceId,
            String targetId) {
        double safeAmount = sanitizeAmountForLog(attemptedAmount);
        transactionCount = transactionCount + 1;
        Transaction failed = new Transaction(
                generateTransactionId(),
                type,
                safeAmount,
                "FAILED",
                reason,
                sourceId,
                targetId,
                exactBalance
        );
        transactions.add(failed);
    }

    public void recordFailedTransaction(
            TransactionType type,
            double attemptedAmount,
            String reason,
            String sourceId,
            String targetId) {
        synchronized (lock) {
            recordFailedTransactionLocked(type, attemptedAmount, reason, sourceId, targetId);
        }
    }

    /**
     * Mandatory display method from Module 2.
     */
    public void displayBalance() {
        synchronized (lock) {
            // Unboxing Double wrapper to primitive double for formatting
            double currentBalance = walletBalance;
            int totalTxns = transactionCount;
            System.out.println("-------------------------------------");
            System.out.println("Wallet ID        : " + walletId);
            System.out.println("User Name        : " + (owner != null ? owner.getName() : "N/A"));
            System.out.println("Mobile Number    : " + (owner != null ? owner.getMobileNumber() : "N/A"));
            System.out.printf("Current Balance  : ₹%.2f%n", currentBalance);
            System.out.println("Transaction Count: " + totalTxns);
            System.out.println("-------------------------------------");
        }
    }

    /**
     * Configures a pending operation for runtime polymorphism demonstration
     * via WalletOperations.processTransaction().
     */
    public synchronized void configurePendingOperation(
            TransactionType type,
            double amount,
            String description,
            DigitalWallet receiver) {
        this.pendingType = type;
        this.pendingAmount = amount;
        this.pendingDescription = description;
        this.pendingReceiver = receiver;
    }

    private void clearPendingOperation() {
        this.pendingType = null;
        this.pendingAmount = 0.0;
        this.pendingDescription = null;
        this.pendingReceiver = null;
    }

    @Override
    public void processTransaction() {
        if (pendingType == null) {
            System.out.println("[WalletOperations.processTransaction] Active wallet "
                    + walletId + " ready. Current balance: ₹" + String.format("%.2f", getWalletBalance()));
            return;
        }
        TransactionType typeToRun = pendingType;
        double amountToRun = pendingAmount;
        String descToRun = pendingDescription;
        DigitalWallet receiverToRun = pendingReceiver;
        clearPendingOperation();

        try {
            switch (typeToRun) {
                case ADD_MONEY:
                    Transaction addTx = addMoney(amountToRun, descToRun);
                    System.out.printf("[Polymorphic %s] Added ₹%.2f to %s (%s).%n",
                            typeToRun.name(), addTx.getAmount(), walletId, addTx.getTransactionId());
                    break;
                case TRANSFER:
                    Transaction trTx = transferMoney(receiverToRun, amountToRun);
                    System.out.printf("[Polymorphic %s] Transferred ₹%.2f from %s to %s (%s).%n",
                            typeToRun.name(), trTx.getAmount(), walletId,
                            receiverToRun != null ? receiverToRun.getWalletId() : "N/A",
                            trTx.getTransactionId());
                    break;
                case BILL_PAYMENT:
                    Transaction billTx = payBill(descToRun, amountToRun);
                    System.out.printf("[Polymorphic %s] Paid ₹%.2f for %s (%s).%n",
                            typeToRun.name(), billTx.getAmount(), descToRun, billTx.getTransactionId());
                    break;
                default:
                    System.out.println("Unsupported transaction type.");
            }
        } catch (InsufficientBalanceException e) {
            System.out.println("[InsufficientBalanceException] " + e.getMessage());
        } catch (InvalidAmountException e) {
            System.out.println("[InvalidAmountException] " + e.getMessage());
        } finally {
            System.out.println("Transaction attempt completed for wallet " + walletId + ".");
        }
    }

    @Override
    public void showTransactionHistory() {
        List<Transaction> snapshot = getTransactionsSnapshot();
        System.out.println("\n================ TRANSACTION HISTORY (" + walletId + ") ================");
        if (snapshot.isEmpty()) {
            System.out.println("No transactions found for wallet " + walletId + ".");
            System.out.println("=======================================================================");
            return;
        }
        System.out.printf("%-12s | %-19s | %-12s | %13s | %-7s | %s%n",
                "Txn ID", "Date", "Type", "Amount", "Status", "Description");
        System.out.println("-------------------------------------------------------------------------------------------");
        for (Transaction tx : snapshot) {
            System.out.println(tx.toTableRow());
        }
        System.out.println("===========================================================================================");
    }

    /**
     * Demonstrates autoboxing and unboxing with Double and Integer wrapper classes.
     */
    public void demonstrateWrapperClasses() {
        synchronized (lock) {
            // Primitive values
            double primitiveBalance = exactBalance.doubleValue();
            int primitiveCount = transactionCount.intValue();

            // Autoboxing: primitive -> wrapper object
            Double boxedBalance = primitiveBalance;
            Integer boxedCount = primitiveCount;

            // Unboxing: wrapper object -> primitive
            double unboxedBalance = boxedBalance;
            int unboxedCount = boxedCount;

            System.out.println("\n--- Wrapper Classes (Double & Integer) ---");
            System.out.println("Autoboxed Double walletBalance  : " + boxedBalance + " (" + boxedBalance.getClass().getSimpleName() + ")");
            System.out.println("Autoboxed Integer transactionCnt: " + boxedCount + " (" + boxedCount.getClass().getSimpleName() + ")");
            System.out.printf("Unboxed double balance value    : ₹%.2f%n", unboxedBalance);
            System.out.println("Unboxed int transaction count   : " + unboxedCount);
        }
    }

    public List<Transaction> getTransactionsSnapshot() {
        synchronized (lock) {
            return Collections.unmodifiableList(new ArrayList<>(transactions));
        }
    }

    public String getWalletId() {
        return walletId;
    }

    public void setWalletId(String walletId) {
        this.walletId = walletId;
    }

    public Double getWalletBalance() {
        synchronized (lock) {
            return walletBalance;
        }
    }

    public BigDecimal getExactBalance() {
        synchronized (lock) {
            return exactBalance;
        }
    }

    public Integer getTransactionCount() {
        synchronized (lock) {
            return transactionCount;
        }
    }

    public WalletUser getOwner() {
        return owner;
    }

    public void setOwner(WalletUser owner) {
        this.owner = owner;
    }
}
