package service;

import exception.InsufficientBalanceException;
import exception.InvalidAmountException;
import model.DigitalWallet;
import model.Transaction;
import model.TransactionType;

/**
 * Runnable worker responsible for executing a wallet transaction safely
 * on a dedicated thread with full validation, exception handling,
 * synchronization, and outcome reporting.
 */
public class TransactionProcessingThread implements Runnable {

    private final DigitalWallet sourceWallet;
    private final DigitalWallet targetWallet;
    private final TransactionType type;
    private final double amount;
    private final String description;

    private boolean succeeded;
    private Transaction resultTransaction;
    private String message;

    public TransactionProcessingThread(
            DigitalWallet sourceWallet,
            DigitalWallet targetWallet,
            TransactionType type,
            double amount,
            String description) {
        this.sourceWallet = sourceWallet;
        this.targetWallet = targetWallet;
        this.type = type;
        this.amount = amount;
        this.description = description;
    }

    @Override
    public void run() {
        String threadName = Thread.currentThread().getName();
        System.out.println("[" + threadName + "] Processing " + type.name()
                + " of ₹" + String.format("%.2f", Double.isFinite(amount) ? amount : 0.0)
                + " on " + sourceWallet.getWalletId() + "...");

        try {
            switch (type) {
                case ADD_MONEY:
                    resultTransaction = sourceWallet.addMoney(amount, description);
                    succeeded = true;
                    message = "Added ₹" + String.format("%.2f", resultTransaction.getAmount())
                            + " to " + sourceWallet.getWalletId()
                            + " (" + resultTransaction.getTransactionId() + ").";
                    break;

                case TRANSFER:
                    resultTransaction = sourceWallet.transferMoney(targetWallet, amount);
                    succeeded = true;
                    message = "Transferred ₹" + String.format("%.2f", resultTransaction.getAmount())
                            + " from " + sourceWallet.getWalletId()
                            + " to " + targetWallet.getWalletId()
                            + " (" + resultTransaction.getTransactionId() + ").";
                    break;

                case BILL_PAYMENT:
                    resultTransaction = sourceWallet.payBill(description, amount);
                    succeeded = true;
                    message = "Paid " + description + " bill of ₹"
                            + String.format("%.2f", resultTransaction.getAmount())
                            + " from " + sourceWallet.getWalletId()
                            + " (" + resultTransaction.getTransactionId() + ").";
                    break;

                default:
                    succeeded = false;
                    message = "Unsupported transaction type: " + type;
            }
            System.out.println("[" + threadName + "] SUCCESS: " + message);
        } catch (InsufficientBalanceException e) {
            succeeded = false;
            message = "InsufficientBalanceException: " + e.getMessage();
            System.out.println("[" + threadName + "] FAILED - " + message);
        } catch (InvalidAmountException e) {
            succeeded = false;
            message = "InvalidAmountException: " + e.getMessage();
            System.out.println("[" + threadName + "] FAILED - " + message);
        } finally {
            System.out.println("[" + threadName + "] Transaction processing cycle finished.");
        }
    }

    public boolean isSucceeded() {
        return succeeded;
    }

    public Transaction getResultTransaction() {
        return resultTransaction;
    }

    public String getMessage() {
        return message;
    }
}
