import service.WalletSystem;

/**
 * Entry point for the Digital Wallet Application (DWA).
 * Course: Object Oriented Programming with Java (1BCS302)
 */
public class Main {

    public static void main(String[] args) {
        WalletSystem walletSystem = new WalletSystem();
        try {
            walletSystem.start();
        } finally {
            walletSystem.close();
        }
    }
}
