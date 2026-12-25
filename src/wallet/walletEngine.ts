import type { BillCategory, WalletStoreState, WalletTransaction } from '../types';
import { nowTimestamp, roundMoney } from '../data/seed';

/**
 * Module 5 — Mandatory Enum
 */
export enum TransactionType {
  ADD_MONEY = 'ADD_MONEY',
  TRANSFER = 'TRANSFER',
  BILL_PAYMENT = 'BILL_PAYMENT',
}

/**
 * Module 4 — Mandatory Custom Exceptions
 */
export class InsufficientBalanceException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InsufficientBalanceException';
  }
}

export class InvalidAmountException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidAmountException';
  }
}

/**
 * Module 3 — Mandatory Interface
 */
export interface WalletOperations {
  processTransaction(): void;
  showTransactionHistory(): WalletTransaction[];
}

/**
 * Module 3 — Mandatory Inheritance Hierarchy
 */
export class User {
  name: string;
  mobileNumber: string;

  constructor(name: string, mobileNumber: string) {
    this.name = name;
    this.mobileNumber = mobileNumber;
  }
}

export class WalletUser extends User {
  walletId: number;

  constructor(name: string, mobileNumber: string, walletId: number) {
    super(name, mobileNumber);
    this.walletId = walletId;
  }

  getWalletCode(): string {
    return `WALLET${this.walletId}`;
  }
}

/**
 * Module 2, 3, 4 & 5 — Core DigitalWallet class implementing WalletOperations
 */
export class DigitalWallet implements WalletOperations {
  walletId: string;
  walletBalance: number;
  transactionCount: number;
  owner: WalletUser;
  private transactions: WalletTransaction[];
  private pendingAction: (() => void) | null = null;

  constructor(
    walletId: string,
    owner: WalletUser,
    initialBalance: number = 0,
    transactions: WalletTransaction[] = []
  ) {
    this.walletId = walletId;
    this.owner = owner;
    this.walletBalance = roundMoney(initialBalance);
    this.transactions = [...transactions];
    this.transactionCount = this.transactions.length;
  }

  validateTransaction(amount: number): void {
    if (!Number.isFinite(amount) || roundMoney(amount) <= 0) {
      throw new InvalidAmountException(
        'Invalid amount. Amount must be greater than ₹0.00.'
      );
    }
    const requested = roundMoney(amount);
    if (this.walletBalance < requested) {
      throw new InsufficientBalanceException(
        `Insufficient balance in ${this.walletId}. Available: ₹${this.walletBalance.toFixed(2)}.`
      );
    }
  }

  private validateAmountOnly(amount: number): number {
    if (!Number.isFinite(amount) || roundMoney(amount) <= 0) {
      throw new InvalidAmountException(
        'Invalid amount. Amount must be greater than ₹0.00.'
      );
    }
    return roundMoney(amount);
  }

