package service;

/**
 * Core interface defining mandatory wallet transaction and history operations.
 * Implemented by DigitalWallet to demonstrate abstraction and runtime polymorphism.
 */
public interface WalletOperations {

    void processTransaction();

    void showTransactionHistory();
}
