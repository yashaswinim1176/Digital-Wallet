public class WalletSystem {
    public static void main(String[] args) {
        WalletUser sender = new WalletUser("WALLET1001", "Demo User", "9876543210");
        WalletUser receiver = new WalletUser("WALLET1002", "Receiver User", "9876501234");

        DigitalWallet senderWallet = new DigitalWallet("WALLET1001", 500.0);
        DigitalWallet receiverWallet = new DigitalWallet("WALLET1002", 100.0);

        sender.displayUserDetails();
        receiver.displayUserDetails();

        senderWallet.displayBalance();
        receiverWallet.displayBalance();

        // Demonstrates actual wallet-to-wallet transfer using transferMoney().
        senderWallet.transferMoney();

        senderWallet.displayBalance();
        receiverWallet.displayBalance();
    }
}
