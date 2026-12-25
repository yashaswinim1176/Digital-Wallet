package service;

import model.DigitalWallet;
import model.Transaction;

import java.util.List;

/**
 * Runnable worker responsible for reading and displaying a synchronized
 * snapshot of a wallet's transaction history concurrently.
 */
public class TransactionHistoryThread implements Runnable {

    private final DigitalWallet wallet;

    public TransactionHistoryThread(DigitalWallet wallet) {
        this.wallet = wallet;
    }

    @Override
    public void run() {
        String threadName = Thread.currentThread().getName();
        System.out.println("[" + threadName + "] Reading synchronized transaction history for "
                + wallet.getWalletId() + "...");

        List<Transaction> records = wallet.getTransactionsSnapshot();
        if (records.isEmpty()) {
            System.out.println("[" + threadName + "] No transactions recorded yet for "
                    + wallet.getWalletId() + ".");
        } else {
            System.out.printf("[%s] Found %d record(s) for %s:%n",
                    threadName, records.size(), wallet.getWalletId());
            System.out.printf("%-12s | %-19s | %-12s | %13s | %-7s | %s%n",
                    "Txn ID", "Date", "Type", "Amount", "Status", "Description");
            System.out.println("-------------------------------------------------------------------------------------------");
            for (Transaction tx : records) {
                System.out.println(tx.toTableRow());
            }
        }
        System.out.println("[" + threadName + "] Transaction history display completed.");
    }
}
