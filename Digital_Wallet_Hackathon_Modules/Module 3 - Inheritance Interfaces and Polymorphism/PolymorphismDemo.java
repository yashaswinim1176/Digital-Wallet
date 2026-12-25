public class PolymorphismDemo {
    public static void main(String[] args) {
        WalletUser user = new WalletUser("Demo User", "9876543210", 1001);
        user.displayUser();

        // Runtime polymorphism exactly as demonstrated in the problem statement.
        WalletOperations wo = new DigitalWallet();
        wo.processTransaction();
        wo.showTransactionHistory();
    }
}
