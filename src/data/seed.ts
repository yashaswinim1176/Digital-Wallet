import type { WalletStoreState } from '../types';

export const STORAGE_KEY = 'dwa_preview_state_v1';

export const INITIAL_STATE: WalletStoreState = {
  nextWalletNum: 1003,
  nextTxnNum: 1006,
  activeWalletId: 'WALLET1001',
  wallets: [
    {
      walletId: 'WALLET1001',
      name: 'Aarav Sharma',
      mobileNumber: '9876543210',
      balance: 2650.0,
    },
    {
      walletId: 'WALLET1002',
      name: 'Meera Kulkarni',
      mobileNumber: '9845012345',
      balance: 1300.0,
    },
  ],
  transactions: [
    {
      transactionId: 'TXN1005',
      date: '2026-03-13 16:48:33',
      walletId: 'WALLET1001',
      description: 'Transfer to WALLET1002 failed: Insufficient balance',
      type: 'TRANSFER',
      amount: 9000.0,
      status: 'FAILED',
    },
    {
      transactionId: 'TXN1004',
      date: '2026-03-13 10:05:12',
      walletId: 'WALLET1002',
      description: 'Added money to wallet',
      type: 'ADD_MONEY',
      amount: 800.0,
      status: 'SUCCESS',
    },
    {
      transactionId: 'TXN1003',
      date: '2026-03-12 18:22:41',
      walletId: 'WALLET1001',
      description: 'Electricity bill payment',
      type: 'BILL_PAYMENT',
      amount: 350.0,
      status: 'SUCCESS',
    },
    {
      transactionId: 'TXN1002',
      date: '2026-03-11 14:40:05',
      walletId: 'WALLET1001',
      description: 'Transferred to WALLET1002',
      type: 'TRANSFER',
      amount: 500.0,
      status: 'SUCCESS',
    },
    {
      transactionId: 'TXN1002',
      date: '2026-03-11 14:40:05',
      walletId: 'WALLET1002',
      description: 'Received from WALLET1001',
      type: 'TRANSFER',
      amount: 500.0,
      status: 'SUCCESS',
    },
    {
      transactionId: 'TXN1001',
      date: '2026-03-10 09:15:20',
      walletId: 'WALLET1001',
      description: 'Initial wallet deposit',
      type: 'ADD_MONEY',
      amount: 3500.0,
      status: 'SUCCESS',
    },
  ],
};

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(value: number): string {
  return (
    '₹' +
    roundMoney(value).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
