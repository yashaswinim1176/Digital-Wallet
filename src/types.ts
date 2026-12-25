export type TransactionType = 'ADD_MONEY' | 'TRANSFER' | 'BILL_PAYMENT';
export type TransactionStatus = 'SUCCESS' | 'FAILED';
export type BillCategory = 'Electricity' | 'Water' | 'Mobile' | 'Internet';
export type AppView = 'dashboard' | 'wallets' | 'bills' | 'history';
export type HistoryFilter = 'ALL' | 'ADD_MONEY' | 'TRANSFER' | 'BILL_PAYMENT' | 'SUCCESS' | 'FAILED';

export interface WalletAccount {
  walletId: string;
  name: string;
  mobileNumber: string;
  balance: number;
}

export interface WalletTransaction {
  transactionId: string;
  date: string;
  walletId: string;
  description: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
}

export interface WalletStoreState {
  nextWalletNum: number;
  nextTxnNum: number;
  activeWalletId: string;
  wallets: WalletAccount[];
  transactions: WalletTransaction[];
}
