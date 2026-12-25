public class WalletThreadDemo {
    public static void main(String[] args) throws InterruptedException {
        WalletData wallet = new WalletData();

        Thread transactionProcessingThread =
                new Thread(new TransactionProcessingThread(wallet));
        Thread transactionHistoryThread =
                new Thread(new TransactionHistoryThread(wallet));

        transactionProcessingThread.setName("transactionProcessingThread");
        transactionHistoryThread.setName("transactionHistoryThread");

        // Both threads are started using start(), as required.
        transactionProcessingThread.start();
        transactionHistoryThread.start();

        transactionProcessingThread.join();
        transactionHistoryThread.join();

        System.out.println("\nFinal wallet summary:");
        wallet.displaySummary();

        // Explicit wrapper-class autoboxing and unboxing demonstration.
        Double walletBalance = 125.0; // autoboxing
        double primitiveBalance = walletBalance; // unboxing
        Integer transactionCount = 2; // autoboxing
        int primitiveCount = transactionCount; // unboxing
        System.out.println("Autoboxed/unboxed balance: " + primitiveBalance);
        System.out.println("Autoboxed/unboxed count: " + primitiveCount);
    }
}
