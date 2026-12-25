import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;

public class WalletData {
    // Wrapper classes required by the problem statement.
    private Double walletBalance = 1000.0;
    private Integer transactionCount = 0;
    private final List<String> history = Collections.synchronizedList(new ArrayList<>());
    private final CountDownLatch processingComplete = new CountDownLatch(1);

    public synchronized void process(TransactionType type, double amount) {
        if (amount <= 0) {
            history.add(type + " | Rs. " + amount + " | FAILED (invalid amount)");
            return;
        }
        if (type != TransactionType.ADD_MONEY && amount > walletBalance) {
            history.add(type + " | Rs. " + amount + " | FAILED (insufficient balance)");
            return;
        }

        if (type == TransactionType.ADD_MONEY) {
            walletBalance = walletBalance + amount;
        } else {
            walletBalance = walletBalance - amount;
        }

        transactionCount++; // Integer is unboxed, incremented, then autoboxed.
        history.add(type + " | Rs. " + amount + " | SUCCESS");
    }

    public synchronized void displayHistory() {
        synchronized (history) {
            for (String item : history) {
                System.out.println(item);
            }
        }
    }

    public void signalProcessingComplete() {
        processingComplete.countDown();
    }

    public void awaitProcessingComplete() throws InterruptedException {
        processingComplete.await();
    }

    public synchronized void displaySummary() {
        System.out.println("Wallet balance: Rs. " + walletBalance);
        System.out.println("Transaction count: " + transactionCount);
    }
}
