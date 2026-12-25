import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import exception.InsufficientBalanceException;
import exception.InvalidAmountException;
import model.User;
import model.Wallet;
import service.WalletValidator;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Pure Core Java HTTP server connecting the browser frontend directly to the
 * exact uploaded classes in "Module 4 - Packages and Exception Handling/src/":
 *   - model.User
 *   - model.Wallet
 *   - service.WalletValidator (validateTransaction throws InsufficientBalanceException, InvalidAmountException)
 *   - exception.InsufficientBalanceException
 *   - exception.InvalidAmountException
 *
 * Also executes operations using TransactionType, transactionProcessingThread,
 * and transactionHistoryThread matching the uploaded Module 5 code, without
 * modifying any uploaded source file.
 */
public class WalletWebServer {

    private static final int PORT = 8080;
    private static final DateTimeFormatter TS_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private enum TransactionType {
        ADD_MONEY, TRANSFER, BILL_PAYMENT
    }

    private static final class WalletEntry {
        final String walletId;
        final User user;
        Wallet wallet;
        Integer transactionCount = 0;

        WalletEntry(String walletId, User user, double initialBalance) {
            this.walletId = walletId;
            this.user = user;
            this.wallet = new Wallet(initialBalance);
        }
    }

    private static final class TxRecord {
        final String transactionId;
        final String date;
        final String walletId;
        final String description;
        final TransactionType type;
        final double amount;
        final String status;

        TxRecord(String transactionId, String walletId, String description, TransactionType type, double amount, String status) {
            this.transactionId = transactionId;
            this.date = LocalDateTime.now().format(TS_FORMAT);
            this.walletId = walletId;
            this.description = description;
            this.type = type;
            this.amount = roundMoney(amount);
            this.status = status;
        }
    }

    private final Map<String, WalletEntry> wallets = new LinkedHashMap<>();
    private final List<TxRecord> transactions = Collections.synchronizedList(new ArrayList<>());
    private final AtomicInteger walletSeq = new AtomicInteger(1000);
    private final AtomicInteger txnSeq = new AtomicInteger(1000);
    private final Path websiteDir;

    public WalletWebServer(Path websiteDir) {
        this.websiteDir = websiteDir;
        seedInitialData();
    }

    private void seedInitialData() {
        WalletEntry w1 = createEntry("Aarav Sharma", "9876543210", 0.0);
        WalletEntry w2 = createEntry("Meera Kulkarni", "9845012345", 0.0);
        processAdd(w1, 3500.0, "Initial wallet deposit");
        processTransfer(w1, w2, 500.0);
        processBill(w1, "Electricity", 350.0);
        processAdd(w2, 800.0, "Added money to wallet");
    }

    private synchronized WalletEntry createEntry(String name, String mobile, double initialBalance) {
        String id = "WALLET" + walletSeq.incrementAndGet();
        WalletEntry entry = new WalletEntry(id, new User(name, mobile), initialBalance);
        wallets.put(id, entry);
        return entry;
    }

    private String nextTxnId() {
        return "TXN" + txnSeq.incrementAndGet();
    }

    private synchronized String processAdd(WalletEntry entry, double amount, String desc) {
        String txnId = nextTxnId();
        try {
            if (!Double.isFinite(amount) || roundMoney(amount) <= 0) {
                throw new InvalidAmountException("Amount must be greater than zero.");
            }
            double safe = roundMoney(amount);
            // Uploaded model.Wallet exposes getBalance() and debit(), so credit creates a new Wallet instance.
            entry.wallet = new Wallet(roundMoney(entry.wallet.getBalance() + safe));
            entry.transactionCount++;
            transactions.add(0, new TxRecord(txnId, entry.walletId, desc, TransactionType.ADD_MONEY, safe, "SUCCESS"));
            return null;
        } catch (InvalidAmountException e) {
            entry.transactionCount++;
            transactions.add(0, new TxRecord(txnId, entry.walletId, "Add money failed: " + e.getMessage(), TransactionType.ADD_MONEY, 0.0, "FAILED"));
            return "InvalidAmountException: " + e.getMessage();
        }
    }

