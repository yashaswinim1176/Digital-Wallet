(function () {
  "use strict";

  const STORAGE_KEY = "dwa_companion_state_v1";
  let javaBackendActive = false;

  const TransactionType = Object.freeze({
    ADD_MONEY: "ADD_MONEY",
    TRANSFER: "TRANSFER",
    BILL_PAYMENT: "BILL_PAYMENT"
  });

  const DEFAULT_STATE = {
    nextWalletNum: 1003,
    nextTxnNum: 1006,
    activeWalletId: "WALLET1001",
    wallets: [
      { walletId: "WALLET1001", name: "Aarav Sharma", mobileNumber: "9876543210", balance: 2650.0 },
      { walletId: "WALLET1002", name: "Meera Kulkarni", mobileNumber: "9845012345", balance: 1300.0 }
    ],
    transactions: [
      { transactionId: "TXN1004", date: "2026-03-13 10:05:12", walletId: "WALLET1002", description: "Added money to wallet", type: TransactionType.ADD_MONEY, amount: 800.0, status: "SUCCESS" },
      { transactionId: "TXN1003", date: "2026-03-12 18:22:41", walletId: "WALLET1001", description: "Electricity bill payment", type: TransactionType.BILL_PAYMENT, amount: 350.0, status: "SUCCESS" },
      { transactionId: "TXN1002", date: "2026-03-11 14:40:05", walletId: "WALLET1001", description: "Transferred to WALLET1002", type: TransactionType.TRANSFER, amount: 500.0, status: "SUCCESS" },
      { transactionId: "TXN1002", date: "2026-03-11 14:40:05", walletId: "WALLET1002", description: "Received from WALLET1001", type: TransactionType.TRANSFER, amount: 500.0, status: "SUCCESS" },
      { transactionId: "TXN1001", date: "2026-03-10 09:15:20", walletId: "WALLET1001", description: "Initial wallet deposit", type: TransactionType.ADD_MONEY, amount: 3500.0, status: "SUCCESS" }
    ]
  };

  let state = loadLocalState();
  let currentFilter = "ALL";
  let selectedBillCategory = "Electricity";
  let pendingConfirmAction = null;

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.wallets) && parsed.wallets.length > 0) {
          return parsed;
        }
      }
    } catch (_err) {
      // Fallback to default seed data
    }
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function saveLocalState() {
    if (javaBackendActive) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  function applyServerState(payload) {
    if (!payload || !Array.isArray(payload.wallets)) return;
    state.wallets = payload.wallets;
    state.transactions = Array.isArray(payload.transactions) ? payload.transactions : [];
    if (payload.activeWalletId && state.wallets.some((w) => w.walletId === payload.activeWalletId)) {
      state.activeWalletId = payload.activeWalletId;
    } else if (!state.wallets.some((w) => w.walletId === state.activeWalletId) && state.wallets.length > 0) {
      state.activeWalletId = state.wallets[0].walletId;
    }
  }

  async function tryConnectJavaBackend() {
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch("/api/state");
      if (!res.ok) return;
      const data = await res.json();
      if (data && Array.isArray(data.wallets)) {
        javaBackendActive = true;
        applyServerState(data);
        renderAll();
      }
    } catch (_err) {
      javaBackendActive = false;
    }
  }

  async function postJava(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (Array.isArray(data.wallets)) {
      applyServerState(data);
      renderAll();
    }
    return { ok: res.ok, data: data };
  }

  function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function formatINR(value) {
    return "₹" + roundMoney(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function nowTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getFullYear() + "-" +
      pad(d.getMonth() + 1) + "-" +
      pad(d.getDate()) + " " +
      pad(d.getHours()) + ":" +
      pad(d.getMinutes()) + ":" +
      pad(d.getSeconds())
    );
  }

  function getActiveWallet() {
    return state.wallets.find((w) => w.walletId === state.activeWalletId) || state.wallets[0];
  }

  function getWallet(id) {
    return state.wallets.find((w) => w.walletId === id) || null;
  }

  function generateTxnId() {
    const id = "TXN" + state.nextTxnNum;
    state.nextTxnNum += 1;
    return id;
  }

  function showToast(message, kind) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast " + (kind || "");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3600);
  }

  function setMessage(elId, message) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!message) {
      el.textContent = "";
      el.classList.add("hidden");
    } else {
      el.textContent = message;
      el.classList.remove("hidden");
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTypeLabel(type) {
    if (type === TransactionType.ADD_MONEY) return "Add Money";
    if (type === TransactionType.TRANSFER) return "Transfer";
    if (type === TransactionType.BILL_PAYMENT) return "Bill Payment";
    return type;
  }

  function openModal(modalId) {
    populateWalletSelects();
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("hidden");
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add("hidden");
    if (modalId === "createWalletModal") setMessage("createWalletError", "");
    if (modalId === "addMoneyModal") setMessage("addMoneyError", "");
    if (modalId === "transferModal") setMessage("transferError", "");
  }

  function requestConfirmation(title, summaryText, onConfirm) {
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmSummary").textContent = summaryText;
    pendingConfirmAction = onConfirm;
    document.getElementById("confirmModal").classList.remove("hidden");
  }

  function closeConfirmModal() {
    pendingConfirmAction = null;
    document.getElementById("confirmModal").classList.add("hidden");
  }

  function switchView(viewName) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById("view-" + viewName);
    if (target) target.classList.add("active");

    document.querySelectorAll(".nav-link").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    const headingMap = {
      dashboard: "Overview",
      wallets: "Wallets",
      bills: "Pay Bills",
      history: "Transactions"
    };
    document.getElementById("pageHeading").textContent = headingMap[viewName] || "Overview";
    closeMobileSidebar();
    renderAll();
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarOverlay").classList.remove("open");
    document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  }

  function populateWalletSelects() {
    ["activeWalletSelect", "addWalletId", "senderWalletId", "receiverWalletId", "billWalletId"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const previous = el.value;
      el.innerHTML = "";
      state.wallets.forEach((w) => {
        const opt = document.createElement("option");
        opt.value = w.walletId;
        opt.textContent = id === "activeWalletSelect"
          ? w.walletId
          : w.walletId + " — " + w.name + " (" + formatINR(w.balance) + ")";
        el.appendChild(opt);
      });
      if (id === "activeWalletSelect") {
        el.value = state.activeWalletId;
      } else if (id === "receiverWalletId") {
        const fallback = state.wallets.find((w) => w.walletId !== state.activeWalletId);
        el.value = state.wallets.some((w) => w.walletId === previous)
          ? previous
          : (fallback ? fallback.walletId : state.activeWalletId);
      } else {
        el.value = state.wallets.some((w) => w.walletId === previous)
          ? previous
          : state.activeWalletId;
      }
    });
  }

  function renderTransactionRow(tx) {
    const statusClass = tx.status === "SUCCESS" ? "status-success" : "status-failed";
    const statusLabel = tx.status === "SUCCESS" ? "Success" : "Failed";
    return (
      "<tr>" +
        "<td class=\"mono\">" + escapeHtml(tx.transactionId) + "</td>" +
        "<td class=\"mono\">" + escapeHtml(tx.date) + "</td>" +
        "<td>" + escapeHtml(tx.description) + "</td>" +
        "<td>" + escapeHtml(formatTypeLabel(tx.type)) + "</td>" +
        "<td class=\"num\">" + formatINR(tx.amount) + "</td>" +
        "<td><span class=\"" + statusClass + "\">" + statusLabel + "</span></td>" +
      "</tr>"
    );
  }

  function renderDashboard() {
    const wallet = getActiveWallet();
    if (!wallet) return;
    const walletTxns = state.transactions.filter((t) => t.walletId === wallet.walletId);

    document.getElementById("heroUserName").textContent = wallet.name;
    document.getElementById("heroWalletId").textContent = wallet.walletId;
    document.getElementById("heroMobile").textContent = "+91 " + wallet.mobileNumber;

    const totalAdded = walletTxns
      .filter((t) => t.type === TransactionType.ADD_MONEY && t.status === "SUCCESS")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalTransferred = walletTxns
      .filter((t) => t.type === TransactionType.TRANSFER && t.status === "SUCCESS" && t.description.startsWith("Transferred to"))
      .reduce((sum, t) => sum + t.amount, 0);

    document.getElementById("metricBalance").textContent = formatINR(wallet.balance);
    document.getElementById("metricBalanceSub").textContent = wallet.walletId;
    document.getElementById("metricCount").textContent = String(walletTxns.length);
    document.getElementById("metricAdded").textContent = formatINR(totalAdded);
    document.getElementById("metricTransferred").textContent = formatINR(totalTransferred);

    const recent = walletTxns.slice(0, 6);
    const tbody = document.getElementById("recentTransactionsBody");
    const emptyEl = document.getElementById("recentEmpty");
    if (recent.length === 0) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = recent.map(renderTransactionRow).join("");
    }
  }

  function renderWallets() {
    const grid = document.getElementById("walletsGrid");
    grid.innerHTML = state.wallets.map((w) => {
      const count = state.transactions.filter((t) => t.walletId === w.walletId).length;
      const isSelected = w.walletId === state.activeWalletId;
      return (
        "<article class=\"wallet-card" + (isSelected ? " selected" : "") + "\">" +
          "<div class=\"wallet-card-top\">" +
            "<div>" +
              "<h3 class=\"wallet-card-name\">" + escapeHtml(w.name) + "</h3>" +
              "<div class=\"wallet-card-meta mono\">" + escapeHtml(w.walletId) + " · +91 " + escapeHtml(w.mobileNumber) + "</div>" +
            "</div>" +
          "</div>" +
          "<div class=\"wallet-card-balance mono\">" + formatINR(w.balance) + "</div>" +
          "<div class=\"wallet-card-footer\">" +
            "<span>" + count + " transaction" + (count === 1 ? "" : "s") + "</span>" +
            "<button type=\"button\" class=\"btn " + (isSelected ? "btn-primary" : "btn-secondary") + "\" data-select-wallet=\"" + escapeHtml(w.walletId) + "\">" +
              (isSelected ? "Active" : "Switch") +
            "</button>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    grid.querySelectorAll("[data-select-wallet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeWalletId = btn.dataset.selectWallet;
        saveLocalState();
        renderAll();
        showToast("Switched active wallet to " + state.activeWalletId, "success");
      });
    });
  }

  function renderHistory() {
    const wallet = getActiveWallet();
    if (!wallet) return;
    const query = (document.getElementById("historySearch").value || "").trim().toLowerCase();

    const filtered = state.transactions.filter((tx) => {
      if (tx.walletId !== wallet.walletId) return false;
      if (currentFilter === TransactionType.ADD_MONEY && tx.type !== TransactionType.ADD_MONEY) return false;
      if (currentFilter === TransactionType.TRANSFER && tx.type !== TransactionType.TRANSFER) return false;
      if (currentFilter === TransactionType.BILL_PAYMENT && tx.type !== TransactionType.BILL_PAYMENT) return false;
      if (currentFilter === "SUCCESS" && tx.status !== "SUCCESS") return false;
      if (currentFilter === "FAILED" && tx.status !== "FAILED") return false;
      if (query) {
        const hay = (tx.transactionId + " " + tx.description + " " + tx.type).toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const tbody = document.getElementById("fullHistoryBody");
    const emptyEl = document.getElementById("historyEmpty");
    if (filtered.length === 0) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = filtered.map(renderTransactionRow).join("");
    }
  }

  function renderAll() {
    populateWalletSelects();
    renderDashboard();
    renderWallets();
    renderHistory();
  }

  async function handleCreateWalletSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("newUserName").value.trim();
    const mobile = document.getElementById("newMobile").value.trim();
    if (!name) {
      setMessage("createWalletError", "Please enter a user name.");
      return;
    }
    if (!/^\d{10}$/.test(mobile)) {
      setMessage("createWalletError", "Please enter a valid 10-digit mobile number.");
      return;
    }

    if (javaBackendActive) {
      const result = await postJava("/api/wallets", { name: name, mobileNumber: mobile });
      if (!result.ok) {
        setMessage("createWalletError", result.data.error || "Unable to create wallet.");
        return;
      }
      document.getElementById("createWalletForm").reset();
      closeModal("createWalletModal");
      showToast(result.data.message || "Wallet created.", "success");
      return;
    }

    const walletId = "WALLET" + state.nextWalletNum;
    state.nextWalletNum += 1;
    state.wallets.push({ walletId: walletId, name: name, mobileNumber: mobile, balance: 0.0 });
    state.activeWalletId = walletId;
    saveLocalState();
    document.getElementById("createWalletForm").reset();
    closeModal("createWalletModal");
    renderAll();
    showToast("Wallet created: " + walletId + " (" + name + ")", "success");
  }

  async function handleAddMoneySubmit(e) {
    e.preventDefault();
    const walletId = document.getElementById("addWalletId").value;
    const rawAmount = parseFloat(document.getElementById("addAmount").value);

    if (javaBackendActive) {
      const result = await postJava("/api/add", { walletId: walletId, amount: isNaN(rawAmount) ? 0 : rawAmount });
      if (!result.ok) {
        setMessage("addMoneyError", result.data.error || "Invalid amount.");
        showToast("Deposit failed.", "error");
        return;
      }
      document.getElementById("addMoneyForm").reset();
      closeModal("addMoneyModal");
      showToast(result.data.message || "Money added.", "success");
      return;
    }

    const wallet = getWallet(walletId);
    if (!wallet) {
      setMessage("addMoneyError", "Selected wallet does not exist.");
      return;
    }
    if (!Number.isFinite(rawAmount) || roundMoney(rawAmount) <= 0) {
      state.transactions.unshift({
        transactionId: generateTxnId(),
        date: nowTimestamp(),
        walletId: walletId,
        description: "Add money failed: Invalid amount",
        type: TransactionType.ADD_MONEY,
        amount: 0,
        status: "FAILED"
      });
      saveLocalState();
      renderAll();
      setMessage("addMoneyError", "InvalidAmountException: Amount must be greater than ₹0.00.");
      showToast("Deposit failed.", "error");
      return;
    }
    const amount = roundMoney(rawAmount);
    wallet.balance = roundMoney(wallet.balance + amount);
    state.transactions.unshift({
      transactionId: generateTxnId(),
      date: nowTimestamp(),
      walletId: walletId,
      description: "Added money to wallet",
      type: TransactionType.ADD_MONEY,
      amount: amount,
      status: "SUCCESS"
    });
    saveLocalState();
    document.getElementById("addMoneyForm").reset();
    closeModal("addMoneyModal");
    renderAll();
    showToast("Added " + formatINR(amount) + " to " + walletId, "success");
  }

  function handleTransferSubmit(e) {
    e.preventDefault();
    const senderId = document.getElementById("senderWalletId").value;
    const receiverId = document.getElementById("receiverWalletId").value;
    const rawAmount = parseFloat(document.getElementById("transferAmount").value);

    const sender = getWallet(senderId);
    const receiver = getWallet(receiverId);
    if (!sender || !receiver) {
      setMessage("transferError", "Both sender and receiver wallets must exist.");
      return;
    }
    if (senderId === receiverId) {
      setMessage("transferError", "Sender and receiver wallets must be different.");
      return;
    }
    if (!javaBackendActive) {
      if (!Number.isFinite(rawAmount) || roundMoney(rawAmount) <= 0) {
        state.transactions.unshift({
          transactionId: generateTxnId(),
          date: nowTimestamp(),
          walletId: senderId,
          description: "Transfer to " + receiverId + " failed: Invalid amount",
          type: TransactionType.TRANSFER,
          amount: 0,
          status: "FAILED"
        });
        saveLocalState();
        renderAll();
        setMessage("transferError", "InvalidAmountException: Amount must be greater than ₹0.00.");
        return;
      }
      if (sender.balance < roundMoney(rawAmount)) {
        state.transactions.unshift({
          transactionId: generateTxnId(),
          date: nowTimestamp(),
          walletId: senderId,
          description: "Transfer to " + receiverId + " failed: Insufficient balance",
          type: TransactionType.TRANSFER,
          amount: roundMoney(rawAmount),
          status: "FAILED"
        });
        saveLocalState();
        renderAll();
        setMessage("transferError", "InsufficientBalanceException: Available balance is " + formatINR(sender.balance) + ".");
        showToast("Transfer failed.", "error");
        return;
      }
    }

    const amount = Number.isFinite(rawAmount) ? roundMoney(rawAmount) : 0;
    closeModal("transferModal");
    requestConfirmation(
      "Confirm Transfer",
      "Transfer " + formatINR(amount) + " from " + senderId + " (" + sender.name + ") to " + receiverId + " (" + receiver.name + ")?",
      async function () {
        if (javaBackendActive) {
          const result = await postJava("/api/transfer", { senderId: senderId, receiverId: receiverId, amount: amount });
          if (!result.ok) {
            showToast(result.data.error || "Transfer failed.", "error");
            return;
          }
          document.getElementById("transferForm").reset();
          showToast(result.data.message || "Transfer complete.", "success");
          return;
        }
        sender.balance = roundMoney(sender.balance - amount);
        receiver.balance = roundMoney(receiver.balance + amount);
        const txnId = generateTxnId();
        const ts = nowTimestamp();
        state.transactions.unshift({ transactionId: txnId, date: ts, walletId: receiverId, description: "Received from " + senderId, type: TransactionType.TRANSFER, amount: amount, status: "SUCCESS" });
        state.transactions.unshift({ transactionId: txnId, date: ts, walletId: senderId, description: "Transferred to " + receiverId, type: TransactionType.TRANSFER, amount: amount, status: "SUCCESS" });
        saveLocalState();
        document.getElementById("transferForm").reset();
        renderAll();
        showToast("Transferred " + formatINR(amount) + " to " + receiverId, "success");
      }
    );
  }

  function handleBillSubmit(e) {
    e.preventDefault();
    setMessage("billError", "");
    setMessage("billSuccess", "");

    const walletId = document.getElementById("billWalletId").value;
    const rawAmount = parseFloat(document.getElementById("billAmount").value);
    const wallet = getWallet(walletId);
    if (!wallet) {
      setMessage("billError", "Selected wallet does not exist.");
      return;
    }

    if (!javaBackendActive) {
      if (!Number.isFinite(rawAmount) || roundMoney(rawAmount) <= 0) {
        state.transactions.unshift({
          transactionId: generateTxnId(),
          date: nowTimestamp(),
          walletId: walletId,
          description: selectedBillCategory + " bill failed: Invalid amount",
          type: TransactionType.BILL_PAYMENT,
          amount: 0,
          status: "FAILED"
        });
        saveLocalState();
        renderAll();
        setMessage("billError", "InvalidAmountException: Amount must be greater than ₹0.00.");
        return;
      }
      if (wallet.balance < roundMoney(rawAmount)) {
        state.transactions.unshift({
          transactionId: generateTxnId(),
          date: nowTimestamp(),
          walletId: walletId,
          description: selectedBillCategory + " bill failed: Insufficient balance",
          type: TransactionType.BILL_PAYMENT,
          amount: roundMoney(rawAmount),
          status: "FAILED"
        });
        saveLocalState();
        renderAll();
        setMessage("billError", "InsufficientBalanceException: Available balance is " + formatINR(wallet.balance) + ".");
        showToast("Bill payment failed.", "error");
        return;
      }
    }

    const amount = Number.isFinite(rawAmount) ? roundMoney(rawAmount) : 0;
    requestConfirmation(
      "Confirm Bill Payment",
      "Pay " + formatINR(amount) + " for " + selectedBillCategory + " from " + walletId + "?",
      async function () {
        if (javaBackendActive) {
          const result = await postJava("/api/bill", { walletId: walletId, category: selectedBillCategory, amount: amount });
          if (!result.ok) {
            setMessage("billError", result.data.error || "Bill payment failed.");
            showToast("Bill payment failed.", "error");
            return;
          }
          document.getElementById("billAmount").value = "";
          setMessage("billSuccess", result.data.message || "Bill paid successfully.");
          showToast(result.data.message || "Bill paid.", "success");
          return;
        }
        wallet.balance = roundMoney(wallet.balance - amount);
        state.transactions.unshift({
          transactionId: generateTxnId(),
          date: nowTimestamp(),
          walletId: walletId,
          description: selectedBillCategory + " bill payment",
          type: TransactionType.BILL_PAYMENT,
          amount: amount,
          status: "SUCCESS"
        });
        saveLocalState();
        document.getElementById("billAmount").value = "";
        setMessage("billSuccess", selectedBillCategory + " bill of " + formatINR(amount) + " paid successfully.");
        renderAll();
        showToast("Paid " + selectedBillCategory + " bill (" + formatINR(amount) + ")", "success");
      }
    );
  }

  function exportCsv() {
    const wallet = getActiveWallet();
    if (!wallet) return;
    const rows = state.transactions.filter((t) => t.walletId === wallet.walletId);
    if (rows.length === 0) {
      showToast("No transactions to export.", "error");
      return;
    }
    const lines = ["Transaction ID,Date,Description,Type,Amount,Status"];
    rows.forEach((t) => {
      lines.push([
        t.transactionId,
        "\"" + t.date + "\"",
        "\"" + t.description.replace(/"/g, "\"\"") + "\"",
        t.type,
        t.amount.toFixed(2),
        t.status
      ].join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = wallet.walletId + "_transactions.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Exported " + rows.length + " transactions to CSV.", "success");
  }

  function bindEvents() {
    document.querySelectorAll(".nav-link").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    document.querySelectorAll("[data-navigate]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.navigate));
    });
    document.querySelectorAll("[data-open-modal]").forEach((btn) => {
      btn.addEventListener("click", () => openModal(btn.dataset.openModal));
    });
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.getElementById("openCreateWalletBtn").addEventListener("click", () => openModal("createWalletModal"));
    document.getElementById("walletsCreateBtn").addEventListener("click", () => openModal("createWalletModal"));
    document.getElementById("activeWalletSelect").addEventListener("change", (e) => {
      state.activeWalletId = e.target.value;
      saveLocalState();
      renderAll();
    });

    document.getElementById("menuToggle").addEventListener("click", () => {
      const sidebar = document.getElementById("sidebar");
      const open = sidebar.classList.toggle("open");
      document.getElementById("sidebarOverlay").classList.toggle("open", open);
      document.getElementById("menuToggle").setAttribute("aria-expanded", String(open));
    });
    document.getElementById("sidebarOverlay").addEventListener("click", closeMobileSidebar);

    document.querySelectorAll(".category-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedBillCategory = btn.dataset.category;
        document.querySelectorAll(".category-btn").forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("active", isActive);
          b.setAttribute("aria-checked", String(isActive));
        });
      });
    });

    document.querySelectorAll("[data-bill-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("billAmount").value = btn.dataset.billPreset;
      });
    });

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter;
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === btn));
        renderHistory();
      });
    });

    document.getElementById("historySearch").addEventListener("input", renderHistory);
    document.getElementById("resetFilterBtn").addEventListener("click", () => {
      currentFilter = "ALL";
      document.getElementById("historySearch").value = "";
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b.dataset.filter === "ALL"));
      renderHistory();
    });

    document.getElementById("createWalletForm").addEventListener("submit", handleCreateWalletSubmit);
    document.getElementById("addMoneyForm").addEventListener("submit", handleAddMoneySubmit);
    document.getElementById("transferForm").addEventListener("submit", handleTransferSubmit);
    document.getElementById("billForm").addEventListener("submit", handleBillSubmit);
    document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);

    document.getElementById("confirmAcceptBtn").addEventListener("click", () => {
      const fn = pendingConfirmAction;
      closeConfirmModal();
      if (typeof fn === "function") fn();
    });
    document.getElementById("confirmCancelBtn").addEventListener("click", closeConfirmModal);
    document.getElementById("confirmCancelX").addEventListener("click", closeConfirmModal);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        ["createWalletModal", "addMoneyModal", "transferModal"].forEach(closeModal);
        closeConfirmModal();
      }
    });
  }

  bindEvents();
  renderAll();
  tryConnectJavaBackend();
})();
