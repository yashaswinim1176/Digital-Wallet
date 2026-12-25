import type { BillCategory, WalletStoreState, WalletTransaction } from '../types';
import { nowTimestamp, roundMoney } from '../data/seed';

/**
 * Exact implementation mirrored from uploaded Digital_Wallet_Hackathon_Modules:
 *  - Module 1: WalletSystem (showMenu, handleMenuChoice)
 *  - Module 2: WalletUser, DigitalWallet (addMoney, transferMoney, displayBalance)
 *  - Module 3: User, WalletUser extends User, WalletOperations, DigitalWallet implements WalletOperations
 *  - Module 4: Wallet, WalletValidator (validateTransaction, makePayment), InsufficientBalanceException, InvalidAmountException
 *  - Module 5: TransactionType, WalletData, TransactionProcessingThread, TransactionHistoryThread
 */

export enum TransactionType {
  ADD_MONEY = 'ADD_MONEY',
  TRANSFER = 'TRANSFER',
  BILL_PAYMENT = 'BILL_PAYMENT',
}

export class InsufficientBalanceException extends Error {
  constructor(message: string = 'Insufficient wallet balance.') {
    super(message);
    this.name = 'InsufficientBalanceException';
  }
}

export class InvalidAmountException extends Error {
  constructor(message: string = 'Amount must be greater than zero.') {
    super(message);
    this.name = 'InvalidAmountException';
  }
}

export interface WalletOperations {
  processTransaction(): void;
  showTransactionHistory(): WalletTransaction[];
}

export class User {
  protected name: string;
  protected mobileNumber: string;

  constructor(name: string, mobileNumber: string) {
    this.name = name;
    this.mobileNumber = mobileNumber;
  }

  getName(): string {
    return this.name;
  }

  getMobileNumber(): string {
    return this.mobileNumber;
  }
}

export class WalletUser extends User {
  walletId: string;

  constructor(walletId: string, userName: string, mobileNumber: string) {
    super(userName, mobileNumber);
    this.walletId = walletId;
  }

  getWalletId(): string {
    return this.walletId;
  }

  getUserName(): string {
    return this.name;
  }

  displayUserDetails(): { walletId: string; userName: string; mobileNumber: string } {
    return {
      walletId: this.walletId,
      userName: this.name,
      mobileNumber: this.mobileNumber,
    };
  }
}

export class Wallet {
  private balance: number;

  constructor(balance: number) {
    this.balance = roundMoney(balance);
  }

  getBalance(): number {
    return this.balance;
  }

  debit(amount: number): void {
    this.balance = roundMoney(this.balance - roundMoney(amount));
  }
}

export class WalletValidator {
  private readonly wallet: Wallet;

  constructor(wallet: Wallet) {
    this.wallet = wallet;
  }

  validateTransaction(amount: number): void {
    if (!Number.isFinite(amount) || roundMoney(amount) <= 0) {
      throw new InvalidAmountException('Amount must be greater than zero.');
    }
    if (roundMoney(amount) > this.wallet.getBalance()) {
      throw new InsufficientBalanceException('Insufficient wallet balance.');
    }
  }

  makePayment(amount: number): { ok: boolean; message: string } {
    try {
      this.validateTransaction(amount);
      this.wallet.debit(amount);
      return { ok: true, message: 'Transaction successful.' };
    } catch (e) {
      if (e instanceof InsufficientBalanceException || e instanceof InvalidAmountException) {
        return { ok: false, message: `Transaction failed: ${e.message}` };
      }
      return { ok: false, message: 'Transaction failed.' };
    }
  }
}

export class WalletData {
  walletBalance: number;
  transactionCount: number;
  private history: WalletTransaction[];

  constructor(initialBalance: number = 0, history: WalletTransaction[] = []) {
    this.walletBalance = roundMoney(initialBalance);
    this.history = [...history];
    this.transactionCount = this.history.length;
  }

  process(type: TransactionType, amount: number, tx: WalletTransaction): void {
    if (tx.status === 'SUCCESS') {
      if (type === TransactionType.ADD_MONEY) {
        this.walletBalance = roundMoney(this.walletBalance + roundMoney(amount));
      } else {
        this.walletBalance = roundMoney(this.walletBalance - roundMoney(amount));
      }
    }
    this.transactionCount = this.transactionCount + 1;
    this.history.unshift(tx);
  }