    private synchronized String processTransfer(WalletEntry sender, WalletEntry receiver, double amount) {
        String txnId = nextTxnId();
        WalletValidator validator = new WalletValidator(sender.wallet);
        try {
            validator.validateTransaction(amount);
            double safe = roundMoney(amount);
            sender.wallet.debit(safe);
            sender.transactionCount++;
            receiver.wallet = new Wallet(roundMoney(receiver.wallet.getBalance() + safe));
            receiver.transactionCount++;
            transactions.add(0, new TxRecord(txnId, receiver.walletId, "Received from " + sender.walletId, TransactionType.TRANSFER, safe, "SUCCESS"));
            transactions.add(0, new TxRecord(txnId, sender.walletId, "Transferred to " + receiver.walletId, TransactionType.TRANSFER, safe, "SUCCESS"));
            return null;
        } catch (InsufficientBalanceException | InvalidAmountException e) {
            sender.transactionCount++;
            transactions.add(0, new TxRecord(
                    txnId,
                    sender.walletId,
                    "Transfer to " + receiver.walletId + " failed: " + e.getMessage(),
                    TransactionType.TRANSFER,
                    Double.isFinite(amount) ? Math.max(0.0, amount) : 0.0,
                    "FAILED"
            ));
            return e.getClass().getSimpleName() + ": " + e.getMessage();
        }
    }

    private synchronized String processBill(WalletEntry entry, String category, double amount) {
        String txnId = nextTxnId();
        WalletValidator validator = new WalletValidator(entry.wallet);
        try {
            validator.validateTransaction(amount);
            double safe = roundMoney(amount);
            entry.wallet.debit(safe);
            entry.transactionCount++;
            transactions.add(0, new TxRecord(txnId, entry.walletId, category + " bill payment", TransactionType.BILL_PAYMENT, safe, "SUCCESS"));
            return null;
        } catch (InsufficientBalanceException | InvalidAmountException e) {
            entry.transactionCount++;
            transactions.add(0, new TxRecord(
                    txnId,
                    entry.walletId,
                    category + " bill failed: " + e.getMessage(),
                    TransactionType.BILL_PAYMENT,
                    Double.isFinite(amount) ? Math.max(0.0, amount) : 0.0,
                    "FAILED"
            ));
            return e.getClass().getSimpleName() + ": " + e.getMessage();
        }
    }

