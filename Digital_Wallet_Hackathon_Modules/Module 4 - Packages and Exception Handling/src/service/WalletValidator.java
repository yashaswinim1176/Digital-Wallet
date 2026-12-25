package service;

import model.Wallet;
import exception.InsufficientBalanceException;
import exception.InvalidAmountException;

public class WalletValidator {
    private final Wallet wallet;

    public WalletValidator(Wallet wallet) {
        this.wallet = wallet;
    }

    // Mandatory method and throws declaration from the problem statement.
    public void validateTransaction(double amount)
            throws InsufficientBalanceException, InvalidAmountException {
        if (amount <= 0) {
            throw new InvalidAmountException("Amount must be greater than zero.");
        }
        if (amount > wallet.getBalance()) {
            throw new InsufficientBalanceException("Insufficient wallet balance.");
        }
    }

    public void makePayment(double amount) {
        try {
            validateTransaction(amount);
            wallet.debit(amount);
            System.out.println("Transaction successful.");
        } catch (InsufficientBalanceException | InvalidAmountException e) {
            System.out.println("Transaction failed: " + e.getMessage());
        } finally {
            System.out.println("Transaction processing completed.");
        }
    }
}
