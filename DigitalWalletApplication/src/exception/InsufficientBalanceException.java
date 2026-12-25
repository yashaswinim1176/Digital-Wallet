package exception;

/**
 * Checked custom exception thrown when an outgoing wallet transaction
 * (transfer or bill payment) exceeds the sender's available balance.
 */
public class InsufficientBalanceException extends Exception {

    private static final long serialVersionUID = 1L;

    public InsufficientBalanceException(String message) {
        super(message);
    }

    public InsufficientBalanceException(String message, Throwable cause) {
        super(message, cause);
    }
}
