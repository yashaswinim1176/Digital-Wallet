package model;

public class User {
    private String name;
    private String mobileNumber;

    public User(String name, String mobileNumber) {
        this.name = name;
        this.mobileNumber = mobileNumber;
    }

    public String getName() { return name; }
    public String getMobileNumber() { return mobileNumber; }
}
