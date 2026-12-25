package exception;

/**
 * Checked custom exception thrown when a financial transaction amount
 * is zero, negative, NaN, infinite, or otherwise invalid.
 */
public class InvalidAmountException extends Exception {

    private static final long serialVersionUID = 1L;

    public InvalidAmountException(String message) {
        super(message);
    }

    public InvalidAmountException(String message, Throwable cause) {
        super(message, cause);
    }
}
