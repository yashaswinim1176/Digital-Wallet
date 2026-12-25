package service;

import exception.InsufficientBalanceException;
import exception.InvalidAmountException;
import model.DigitalWallet;
import model.Transaction;
import model.TransactionType;
import model.WalletUser;

import java.util.HashMap;
import java.util.Map;
import java.util.Scanner;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Central coordinator for the Digital Wallet Application.
 * Manages in-memory wallets (HashMap), continuous console menu flow,
 * safe input parsing, exception handling, polymorphism, and multithreading.
 */
public class WalletSystem {

    private static final String[] BILL_CATEGORIES = {
            "Electricity",
            "Water",
            "Mobile Recharge",
            "Internet"
    };

    private final Map<String, DigitalWallet> wallets;
    private final Map<String, WalletUser> users;
    private final AtomicInteger walletSequence;
    private final Scanner scanner;
    private boolean running;

    public WalletSystem() {
        this.wallets = new HashMap<>();
        this.users = new HashMap<>();
        this.walletSequence = new AtomicInteger(1000);
        this.scanner = new Scanner(System.in);
        this.running = true;
    }

    /**
     * Starts the continuous menu-driven loop until the user chooses Exit.
     */
    public void start() {
        System.out.println("Welcome to the Digital Wallet Application (Core Java OOP Edition)");
        while (running) {
            showMenu();
            int choice = readInt("Enter your choice: ");
            handleMenuChoice(choice);
        }
    }

    /**
     * Mandatory Module 1 method: displays the application menu.
     */
    public void showMenu() {
        System.out.println();
        System.out.println("=====================================");
        System.out.println("       DIGITAL WALLET APPLICATION");
        System.out.println("=====================================");
        System.out.println();
        System.out.println("1. Create Wallet Account");
        System.out.println("2. Add Money");
        System.out.println("3. Transfer Money");
        System.out.println("4. Pay Bills");
        System.out.println("5. Check Wallet Balance");
        System.out.println("6. View Transaction History");
        System.out.println("7. Concurrency Demonstration");
        System.out.println("8. Exit");
        System.out.println();
    }

    /**
     * Mandatory Module 1 method: routes the chosen menu option to its handler.
     */
    public void handleMenuChoice(int choice) {
        switch (choice) {
            case 1:
                handleCreateWallet();
                break;
            case 2:
                handleAddMoney();
                break;
            case 3:
                handleTransferMoney();
                break;
            case 4:
                handlePayBill();
                break;
            case 5:
                handleCheckBalance();
                break;
            case 6:
                handleViewTransactionHistory();
                break;
            case 7:
                handleConcurrencyAndOopDemo();
                break;
            case 8:
                handleExit();
                break;
            default:
                System.out.println("Invalid menu choice. Please select an option between 1 and 8.");
        }
    }

    /**
     * Programmatically creates a wallet account and stores it in the HashMap.
     */
    public synchronized DigitalWallet createWallet(String userName, String mobileNumber) {
        int numericId = walletSequence.incrementAndGet();
        String walletId = "WALLET" + numericId;
        WalletUser user = new WalletUser(userName.trim(), mobileNumber.trim(), numericId);
        DigitalWallet wallet = new DigitalWallet(walletId, user);
        users.put(walletId, user);
        wallets.put(walletId, wallet);
        return wallet;
    }

    public synchronized DigitalWallet findWallet(String walletId) {
        if (walletId == null) {
            return null;
        }
        return wallets.get(walletId.trim().toUpperCase());
    }

    private void handleCreateWallet() {
        System.out.println("\n--- Create Wallet Account ---");
        String name = readNonEmptyString("Enter user name: ");
        String mobile = readValidMobile("Enter mobile number (10 digits): ");

        DigitalWallet wallet = createWallet(name, mobile);

        System.out.println("\nWallet created successfully!");
        System.out.println("Wallet ID: " + wallet.getWalletId());
        System.out.println("User Name: " + wallet.getOwner().getName());
        System.out.printf("Balance: ₹%.2f%n", wallet.getWalletBalance());
    }

