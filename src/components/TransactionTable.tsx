import type { TransactionType, WalletTransaction } from '../types';
import { formatINR } from '../data/seed';

interface TransactionTableProps {
  transactions: WalletTransaction[];
  emptyMessage: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

function getTypeLabel(type: TransactionType): string {
  switch (type) {
    case 'ADD_MONEY':
      return 'Add Money';
    case 'TRANSFER':
      return 'Transfer';
    case 'BILL_PAYMENT':
      return 'Bill Payment';
    default:
      return type;
  }
}

export function TransactionTable({
  transactions,
  emptyMessage,
  emptyActionLabel,
  onEmptyAction,
}: TransactionTableProps) {
  if (transactions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-sm text-slate-600">{emptyMessage}</p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-4 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[680px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
            <th className="px-4 py-3">Transaction ID</th>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Description</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3 text-right">Amount</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {transactions.map((tx, idx) => {
            const isSuccess = tx.status === 'SUCCESS';
            return (
              <tr
                key={`${tx.transactionId}-${tx.walletId}-${idx}`}
                className="transition-colors hover:bg-slate-50/70"
              >
                <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                  {tx.transactionId}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {tx.date}
                </td>
                <td className="px-4 py-3 text-slate-700">{tx.description}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                  {getTypeLabel(tx.type)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                  {formatINR(tx.amount)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={`text-xs font-semibold ${
                      isSuccess ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {isSuccess ? 'Success' : 'Failed'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
