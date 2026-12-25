package model;

/**
 * Base class representing a general user in the system.
 * Demonstrates inheritance when extended by WalletUser.
 */
public class User {

    protected String name;
    protected String mobileNumber;

    public User() {
        this.name = "";
        this.mobileNumber = "";
    }

    public User(String name, String mobileNumber) {
        this.name = name;
        this.mobileNumber = mobileNumber;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber;
    }

    @Override
    public String toString() {
        return "User{name='" + name + "', mobileNumber='" + mobileNumber + "'}";
    }
}
