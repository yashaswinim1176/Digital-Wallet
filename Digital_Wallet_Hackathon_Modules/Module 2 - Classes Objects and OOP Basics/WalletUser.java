public class WalletUser {
    private String walletId;
    private String userName;
    private String mobileNumber;

    public WalletUser(String walletId, String userName, String mobileNumber) {
        this.walletId = walletId;
        this.userName = userName;
        this.mobileNumber = mobileNumber;
    }

    public String getWalletId() { return walletId; }
    public String getUserName() { return userName; }
    public String getMobileNumber() { return mobileNumber; }

    public void displayUserDetails() {
        System.out.println("Wallet ID: " + walletId);
        System.out.println("User Name: " + userName);
        System.out.println("Mobile Number: " + mobileNumber);
    }
}
