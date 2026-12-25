package model;

/**
 * Enum representing all supported digital wallet transaction types.
 * Replaces fragile raw strings with type-safe constants.
 */
public enum TransactionType {
    ADD_MONEY("Add Money"),
    TRANSFER("Transfer"),
    BILL_PAYMENT("Bill Payment");

    private final String displayName;

    TransactionType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