  displayHistory(): WalletTransaction[] {
    return [...this.history];
  }

  displaySummary(): { walletBalance: number; transactionCount: number } {
    return { walletBalance: this.walletBalance, transactionCount: this.transactionCount };
  }
}

export class DigitalWallet implements WalletOperations {
  walletId: string;
  walletBalance: number;
  owner: WalletUser;
  walletModel: Wallet;
  validator: WalletValidator;
  walletData: WalletData;
  private pendingAction: (() => void) | null = null;

  constructor(
    walletId: string,
    owner: WalletUser,
    initialBalance: number = 0,
    transactions: WalletTransaction[] = []
  ) {
    this.walletId = walletId;
    this.owner = owner;
    this.walletModel = new Wallet(initialBalance);
    this.validator = new WalletValidator(this.walletModel);
    this.walletBalance = this.walletModel.getBalance();
    this.walletData = new WalletData(this.walletBalance, transactions);
  }

  private syncBalance(): void {
    this.walletBalance = this.walletModel.getBalance();
    this.walletData.walletBalance = this.walletBalance;
  }

  addMoney(amount: number, txnId: string, description: string = 'Added money to wallet'): WalletTransaction {
    if (!Number.isFinite(amount) || roundMoney(amount) <= 0) {
      throw new InvalidAmountException('Amount must be greater than zero.');
    }
    const safeAmount = roundMoney(amount);
    this.walletModel = new Wallet(roundMoney(this.walletModel.getBalance() + safeAmount));
    this.validator = new WalletValidator(this.walletModel);
    const tx: WalletTransaction = {
      transactionId: txnId,
      date: nowTimestamp(),
      walletId: this.walletId,
      description,
      type: TransactionType.ADD_MONEY,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    this.walletData.process(TransactionType.ADD_MONEY, safeAmount, tx);
    this.syncBalance();
    return tx;
  }

  transferMoney(
    receiver: DigitalWallet,
    amount: number,
    txnId: string
  ): { senderTx: WalletTransaction; receiverTx: WalletTransaction } {
    if (!receiver) {
      throw new InvalidAmountException('Receiver wallet not found.');
    }
    if (receiver.walletId === this.walletId) {
      throw new InvalidAmountException('Sender and receiver wallets must be different.');
    }
    this.validator.validateTransaction(amount);
    const safeAmount = roundMoney(amount);
    const ts = nowTimestamp();

    this.walletModel.debit(safeAmount);
    const senderTx: WalletTransaction = {
      transactionId: txnId,
      date: ts,
      walletId: this.walletId,
      description: `Transferred to ${receiver.walletId}`,
      type: TransactionType.TRANSFER,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    this.walletData.process(TransactionType.TRANSFER, safeAmount, senderTx);
    this.syncBalance();

    receiver.walletModel = new Wallet(roundMoney(receiver.walletModel.getBalance() + safeAmount));
    receiver.validator = new WalletValidator(receiver.walletModel);
    const receiverTx: WalletTransaction = {
      transactionId: txnId,
      date: ts,
      walletId: receiver.walletId,
      description: `Received from ${this.walletId}`,
      type: TransactionType.TRANSFER,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    receiver.walletData.process(TransactionType.ADD_MONEY, safeAmount, receiverTx);
    receiver.syncBalance();

    return { senderTx, receiverTx };
  }

  payBill(category: BillCategory, amount: number, txnId: string): WalletTransaction {
    const result = this.validator.makePayment(amount);
    if (!result.ok) {
      if (!Number.isFinite(amount) || roundMoney(amount) <= 0) {
        throw new InvalidAmountException('Amount must be greater than zero.');
      }
      throw new InsufficientBalanceException('Insufficient wallet balance.');
    }
    const safeAmount = roundMoney(amount);
    const tx: WalletTransaction = {
      transactionId: txnId,
      date: nowTimestamp(),
      walletId: this.walletId,
      description: `${category} bill payment`,
      type: TransactionType.BILL_PAYMENT,
      amount: safeAmount,
      status: 'SUCCESS',
    };
    this.walletData.process(TransactionType.BILL_PAYMENT, safeAmount, tx);
    this.syncBalance();
    return tx;
  }

  recordFailed(
    type: TransactionType,
    amount: number,
    txnId: string,
    description: string
  ): WalletTransaction {
    const tx: WalletTransaction = {
      transactionId: txnId,
      date: nowTimestamp(),
      walletId: this.walletId,
      description,
      type,
      amount: Number.isFinite(amount) ? Math.max(0, roundMoney(amount)) : 0,
      status: 'FAILED',
    };
    this.walletData.process(type, tx.amount, tx);
    return tx;
  }

  displayBalance(): {
    walletId: string;
    name: string;
    balance: number;
    transactionCount: number;
  } {
    const summary = this.walletData.displaySummary();
    return {
      walletId: this.walletId,
      name: this.owner.getUserName(),
      balance: this.walletModel.getBalance(),
      transactionCount: summary.transactionCount,
    };
  }

  scheduleTransaction(fn: () => void): void {
    this.pendingAction = fn;
  }

  processTransaction(): void {
    if (this.pendingAction) {
      const fn = this.pendingAction;
      this.pendingAction = null;
      fn();
    }
  }

  showTransactionHistory(): WalletTransaction[] {
    return this.walletData.displayHistory();
  }
}

export class TransactionProcessingThread {
  run(work: () => void): void {
    work();
  }
}

export class TransactionHistoryThread {
  run(wallet: WalletOperations): WalletTransaction[] {
    return wallet.showTransactionHistory();
  }
}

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
      const owner = new WalletUser(acc.walletId, acc.name, acc.mobileNumber);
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
      'Exit',
    ];
  }