    private void handleAddMoney() {
        System.out.println("\n--- Add Money ---");
        DigitalWallet wallet = promptExistingWallet("Enter Wallet ID: ");
        if (wallet == null) {
            return;
        }
        double amount = readDouble("Enter amount to add (₹): ");
        try {
            Transaction tx = wallet.addMoney(amount, "Added money via console");
            System.out.println("\nMoney added successfully!");
            System.out.println("Transaction ID: " + tx.getTransactionId());
            System.out.println("Wallet ID     : " + wallet.getWalletId());
            System.out.printf("Amount Added  : ₹%.2f%n", tx.getAmount());
            System.out.printf("New Balance   : ₹%.2f%n", wallet.getWalletBalance());
        } catch (InvalidAmountException e) {
            System.out.println("\n[InvalidAmountException] " + e.getMessage());
        } finally {
            System.out.println("Add money transaction completed.");
        }
    }

    private void handleTransferMoney() {
        System.out.println("\n--- Transfer Money ---");
        DigitalWallet sender = promptExistingWallet("Enter Sender Wallet ID: ");
        if (sender == null) {
            return;
        }
        DigitalWallet receiver = promptExistingWallet("Enter Receiver Wallet ID: ");
        if (receiver == null) {
            return;
        }
        if (sender.getWalletId().equalsIgnoreCase(receiver.getWalletId())) {
            sender.recordFailedTransaction(
                    TransactionType.TRANSFER,
                    0.0,
                    "Transfer failed: Sender and receiver cannot be the same wallet",
                    sender.getWalletId(),
                    receiver.getWalletId()
            );
            System.out.println("\nError: Sender and receiver wallets must be different.");
            return;
        }

        double amount = readDouble("Enter transfer amount (₹): ");
        try {
            Transaction tx = sender.transferMoney(receiver, amount);
            System.out.println("\nTransfer successful!");
            System.out.println("Transaction ID : " + tx.getTransactionId());
            System.out.println("Sender Wallet  : " + sender.getWalletId());
            System.out.println("Receiver Wallet: " + receiver.getWalletId());
            System.out.printf("Amount         : ₹%.2f%n", tx.getAmount());
            System.out.printf("Sender Balance : ₹%.2f%n", sender.getWalletBalance());
        } catch (InsufficientBalanceException e) {
            System.out.println("\n[InsufficientBalanceException] " + e.getMessage());
        } catch (InvalidAmountException e) {
            System.out.println("\n[InvalidAmountException] " + e.getMessage());
        } finally {
            System.out.println("Transfer transaction completed.");
        }
    }

    private void handlePayBill() {
        System.out.println("\n--- Pay Bills ---");
        DigitalWallet wallet = promptExistingWallet("Enter Wallet ID: ");
        if (wallet == null) {
            return;
        }

        System.out.println("Select bill category:");
        for (int i = 0; i < BILL_CATEGORIES.length; i++) {
            System.out.println((i + 1) + ". " + BILL_CATEGORIES[i]);
        }
        int categoryChoice = readInt("Enter category choice (1-" + BILL_CATEGORIES.length + "): ");
        if (categoryChoice < 1 || categoryChoice > BILL_CATEGORIES.length) {
            System.out.println("Invalid bill category selected. Payment cancelled.");
            return;
        }
        String category = BILL_CATEGORIES[categoryChoice - 1];
        double amount = readDouble("Enter bill amount (₹): ");

        try {
            Transaction tx = wallet.payBill(category, amount);
            System.out.println("\nBill payment successful! (Simulated)");
            System.out.println("Transaction ID : " + tx.getTransactionId());
            System.out.println("Wallet ID      : " + wallet.getWalletId());
            System.out.println("Bill Category  : " + category);
            System.out.printf("Amount Paid    : ₹%.2f%n", tx.getAmount());
            System.out.printf("New Balance    : ₹%.2f%n", wallet.getWalletBalance());
        } catch (InsufficientBalanceException e) {
            System.out.println("\n[InsufficientBalanceException] " + e.getMessage());
        } catch (InvalidAmountException e) {
            System.out.println("\n[InvalidAmountException] " + e.getMessage());
        } finally {
            System.out.println("Bill payment transaction completed.");
        }
    }

    private void handleCheckBalance() {
        System.out.println("\n--- Check Wallet Balance ---");
        DigitalWallet wallet = promptExistingWallet("Enter Wallet ID: ");
        if (wallet != null) {
            wallet.displayBalance();
        }
    }

