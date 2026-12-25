import model.Wallet;
import service.WalletValidator;

public class Main {
    public static void main(String[] args) {
        Wallet wallet = new Wallet(500.0);
        WalletValidator validator = new WalletValidator(wallet);

        System.out.println("Initial balance: Rs. " + wallet.getBalance());
        validator.makePayment(100.0);
        validator.makePayment(0.0);       // Demonstrates InvalidAmountException.
        validator.makePayment(1000.0);    // Demonstrates InsufficientBalanceException.
        System.out.println("Final balance: Rs. " + wallet.getBalance());
    }
}
