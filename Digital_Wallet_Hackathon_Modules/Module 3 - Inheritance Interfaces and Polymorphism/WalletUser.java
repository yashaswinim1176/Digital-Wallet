public class WalletUser extends User {
    int walletId;

    public WalletUser(String name, String mobileNumber, int walletId) {
        super(name, mobileNumber);
        this.walletId = walletId;
    }

    public void displayUser() {
        System.out.println("Name: " + name);
        System.out.println("Mobile Number: " + mobileNumber);
        System.out.println("Wallet ID: " + walletId);
    }
}