    private void handleViewTransactionHistory() {
        System.out.println("\n--- View Transaction History ---");
        DigitalWallet wallet = promptExistingWallet("Enter Wallet ID: ");
        if (wallet != null) {
            // Runtime polymorphism: parent interface reference pointing to child DigitalWallet object
            WalletOperations wo = wallet;
            wo.showTransactionHistory();
        }
    }

    /**
     * Module 3 & Module 5 demonstration:
     * Executes two real concurrent threads (TransactionProcessingThread and
     * TransactionHistoryThread), demonstrates runtime polymorphism via WalletOperations,
     * and prints wrapper class autoboxing/unboxing details.
     */
    private void handleConcurrencyAndOopDemo() {
        System.out.println("\n--- Concurrency, Polymorphism & Wrapper Demonstration ---");

        DigitalWallet demoWallet;
        if (wallets.isEmpty()) {
            demoWallet = createWallet("Demo User", "9876543210");
            System.out.println("Created temporary demo wallet: " + demoWallet.getWalletId());
        } else {
            demoWallet = wallets.values().iterator().next();
            System.out.println("Using existing wallet: " + demoWallet.getWalletId());
        }

        // 1. Runtime Polymorphism via WalletOperations interface reference (exact statement demo)
        System.out.println("\n[1] Runtime Polymorphism Demonstration:");
        WalletOperations wo = new DigitalWallet();
        wo.processTransaction();

        wo = demoWallet;
        demoWallet.configurePendingOperation(
                TransactionType.ADD_MONEY,
                250.0,
                "Polymorphism interface deposit",
                null
        );
        wo.processTransaction();

        // 2. Multithreading with exact required thread names
        System.out.println("\n[2] Starting concurrent threads:");
        TransactionProcessingThread processingTask = new TransactionProcessingThread(
                demoWallet,
                null,
                TransactionType.ADD_MONEY,
                500.0,
                "Concurrent thread deposit"
        );
        TransactionHistoryThread historyTask = new TransactionHistoryThread(demoWallet);

        Thread transactionProcessingThread = new Thread(processingTask, "transactionProcessingThread");
        Thread transactionHistoryThread = new Thread(historyTask, "transactionHistoryThread");

        transactionProcessingThread.start();
        transactionHistoryThread.start();

        try {
            transactionProcessingThread.join();
            transactionHistoryThread.join();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            System.out.println("Main thread was interrupted while waiting for worker threads.");
        }

        // 3. Synchronized final history snapshot after both threads finish
        System.out.println("\n[3] Final synchronized state after join():");
        demoWallet.displayBalance();
        wo.showTransactionHistory();

        // 4. Wrapper classes autoboxing and unboxing
        demoWallet.demonstrateWrapperClasses();
    }

    private void handleExit() {
        System.out.println("\nThank you for using the Digital Wallet Application. Exiting safely...");
        running = false;
    }

    private DigitalWallet promptExistingWallet(String prompt) {
        if (wallets.isEmpty()) {
            System.out.println("No wallet accounts exist yet. Please create a wallet first (Option 1).");
            return null;
        }
        String walletId = readNonEmptyString(prompt);
        DigitalWallet wallet = findWallet(walletId);
        if (wallet == null) {
            System.out.println("Wallet ID '" + walletId + "' not found. Available wallets: " + wallets.keySet());
        }
        return wallet;
    }

    private String readNonEmptyString(String prompt) {
        while (true) {
            System.out.print(prompt);
            String input = scanner.nextLine().trim();
            if (!input.isEmpty()) {
                return input;
            }
            System.out.println("Input cannot be empty. Please try again.");
        }
    }

    private String readValidMobile(String prompt) {
        while (true) {
            System.out.print(prompt);
            String input = scanner.nextLine().trim();
            if (input.matches("\\d{10}")) {
                return input;
            }
            System.out.println("Invalid mobile number. Please enter exactly 10 digits.");
        }
    }

    private int readInt(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                return Integer.parseInt(line);
            } catch (NumberFormatException e) {
                System.out.println("Invalid input. Please enter a valid integer.");
            }
        }
    }

    private double readDouble(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                return Double.parseDouble(line);
            } catch (NumberFormatException e) {
                System.out.println("Invalid input. Please enter a valid numeric amount.");
            }
        }
    }

    public Map<String, DigitalWallet> getWallets() {
        return wallets;
    }

    public void close() {
        scanner.close();
    }
}