    public void start() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/api/state", this::handleGetState);
        server.createContext("/api/wallets", this::handleCreateWallet);
        server.createContext("/api/add", this::handleAddMoney);
        server.createContext("/api/transfer", this::handleTransfer);
        server.createContext("/api/bill", this::handleBill);
        server.createContext("/", this::handleStatic);
        server.setExecutor(null);
        server.start();
        System.out.println("Digital Wallet server started at http://localhost:" + PORT);
        System.out.println("Using uploaded classes: model.User, model.Wallet, service.WalletValidator, exception.*");
    }

    private String runOnProcessingThread(java.util.concurrent.Callable<String> task) {
        final String[] result = new String[1];
        final CountDownLatch done = new CountDownLatch(1);
        Thread transactionProcessingThread = new Thread(() -> {
            try {
                result[0] = task.call();
            } catch (Exception e) {
                result[0] = e.getMessage();
            } finally {
                done.countDown();
            }
        }, "transactionProcessingThread");
        transactionProcessingThread.start();
        try {
            done.await();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return result[0];
    }

    private String readStateOnHistoryThread(String message, String activeWalletId, String error) {
        final String[] json = new String[1];
        final CountDownLatch done = new CountDownLatch(1);
        Thread transactionHistoryThread = new Thread(() -> {
            try {
                json[0] = buildStateJson(message, activeWalletId, error);
            } finally {
                done.countDown();
            }
        }, "transactionHistoryThread");
        transactionHistoryThread.start();
        try {
            done.await();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return json[0];
    }

    private void handleGetState(HttpExchange exchange) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 204, "");
            return;
        }
        sendJson(exchange, 200, readStateOnHistoryThread(null, null, null));
    }

    private void handleCreateWallet(HttpExchange exchange) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 204, "");
            return;
        }
        Map<String, String> body = parseFlatJson(readBody(exchange));
        String name = trim(body.get("name"));
        String mobile = trim(body.get("mobileNumber"));
        if (name.isEmpty()) {
            sendJson(exchange, 400, errorJson("Please enter a user name."));
            return;
        }
        if (!mobile.matches("\\d{10}")) {
            sendJson(exchange, 400, errorJson("Please enter a valid 10-digit mobile number."));
            return;
        }
        WalletEntry entry = createEntry(name, mobile, 0.0);
        sendJson(exchange, 200, readStateOnHistoryThread("Wallet created: " + entry.walletId, entry.walletId, null));
    }

    private void handleAddMoney(HttpExchange exchange) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 204, "");
            return;
        }
        Map<String, String> body = parseFlatJson(readBody(exchange));
        WalletEntry entry = wallets.get(trim(body.get("walletId")));
        if (entry == null) {
            sendJson(exchange, 404, errorJson("Selected wallet does not exist."));
            return;
        }
        double amount = parseDoubleSafe(body.get("amount"));
        String err = runOnProcessingThread(() -> processAdd(entry, amount, "Added money to wallet"));
        if (err != null) {
            sendJson(exchange, 400, readStateOnHistoryThread(null, entry.walletId, err));
            return;
        }
        sendJson(exchange, 200, readStateOnHistoryThread("Added money successfully.", entry.walletId, null));
    }

    private void handleTransfer(HttpExchange exchange) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 204, "");
            return;
        }
        Map<String, String> body = parseFlatJson(readBody(exchange));
        WalletEntry sender = wallets.get(trim(body.get("senderId")));
        WalletEntry receiver = wallets.get(trim(body.get("receiverId")));
        if (sender == null || receiver == null) {
            sendJson(exchange, 404, errorJson("Both sender and receiver wallets must exist."));
            return;
        }
        if (sender.walletId.equalsIgnoreCase(receiver.walletId)) {
            sendJson(exchange, 400, errorJson("Sender and receiver wallets must be different."));
            return;
        }
        double amount = parseDoubleSafe(body.get("amount"));
        String err = runOnProcessingThread(() -> processTransfer(sender, receiver, amount));
        if (err != null) {
            sendJson(exchange, 400, readStateOnHistoryThread(null, sender.walletId, err));
            return;
        }
        sendJson(exchange, 200, readStateOnHistoryThread("Transfer successful.", sender.walletId, null));
    }

    private void handleBill(HttpExchange exchange) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendJson(exchange, 204, "");
            return;
        }
        Map<String, String> body = parseFlatJson(readBody(exchange));
        WalletEntry entry = wallets.get(trim(body.get("walletId")));
        if (entry == null) {
            sendJson(exchange, 404, errorJson("Selected wallet does not exist."));
            return;
        }
        String category = trim(body.get("category"));
        if (category.isEmpty()) category = "Electricity";
        final String billCat = category;
        double amount = parseDoubleSafe(body.get("amount"));
        String err = runOnProcessingThread(() -> processBill(entry, billCat, amount));
        if (err != null) {
            sendJson(exchange, 400, readStateOnHistoryThread(null, entry.walletId, err));
            return;
        }
        sendJson(exchange, 200, readStateOnHistoryThread(billCat + " bill paid successfully.", entry.walletId, null));
    }

    private void handleStatic(HttpExchange exchange) throws IOException {
        String rawPath = exchange.getRequestURI().getPath();
        if (rawPath == null || rawPath.equals("/")) rawPath = "/index.html";
        if (rawPath.contains("..")) {
            sendText(exchange, 403, "Forbidden");
            return;
        }
        Path file = websiteDir.resolve(rawPath.substring(1)).normalize();
        if (!file.startsWith(websiteDir) || !Files.exists(file) || Files.isDirectory(file)) {
            sendText(exchange, 404, "Not Found");
            return;
        }
        byte[] bytes = Files.readAllBytes(file);
        exchange.getResponseHeaders().set("Content-Type", contentType(file.getFileName().toString()));
        exchange.sendResponseHeaders(200, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private synchronized String buildStateJson(String message, String activeWalletId, String error) {
        StringBuilder sb = new StringBuilder("{");
        if (error != null) sb.append("\"error\":\"").append(esc(error)).append("\",");
        if (message != null) sb.append("\"message\":\"").append(esc(message)).append("\",");
        if (activeWalletId != null) sb.append("\"activeWalletId\":\"").append(esc(activeWalletId)).append("\",");
        sb.append("\"wallets\":[");
        int wi = 0;
        for (WalletEntry e : wallets.values()) {
            if (wi++ > 0) sb.append(",");
            sb.append("{")
              .append("\"walletId\":\"").append(esc(e.walletId)).append("\",")
              .append("\"name\":\"").append(esc(e.user.getName())).append("\",")
              .append("\"mobileNumber\":\"").append(esc(e.user.getMobileNumber())).append("\",")
              .append("\"balance\":").append(String.format(Locale.US, "%.2f", e.wallet.getBalance())).append(",")
              .append("\"transactionCount\":").append(e.transactionCount)
              .append("}");
        }
        sb.append("],\"transactions\":[");
        synchronized (transactions) {
            for (int i = 0; i < transactions.size(); i++) {
                TxRecord tx = transactions.get(i);
                if (i > 0) sb.append(",");
                sb.append("{")
                  .append("\"transactionId\":\"").append(esc(tx.transactionId)).append("\",")
                  .append("\"date\":\"").append(esc(tx.date)).append("\",")
                  .append("\"walletId\":\"").append(esc(tx.walletId)).append("\",")
                  .append("\"description\":\"").append(esc(tx.description)).append("\",")
                  .append("\"type\":\"").append(esc(tx.type.name())).append("\",")
                  .append("\"amount\":").append(String.format(Locale.US, "%.2f", tx.amount)).append(",")
                  .append("\"status\":\"").append(esc(tx.status)).append("\"")
                  .append("}");
            }
        }
        sb.append("]}");
        return sb.toString();
    }

    private static double roundMoney(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private static String errorJson(String msg) {
        return "{\"error\":\"" + esc(msg) + "\"}";
    }

    private static void sendJson(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static void sendText(HttpExchange exchange, int status, String text) throws IOException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=UTF-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String readBody(HttpExchange exchange) throws IOException {
        InputStream is = exchange.getRequestBody();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[1024];
        int n;
        while ((n = is.read(buf)) != -1) out.write(buf, 0, n);
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }

    private static Map<String, String> parseFlatJson(String json) {
        Map<String, String> map = new HashMap<>();
        if (json == null) return map;
        String s = json.trim();
        if (s.startsWith("{")) s = s.substring(1);
        if (s.endsWith("}")) s = s.substring(0, s.length() - 1);
        int i = 0;
        while (i < s.length()) {
            while (i < s.length() && (s.charAt(i) == ' ' || s.charAt(i) == ',' || s.charAt(i) == '\n' || s.charAt(i) == '\r' || s.charAt(i) == '\t')) i++;
            if (i >= s.length() || s.charAt(i) != '"') break;
            int[] end = new int[1];
            String key = readJsonString(s, i, end);
            i = end[0];
            while (i < s.length() && (s.charAt(i) == ' ' || s.charAt(i) == ':')) i++;
            if (i >= s.length()) break;
            if (s.charAt(i) == '"') {
                String val = readJsonString(s, i, end);
                map.put(key, val);
                i = end[0];
            } else {
                int start = i;
                while (i < s.length() && s.charAt(i) != ',' && s.charAt(i) != '}') i++;
                map.put(key, s.substring(start, i).trim());
            }
        }
        return map;
    }

    private static String readJsonString(String s, int start, int[] endPos) {
        StringBuilder sb = new StringBuilder();
        int i = start + 1;
        while (i < s.length()) {
            char c = s.charAt(i);
            if (c == '\\' && i + 1 < s.length()) {
                sb.append(s.charAt(i + 1));
                i += 2;
            } else if (c == '"') {
                endPos[0] = i + 1;
                return sb.toString();
            } else {
                sb.append(c);
                i++;
            }
        }
        endPos[0] = s.length();
        return sb.toString();
    }

    private static String contentType(String name) {
        if (name.endsWith(".html")) return "text/html; charset=UTF-8";
        if (name.endsWith(".css")) return "text/css; charset=UTF-8";
        if (name.endsWith(".js")) return "application/javascript; charset=UTF-8";
        return "application/octet-stream";
    }

    private static String esc(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r");
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }

    private static double parseDoubleSafe(String s) {
        if (s == null || s.trim().isEmpty()) return Double.NaN;
        try {
            return Double.parseDouble(s.trim());
        } catch (NumberFormatException e) {
            return Double.NaN;
        }
    }

    public static void main(String[] args) throws IOException {
        Path webDir = Paths.get("website").toAbsolutePath().normalize();
        new WalletWebServer(webDir).start();
    }
}
