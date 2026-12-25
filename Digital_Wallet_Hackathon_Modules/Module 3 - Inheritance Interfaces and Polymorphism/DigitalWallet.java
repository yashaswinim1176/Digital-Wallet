public class DigitalWallet implements WalletOperations {
    @Override
    public void processTransaction() {
        System.out.println("DigitalWallet: processing a wallet transaction.");
    }

    @Override
    public void showTransactionHistory() {
        System.out.println("DigitalWallet: displaying transaction history.");
    }
}
