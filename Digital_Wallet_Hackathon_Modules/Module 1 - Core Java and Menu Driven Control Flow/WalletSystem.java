import java.util.Scanner;

public class WalletSystem {
    private final Scanner scanner = new Scanner(System.in);
    private boolean running = true;

    // Mandatory method from the problem statement.
    public void showMenu() {
        while (running) {
            System.out.println("\n=====================================");
            System.out.println("       DIGITAL WALLET APPLICATION");
            System.out.println("=====================================");
            System.out.println("1. Create Wallet Account");
            System.out.println("2. Add Money");
            System.out.println("3. Transfer Money");
            System.out.println("4. Pay Bills");
            System.out.println("5. Check Wallet Balance");
            System.out.println("6. View Transaction History");
            System.out.println("7. Exit");
            System.out.print("Enter your choice: ");

            if (!scanner.hasNextInt()) {
                System.out.println("Invalid input. Enter a number from 1 to 7.");
                scanner.nextLine();
                continue;
            }
            int choice = scanner.nextInt();
            scanner.nextLine();
            handleMenuChoice(choice);
        }
    }

    // Mandatory method from the problem statement.
    public void handleMenuChoice(int choice) {
        switch (choice) {
            case 1:
                System.out.println("Create Wallet Account selected.");
                break;
            case 2:
                System.out.println("Add Money selected.");
                break;
            case 3:
                System.out.println("Transfer Money selected.");
                break;
            case 4:
                System.out.println("Pay Bills selected.");
                break;
            case 5:
                System.out.println("Check Wallet Balance selected.");
                break;
            case 6:
                System.out.println("View Transaction History selected.");
                break;
            case 7:
                running = false;
                System.out.println("Thank you for using Digital Wallet Application.");
                break;
            default:
                System.out.println("Invalid menu choice. Please select 1 to 7.");
        }
    }
}
