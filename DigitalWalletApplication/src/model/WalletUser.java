package model;

/**
 * Represents a registered digital wallet user.
 * Inherits common user attributes (name, mobileNumber) from User
 * and associates the user with a numeric wallet ID and formatted wallet code.
 */
public class WalletUser extends User {

    protected int walletId;
    private String walletCode;
    private DigitalWallet wallet;

    public WalletUser() {
        super();
        this.walletId = 0;
        this.walletCode = "";
    }

    public WalletUser(String name, String mobileNumber, int walletId) {
        super(name, mobileNumber);
        this.walletId = walletId;
        this.walletCode = "WALLET" + walletId;
    }

    public WalletUser(String name, String mobileNumber, int walletId, DigitalWallet wallet) {
        super(name, mobileNumber);
        this.walletId = walletId;
        this.walletCode = "WALLET" + walletId;
        this.wallet = wallet;
    }

    public int getWalletId() {
        return walletId;
    }

    public void setWalletId(int walletId) {
        this.walletId = walletId;
        this.walletCode = "WALLET" + walletId;
    }

    public String getWalletCode() {
        return walletCode;
    }

    public DigitalWallet getWallet() {
        return wallet;
    }

    public void setWallet(DigitalWallet wallet) {
        this.wallet = wallet;
    }

    @Override
    public String toString() {
        return "WalletUser{walletCode='" + walletCode
                + "', walletId=" + walletId
                + ", name='" + name
                + "', mobileNumber='" + mobileNumber + "'}";
    }
}
