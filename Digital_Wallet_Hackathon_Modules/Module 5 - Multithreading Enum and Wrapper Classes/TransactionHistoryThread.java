public class TransactionHistoryThread implements Runnable {
    private final WalletData wallet;

    public TransactionHistoryThread(WalletData wallet) {
        this.wallet = wallet;
    }

    @Override
    public void run() {
        System.out.println("TransactionHistoryThread started.");
        try {
            // Wait until transaction processing has produced records to display.
            wallet.awaitProcessingComplete();
            wallet.displayHistory();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            System.out.println("History thread was interrupted.");
        }
        System.out.println("TransactionHistoryThread completed.");
    }
}
