import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { WalletAccount } from '../types';
import { formatINR } from '../data/seed';

interface CreateWalletModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, mobile: string) => void;
}

export function CreateWalletModal({ open, onClose, onCreate }: CreateWalletModalProps) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setMobile('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedMobile = mobile.trim();
    if (!trimmedName) {
      setError('Please enter a user name.');
      return;
    }
    if (!/^\d{10}$/.test(trimmedMobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    onCreate(trimmedName, trimmedMobile);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-wallet-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 id="create-wallet-title" className="text-lg font-semibold text-slate-900">
            Create Wallet Account
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="cw-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              User Name
            </label>
            <input
              id="cw-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya Nair"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="cw-mobile" className="mb-1.5 block text-sm font-medium text-slate-700">
              Mobile Number (10 digits)
            </label>
            <input
              id="cw-mobile"
              type="tel"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 9876543210"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 tabular-nums"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Create Wallet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddMoneyModalProps {
  open: boolean;
  wallets: WalletAccount[];
  defaultWalletId: string;
  onClose: () => void;
  onSubmit: (walletId: string, amount: number) => string | null;
}

export function AddMoneyModal({
  open,
  wallets,
  defaultWalletId,
  onClose,
  onSubmit,
}: AddMoneyModalProps) {
  const [walletId, setWalletId] = useState(defaultWalletId);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setWalletId(defaultWalletId);
      setAmount('');
      setError('');
    }
  }, [open, defaultWalletId]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amount);
    const err = onSubmit(walletId, parsed);
    if (err) {
      setError(err);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-money-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 id="add-money-title" className="text-lg font-semibold text-slate-900">
            Add Money
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="am-wallet" className="mb-1.5 block text-sm font-medium text-slate-700">
              Wallet Account
            </label>
            <select
              id="am-wallet"
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              {wallets.map((w) => (
                <option key={w.walletId} value={w.walletId}>
                  {w.walletId} — {w.name} ({formatINR(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="am-amount" className="mb-1.5 block text-sm font-medium text-slate-700">
              Amount (₹)
            </label>
            <input
              id="am-amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 1000.00"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 tabular-nums"
              autoFocus
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {[500, 1000, 2500, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 tabular-nums"
                >
                  ₹{preset.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Add Money
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TransferModalProps {
  open: boolean;
  wallets: WalletAccount[];
  defaultSenderId: string;
  onClose: () => void;
  onValidateAndConfirm: (senderId: string, receiverId: string, amount: number) => string | null;
}

export function TransferModal({
  open,
  wallets,
  defaultSenderId,
  onClose,
  onValidateAndConfirm,
}: TransferModalProps) {
  const [senderId, setSenderId] = useState(defaultSenderId);
  const [receiverId, setReceiverId] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSenderId(defaultSenderId);
      const other = wallets.find((w) => w.walletId !== defaultSenderId);
      setReceiverId(other ? other.walletId : defaultSenderId);
      setAmount('');
      setError('');
    }
  }, [open, defaultSenderId, wallets]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amount);
    const err = onValidateAndConfirm(senderId, receiverId, parsed);
    if (err) {
      setError(err);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 id="transfer-title" className="text-lg font-semibold text-slate-900">
            Transfer Money
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="tr-sender" className="mb-1.5 block text-sm font-medium text-slate-700">
              Sender Wallet ID
            </label>
            <select
              id="tr-sender"
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              {wallets.map((w) => (
                <option key={w.walletId} value={w.walletId}>
                  {w.walletId} — {w.name} ({formatINR(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tr-receiver" className="mb-1.5 block text-sm font-medium text-slate-700">
              Receiver Wallet ID
            </label>
            <select
              id="tr-receiver"
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              {wallets.map((w) => (
                <option key={w.walletId} value={w.walletId}>
                  {w.walletId} — {w.name} ({formatINR(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tr-amount" className="mb-1.5 block text-sm font-medium text-slate-700">
              Amount (₹)
            </label>
            <input
              id="tr-amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 300.00"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 tabular-nums"
              autoFocus
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Review Transfer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  title: string;
  message: string;
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({ title, message, open, onCancel, onConfirm }: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 id="confirm-title" className="text-lg font-semibold text-slate-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