  handleMenuChoice(choice: number): string {
    return this.showMenu()[choice - 1] ?? 'Invalid menu choice. Please select 1 to 7.';
  }

  private nextTxnId(): string {
    const id = `TXN${this.nextTxnNum}`;
    this.nextTxnNum += 1;
    return id;
  }

  createWallet(name: string, mobileNumber: string): { state: WalletStoreState; walletId: string } {
    const walletId = `WALLET${this.nextWalletNum}`;
    this.nextWalletNum += 1;
    const owner = new WalletUser(walletId, name.trim(), mobileNumber.trim());
    const wallet = new DigitalWallet(walletId, owner, 0, []);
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
          const msg = err instanceof Error ? err.message : 'Amount must be greater than zero.';
          const failed = wallet.recordFailed(
            TransactionType.ADD_MONEY,
            0,
            txnId,
            `Add money failed: ${msg}`
          );
          this.allTransactions.unshift(failed);
          error = `InvalidAmountException: ${msg}`;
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
      return { state: this.toState(), error: 'Receiver wallet not found.' };
    }
    if (senderId === receiverId) {
      return { state: this.toState(), error: 'Sender and receiver wallets must be different.' };
    }
    try {
      sender.validator.validateTransaction(amount);
      return { state: this.toState(), error: null };
    } catch (err) {
      const txnId = this.nextTxnId();
      const excName = err instanceof Error ? err.name : 'TransactionException';
      const msg = err instanceof Error ? err.message : 'Transaction failed.';
      const failed = sender.recordFailed(
        TransactionType.TRANSFER,
        err instanceof InvalidAmountException ? 0 : amount,
        txnId,
        `Transfer to ${receiverId} failed: ${msg}`
      );
      this.allTransactions.unshift(failed);
      return { state: this.toState(), error: `${excName}: ${msg}` };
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
      return { state: this.toState(), error: 'Receiver wallet not found.' };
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
      wallet.validator.validateTransaction(amount);
      return { state: this.toState(), error: null };
    } catch (err) {
      const txnId = this.nextTxnId();
      const excName = err instanceof Error ? err.name : 'TransactionException';
      const msg = err instanceof Error ? err.message : 'Transaction failed.';
      const failed = wallet.recordFailed(
        TransactionType.BILL_PAYMENT,
        err instanceof InvalidAmountException ? 0 : amount,
        txnId,
        `${category} bill failed: ${msg}`
      );
      this.allTransactions.unshift(failed);
      return { state: this.toState(), error: `${excName}: ${msg}` };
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
        mobileNumber: w.owner.getMobileNumber(),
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
