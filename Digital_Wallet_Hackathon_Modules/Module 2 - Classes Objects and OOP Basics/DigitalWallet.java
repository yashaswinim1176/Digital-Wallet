import java.util.HashMap;
import java.util.Map;
import java.util.Scanner;

public class DigitalWallet {
    private String walletId;
    private Double walletBalance;
    private static final Scanner scanner = new Scanner(System.in);
    private static final Map<String, DigitalWallet> wallets = new HashMap<>();

    public DigitalWallet(String walletId, Double walletBalance) {
        this.walletId = walletId;
        this.walletBalance = walletBalance;
        wallets.put(walletId, this);
    }

    public String getWalletId() { return walletId; }
    public Double getWalletBalance() { return walletBalance; }

    // Mandatory method name from the problem statement.
    public void addMoney() {
        System.out.print("Enter amount to add: ");
        double amount = scanner.nextDouble();
        if (amount > 0) {
            synchronized (this) {
                walletBalance += amount;
            }
            System.out.println("Money added successfully.");
        } else {
            System.out.println("Amount must be greater than zero.");
        }
    }

    // Mandatory no-argument method name from the problem statement.
    // It asks for receiver ID and amount, then performs a real wallet-to-wallet transfer.
    public void transferMoney() {
        scanner.nextLine(); // consume pending newline, if any
        System.out.print("Enter receiver wallet ID: ");
        String receiverId = scanner.nextLine();
        DigitalWallet receiver = wallets.get(receiverId);

        if (receiver == null) {
            System.out.println("Receiver wallet not found.");
            return;
        }
        if (receiver == this) {
            System.out.println("Sender and receiver wallets must be different.");
            return;
        }

        System.out.print("Enter transfer amount: ");
        double amount = scanner.nextDouble();
        if (amount <= 0) {
            System.out.println("Amount must be greater than zero.");
            return;
        }

        // Lock both wallet objects in a consistent order to protect the transfer.
        DigitalWallet first = walletId.compareTo(receiver.walletId) < 0 ? this : receiver;
        DigitalWallet second = first == this ? receiver : this;
        synchronized (first) {
            synchronized (second) {
                if (amount > walletBalance) {
                    System.out.println("Insufficient balance.");
                    return;
                }
                walletBalance -= amount;
                receiver.walletBalance += amount;
            }
        }
        System.out.println("Transfer successful.");
        System.out.printf("Sender balance: Rs. %.2f%n", walletBalance);
        System.out.printf("Receiver balance: Rs. %.2f%n", receiver.walletBalance);
    }

    // Mandatory method name from the problem statement.
    public void displayBalance() {
        System.out.printf("Wallet %s balance: Rs. %.2f%n", walletId, walletBalance);
    }
}
