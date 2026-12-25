public class TransactionProcessingThread implements Runnable {
    private final WalletData wallet;

    public TransactionProcessingThread(WalletData wallet) {
        this.wallet = wallet;
    }

    @Override
    public void run() {
        System.out.println("TransactionProcessingThread started.");
        try {
            wallet.process(TransactionType.ADD_MONEY, 250.0);
            wallet.process(TransactionType.TRANSFER, 100.0);
            wallet.process(TransactionType.BILL_PAYMENT, 75.0);
        } finally {
            wallet.signalProcessingComplete();
            System.out.println("TransactionProcessingThread completed.");
        }
    }
}
