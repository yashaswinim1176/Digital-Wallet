package model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Immutable record representing a single wallet transaction attempt
 * (either SUCCESS or FAILED).
 */
public class Transaction {

    private static final DateTimeFormatter DISPLAY_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final String transactionId;
    private final LocalDateTime timestamp;
    private final TransactionType type;
    private final BigDecimal exactAmount;
    private final Double amount;
    private final String status;
    private final String description;
    private final String sourceWalletId;
    private final String targetWalletId;
    private final BigDecimal balanceAfter;

    public Transaction(
            String transactionId,
            TransactionType type,
            double amount,
            String status,
            String description,
            String sourceWalletId,
            String targetWalletId,
            BigDecimal balanceAfter) {
        this.transactionId = transactionId;
        this.timestamp = LocalDateTime.now();
        this.type = type;
        this.exactAmount = BigDecimal.valueOf(amount).setScale(2, RoundingMode.HALF_UP);
        this.amount = Double.valueOf(this.exactAmount.doubleValue());
        this.status = status;
        this.description = description;
        this.sourceWalletId = sourceWalletId;
        this.targetWalletId = targetWalletId;
        this.balanceAfter = balanceAfter.setScale(2, RoundingMode.HALF_UP);
    }

    public String getTransactionId() {
        return transactionId;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public String getFormattedDate() {
        return timestamp.format(DISPLAY_FORMAT);
    }

    public TransactionType getType() {
        return type;
    }

    public BigDecimal getExactAmount() {
        return exactAmount;
    }

    public Double getAmount() {
        return amount;
    }

    public String getStatus() {
        return status;
    }

    public String getDescription() {
        return description;
    }

    public String getSourceWalletId() {
        return sourceWalletId;
    }

    public String getTargetWalletId() {
        return targetWalletId;
    }

    public BigDecimal getBalanceAfter() {
        return balanceAfter;
    }

    public String toTableRow() {
        return String.format(
                "%-12s | %-19s | %-12s | ₹%11.2f | %-7s | %s",
                transactionId,
                getFormattedDate(),
                type.name(),
                exactAmount.doubleValue(),
                status,
                description
        );
    }

    @Override
    public String toString() {
        return toTableRow();
    }
}