  addMoney(
    amount: number = 0,
    txnId: string = '',
    description: string = 'Added money to wallet'
  ): WalletTransaction {
    const safeAmount = this.validateAmountOnly(amount);
    this.walletBalance = roundMoney(this.walletBalance + safeAmount);
    this.transactionCount = this.transactionCount + 1;
    const tx: WalletTransaction = {
      transactionId: txnId,
      date: nowTimestamp(),
      walletId: this.walletId,
      description,
      type: TransactionType.ADD_MONEY,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    this.transactions.unshift(tx);
    return tx;
  }

  transferMoney(
    receiver?: DigitalWallet,
    amount: number = 0,
    txnId: string = ''
  ): { senderTx: WalletTransaction; receiverTx: WalletTransaction } {
    if (!receiver) {
      throw new InvalidAmountException('Receiver wallet does not exist.');
    }
    if (receiver.walletId === this.walletId) {
      throw new InvalidAmountException('Sender and receiver wallets must be different.');
    }
    this.validateTransaction(amount);
    const safeAmount = roundMoney(amount);
    const ts = nowTimestamp();

    this.walletBalance = roundMoney(this.walletBalance - safeAmount);
    this.transactionCount = this.transactionCount + 1;
    const senderTx: WalletTransaction = {
      transactionId: txnId,
      date: ts,
      walletId: this.walletId,
      description: `Transferred to ${receiver.walletId}`,
      type: TransactionType.TRANSFER,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    this.transactions.unshift(senderTx);

    receiver.walletBalance = roundMoney(receiver.walletBalance + safeAmount);
    receiver.transactionCount = receiver.transactionCount + 1;
    const receiverTx: WalletTransaction = {
      transactionId: txnId,
      date: ts,
      walletId: receiver.walletId,
      description: `Received from ${this.walletId}`,
      type: TransactionType.TRANSFER,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    receiver.transactions.unshift(receiverTx);

    return { senderTx, receiverTx };
  }

  payBill(
    category: BillCategory,
    amount: number,
    txnId: string
  ): WalletTransaction {
    this.validateTransaction(amount);
    const safeAmount = roundMoney(amount);
    this.walletBalance = roundMoney(this.walletBalance - safeAmount);
    this.transactionCount = this.transactionCount + 1;
    const tx: WalletTransaction = {
      transactionId: txnId,
      date: nowTimestamp(),
      walletId: this.walletId,
      description: `${category} bill payment`,
      type: TransactionType.BILL_PAYMENT,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    this.transactions.unshift(tx);
    return tx;
  }

  recordFailedTransaction(
    type: TransactionType,
    amount: number,
    txnId: string,
    description: string
  ): WalletTransaction {
    this.transactionCount = this.transactionCount + 1;
    const tx: WalletTransaction = {
      transactionId: txnId,
      date: nowTimestamp(),
      walletId: this.walletId,
      description,
      type,
      amount: Number.isFinite(amount) ? Math.max(0, roundMoney(amount)) : 0,
      status: 'FAILED',
    };
    this.transactions.unshift(tx);
    return tx;
  }

  displayBalance(): {
    walletId: string;
    name: string;
    balance: number;
    transactionCount: number;
  } {
    return {
      walletId: this.walletId,
      name: this.owner.name,
      balance: this.walletBalance,
      transactionCount: this.transactionCount,
    };
  }

  scheduleTransaction(fn: () => void): void {
    this.pendingAction = fn;
  }

  processTransaction(): void {
    if (this.pendingAction) {
      const action = this.pendingAction;
      this.pendingAction = null;
      action();
    }
  }

  showTransactionHistory(): WalletTransaction[] {
    return [...this.transactions];
  }
}

/**
 * Module 5 — Mandatory Worker / Runnable Equivalents
 */
export class TransactionProcessingThread {
  run(operation: () => void): void {
    operation();
  }
}

export class TransactionHistoryThread {
  run(wallet: WalletOperations): WalletTransaction[] {
    return wallet.showTransactionHistory();
  }
}

/**
 * Module 1 & 2 — Central Coordinator Class
 */
export class WalletSystem {
  private wallets = new Map<string, DigitalWallet>();
  private nextWalletNum: number;
  private nextTxnNum: number;
  private activeWalletId: string;
  private allTransactions: WalletTransaction[];
  private transactionProcessingThread = new TransactionProcessingThread();
  private transactionHistoryThread = new TransactionHistoryThread();

  constructor(state: WalletStoreState) {
    this.nextWalletNum = state.nextWalletNum;
    this.nextTxnNum = state.nextTxnNum;
    this.activeWalletId = state.activeWalletId;
    this.allTransactions = [...state.transactions];

    for (const acc of state.wallets) {
      const numericId = Number(acc.walletId.replace(/\D/g, '')) || 1000;
      const owner = new WalletUser(acc.name, acc.mobileNumber, numericId);
      const txns = state.transactions.filter((t) => t.walletId === acc.walletId);
      this.wallets.set(acc.walletId, new DigitalWallet(acc.walletId, owner, acc.balance, txns));
    }
  }

  showMenu(): string[] {
    return [
      'Create Wallet Account',
      'Add Money',
      'Transfer Money',
      'Pay Bills',
      'Check Wallet Balance',
      'View Transaction History',
    ];
  }

  handleMenuChoice(choice: number): string {
    const items = this.showMenu();
    return items[choice - 1] ?? 'Overview';
  }

  private nextTxnId(): string {
    const id = `TXN${this.nextTxnNum}`;
    this.nextTxnNum += 1;
    return id;
  }

  createWallet(name: string, mobileNumber: string): { state: WalletStoreState; walletId: string } {
    const numericId = this.nextWalletNum;
    const walletId = `WALLET${numericId}`;
    this.nextWalletNum += 1;
    const user = new WalletUser(name.trim(), mobileNumber.trim(), numericId);
    const wallet = new DigitalWallet(walletId, user, 0, []);
    this.wallets.set(walletId, wallet);
    this.activeWalletId = walletId;
    return { state: this.toState(), walletId };
  }

  addMoney(
    walletId: string,
    amount: number
  ): { state: WalletStoreState; error: string | null } {
    const wallet = this.wallets.get(walletId);
    if (!wallet) {
      return { state: this.toState(), error: 'Selected wallet does not exist.' };
    }
    const txnId = this.nextTxnId();
    let error: string | null = null;
    const wo: WalletOperations = wallet;

    this.transactionProcessingThread.run(() => {
      wallet.scheduleTransaction(() => {
        try {
          const tx = wallet.addMoney(amount, txnId);
          this.allTransactions.unshift(tx);
        } catch (err) {
          if (err instanceof InvalidAmountException) {
            const failed = wallet.recordFailedTransaction(
              TransactionType.ADD_MONEY,
              amount,
              txnId,
              'Add money failed: Invalid amount'
            );
            this.allTransactions.unshift(failed);
            error = `InvalidAmountException: ${err.message}`;
          } else {
            error = 'Unable to complete deposit.';
          }
        }
      });
      wo.processTransaction();
    });

    return { state: this.toState(), error };
  }

  validateTransfer(
    senderId: string,
    receiverId: string,
    amount: number
  ): { state: WalletStoreState; error: string | null } {
    const sender = this.wallets.get(senderId);
    const receiver = this.wallets.get(receiverId);
    if (!sender || !receiver) {
      return { state: this.toState(), error: 'Both sender and receiver wallets must exist.' };
    }
    if (senderId === receiverId) {
      return { state: this.toState(), error: 'Sender and receiver wallets must be different.' };
    }
    try {
      sender.validateTransaction(amount);
      return { state: this.toState(), error: null };
    } catch (err) {
      const txnId = this.nextTxnId();
      if (err instanceof InvalidAmountException) {
        const failed = sender.recordFailedTransaction(
          TransactionType.TRANSFER,
          0,
          txnId,
          `Transfer to ${receiverId} failed: Invalid amount`
        );
        this.allTransactions.unshift(failed);
        return { state: this.toState(), error: `InvalidAmountException: ${err.message}` };
      }
      if (err instanceof InsufficientBalanceException) {
        const failed = sender.recordFailedTransaction(
          TransactionType.TRANSFER,
          amount,
          txnId,
          `Transfer to ${receiverId} failed: Insufficient balance`
        );
        this.allTransactions.unshift(failed);
        return { state: this.toState(), error: `InsufficientBalanceException: ${err.message}` };
      }
      return { state: this.toState(), error: 'Unable to validate transfer.' };
    }
  }

  executeTransfer(
    senderId: string,
    receiverId: string,
    amount: number
  ): { state: WalletStoreState; error: string | null } {
    const sender = this.wallets.get(senderId);
    const receiver = this.wallets.get(receiverId);
    if (!sender || !receiver) {
      return { state: this.toState(), error: 'Both sender and receiver wallets must exist.' };
    }
    const txnId = this.nextTxnId();
    let error: string | null = null;

    this.transactionProcessingThread.run(() => {
      try {
        const { senderTx, receiverTx } = sender.transferMoney(receiver, amount, txnId);
        this.allTransactions.unshift(receiverTx);
        this.allTransactions.unshift(senderTx);
      } catch (err) {
        error = err instanceof Error ? err.message : 'Transfer failed.';
      }
    });

    return { state: this.toState(), error };
  }

  validateBill(
    walletId: string,
    category: BillCategory,
    amount: number
  ): { state: WalletStoreState; error: string | null } {
    const wallet = this.wallets.get(walletId);
    if (!wallet) {
      return { state: this.toState(), error: 'Selected wallet does not exist.' };
    }
    try {
      wallet.validateTransaction(amount);
      return { state: this.toState(), error: null };
    } catch (err) {
      const txnId = this.nextTxnId();
      if (err instanceof InvalidAmountException) {
        const failed = wallet.recordFailedTransaction(
          TransactionType.BILL_PAYMENT,
          0,
          txnId,
          `${category} bill failed: Invalid amount`
        );
        this.allTransactions.unshift(failed);
        return { state: this.toState(), error: `InvalidAmountException: ${err.message}` };
      }
      if (err instanceof InsufficientBalanceException) {
        const failed = wallet.recordFailedTransaction(
          TransactionType.BILL_PAYMENT,
          amount,
          txnId,
          `${category} bill failed: Insufficient balance`
        );
        this.allTransactions.unshift(failed);
        return { state: this.toState(), error: `InsufficientBalanceException: ${err.message}` };
      }
      return { state: this.toState(), error: 'Unable to validate bill payment.' };
    }
  }

  executeBill(
    walletId: string,
    category: BillCategory,
    amount: number
  ): { state: WalletStoreState; error: string | null } {
    const wallet = this.wallets.get(walletId);
    if (!wallet) {
      return { state: this.toState(), error: 'Selected wallet does not exist.' };
    }
    const txnId = this.nextTxnId();
    let error: string | null = null;

    this.transactionProcessingThread.run(() => {
      try {
        const tx = wallet.payBill(category, amount, txnId);
        this.allTransactions.unshift(tx);
      } catch (err) {
        error = err instanceof Error ? err.message : 'Bill payment failed.';
      }
    });

    return { state: this.toState(), error };
  }

  getHistory(walletId: string): WalletTransaction[] {
    const wallet = this.wallets.get(walletId);
    if (!wallet) return [];
    return this.transactionHistoryThread.run(wallet);
  }

  toState(): WalletStoreState {
    const wallets = Array.from(this.wallets.values()).map((w) => {
      const info = w.displayBalance();
      return {
        walletId: info.walletId,
        name: info.name,
        mobileNumber: w.owner.mobileNumber,
        balance: info.balance,
      };
    });
    return {
      nextWalletNum: this.nextWalletNum,
      nextTxnNum: this.nextTxnNum,
      activeWalletId: this.activeWalletId,
      wallets,
      transactions: [...this.allTransactions],
    };
  }
}
