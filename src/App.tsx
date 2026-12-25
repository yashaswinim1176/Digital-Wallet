import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CreditCard,
  Download,
  History,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AppView,
  BillCategory,
  HistoryFilter,
  WalletStoreState,
} from './types';
import { INITIAL_STATE, STORAGE_KEY, formatINR, roundMoney } from './data/seed';
import { TransactionType, WalletSystem } from './wallet/walletEngine';
import { TransactionTable } from './components/TransactionTable';
import {
  AddMoneyModal,
  ConfirmModal,
  CreateWalletModal,
  TransferModal,
} from './components/WalletModals';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

interface PendingConfirm {
  title: string;
  message: string;
  action: () => void;
}

const BILL_CATEGORIES: BillCategory[] = ['Electricity', 'Water', 'Mobile', 'Internet'];

const HISTORY_FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: TransactionType.ADD_MONEY, label: 'Money Added' },
  { id: TransactionType.TRANSFER, label: 'Transfers' },
  { id: TransactionType.BILL_PAYMENT, label: 'Bill Payments' },
  { id: 'SUCCESS', label: 'Successful' },
  { id: 'FAILED', label: 'Failed' },
];

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'wallets', label: 'Wallets', icon: Wallet },
  { id: 'bills', label: 'Pay Bills', icon: CreditCard },
  { id: 'history', label: 'Transactions', icon: History },
];

function loadInitialState(): WalletStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WalletStoreState;
      if (Array.isArray(parsed.wallets) && parsed.wallets.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed state
  }
  return INITIAL_STATE;
}

export default function App() {
  const [state, setState] = useState<WalletStoreState>(loadInitialState);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);

  // Bills view state
  const [billCategory, setBillCategory] = useState<BillCategory>('Electricity');
  const [billWalletId, setBillWalletId] = useState<string>(state.activeWalletId);
  const [billAmount, setBillAmount] = useState('');
  const [billError, setBillError] = useState('');
  const [billSuccess, setBillSuccess] = useState('');

  // History view state
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('ALL');
  const [historySearch, setHistorySearch] = useState('');

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    setBillWalletId(state.activeWalletId);
  }, [state.activeWalletId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCreateOpen(false);
        setAddOpen(false);
        setTransferOpen(false);
        setConfirmState(null);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = (text: string, tone: 'success' | 'error') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  // Instantiate the WalletSystem OOP engine for current state
  const walletSystem = useMemo(() => new WalletSystem(state), [state]);

  const activeWallet = useMemo(
    () => state.wallets.find((w) => w.walletId === state.activeWalletId) ?? state.wallets[0],
    [state.wallets, state.activeWalletId]
  );

  const walletTransactions = useMemo(
    () => walletSystem.getHistory(activeWallet.walletId),
    [walletSystem, activeWallet.walletId]
  );

  const metrics = useMemo(() => {
    const totalAdded = walletTransactions
      .filter((t) => t.type === TransactionType.ADD_MONEY && t.status === 'SUCCESS')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalTransferred = walletTransactions
      .filter(
        (t) =>
          t.type === TransactionType.TRANSFER &&
          t.status === 'SUCCESS' &&
          t.description.startsWith('Transferred to')
      )
      .reduce((sum, t) => sum + t.amount, 0);
    return {
      totalAdded: roundMoney(totalAdded),
      totalTransferred: roundMoney(totalTransferred),
      totalCount: walletTransactions.length,
    };
  }, [walletTransactions]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return walletTransactions.filter((tx) => {
      if (historyFilter === TransactionType.ADD_MONEY && tx.type !== TransactionType.ADD_MONEY) return false;
      if (historyFilter === TransactionType.TRANSFER && tx.type !== TransactionType.TRANSFER) return false;
      if (historyFilter === TransactionType.BILL_PAYMENT && tx.type !== TransactionType.BILL_PAYMENT) return false;
      if (historyFilter === 'SUCCESS' && tx.status !== 'SUCCESS') return false;
      if (historyFilter === 'FAILED' && tx.status !== 'FAILED') return false;
      if (q) {
        const hay = `${tx.transactionId} ${tx.description} ${tx.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [walletTransactions, historyFilter, historySearch]);

  const navigate = (view: AppView) => {
    setActiveView(view);
    setSidebarOpen(false);
    setBillError('');
    setBillSuccess('');
  };

  const handleCreateWallet = (name: string, mobile: string) => {
    const system = new WalletSystem(state);
    const result = system.createWallet(name, mobile);
    setState(result.state);
    notify(`Wallet created: ${result.walletId} (${name})`, 'success');
  };

  const handleAddMoney = (walletId: string, rawAmount: number): string | null => {
    const system = new WalletSystem(state);
    const result = system.addMoney(walletId, rawAmount);
    setState(result.state);
    if (result.error) {
      notify('Deposit failed: Invalid amount.', 'error');
      return result.error;
    }
    notify(`Added ${formatINR(rawAmount)} to ${walletId}.`, 'success');
    return null;
  };

  const handleTransferAttempt = (
    senderId: string,
    receiverId: string,
    rawAmount: number
  ): string | null => {
    const system = new WalletSystem(state);
    const validation = system.validateTransfer(senderId, receiverId, rawAmount);
    if (validation.error) {
      setState(validation.state);
      notify('Transfer failed.', 'error');
      return validation.error;
    }

    const sender = state.wallets.find((w) => w.walletId === senderId);
    const receiver = state.wallets.find((w) => w.walletId === receiverId);
    const amount = roundMoney(rawAmount);

    setTransferOpen(false);
    setConfirmState({
      title: 'Confirm Transfer',
      message: `Transfer ${formatINR(amount)} from ${senderId} (${sender?.name ?? ''}) to ${receiverId} (${receiver?.name ?? ''})?`,
      action: () => {
        setState((prev) => {
          const txSystem = new WalletSystem(prev);
          const result = txSystem.executeTransfer(senderId, receiverId, amount);
          return result.state;
        });
        notify(`Transferred ${formatINR(amount)} to ${receiverId}.`, 'success');
      },
    });
    return null;
  };

  const handleBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBillError('');
    setBillSuccess('');

    const rawAmount = parseFloat(billAmount);
    const system = new WalletSystem(state);
    const validation = system.validateBill(billWalletId, billCategory, rawAmount);
    if (validation.error) {
      setState(validation.state);
      setBillError(validation.error);
      notify('Bill payment failed.', 'error');
      return;
    }

    const amount = roundMoney(rawAmount);
    setConfirmState({
      title: 'Confirm Bill Payment',
      message: `Pay ${formatINR(amount)} for ${billCategory} from ${billWalletId}?`,
      action: () => {
        setState((prev) => {
          const txSystem = new WalletSystem(prev);
          const result = txSystem.executeBill(billWalletId, billCategory, amount);
          return result.state;
        });
        setBillAmount('');
        setBillSuccess(`${billCategory} bill of ${formatINR(amount)} paid successfully.`);
        notify(`Paid ${billCategory} bill (${formatINR(amount)}).`, 'success');
      },
    });
  };

  const handleExportCsv = () => {
    if (walletTransactions.length === 0) {
      notify('No transactions to export.', 'error');
      return;
    }
    const lines = [
      'Transaction ID,Date,Description,Type,Amount,Status',
      ...walletTransactions.map((t) =>
        [
          t.transactionId,
          `"${t.date}"`,
          `"${t.description.replace(/"/g, '""')}"`,
          t.type,
          t.amount.toFixed(2),
          t.status,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeWallet.walletId}_transactions.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify(`Exported ${walletTransactions.length} transactions to CSV.`, 'success');
  };

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeView)?.label ?? 'Overview';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/35 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white px-4 py-6 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-8 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold tracking-tight text-white">
              DW
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              DigitalWallet
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 font-semibold text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-2 pt-4">
          <p className="text-xs leading-relaxed text-slate-500">
            Simulated digital wallet demo. All balances are stored locally in your browser.
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-display text-sm font-semibold text-slate-900 whitespace-nowrap">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="header-wallet-select" className="sr-only">
              Active wallet
            </label>
            <select
              id="header-wallet-select"
              value={state.activeWalletId}
              onChange={(e) =>
                setState((prev) => ({ ...prev, activeWalletId: e.target.value }))
              }
              className="h-9 max-w-[140px] rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs font-medium text-slate-800 sm:max-w-none"
            >
              {state.wallets.map((w) => (
                <option key={w.walletId} value={w.walletId}>
                  {w.walletId}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              New Wallet
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 lg:px-8">
          {activeView === 'dashboard' && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Welcome back, {activeWallet.name}
                </h1>
                <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                  <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                    {activeWallet.walletId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-xs tabular-nums">+91 {activeWallet.mobileNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>Digital Wallet Account</span>
                </p>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl bg-slate-900 p-5 text-white">
                  <p className="text-xs font-medium text-slate-300">Total Wallet Balance</p>
                  <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums">
                    {formatINR(activeWallet.balance)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{activeWallet.walletId}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Total Transactions</p>
                  <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {metrics.totalCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Success and failed attempts</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Money Added</p>
                  <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {formatINR(metrics.totalAdded)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Verified deposits</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Money Transferred</p>
                  <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {formatINR(metrics.totalTransferred)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Outgoing transfers</p>
                </div>
              </div>

              {/* Quick Actions */}
              <section>
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Quick Actions</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setAddOpen(true)}
                    className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300"
                  >
                    <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <Plus className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-900">Add Money</span>
                    <span className="mt-1 text-xs text-slate-500">
                      Credit funds with validation
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransferOpen(true)}
                    className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300"
                  >
                    <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-900">Transfer Money</span>
                    <span className="mt-1 text-xs text-slate-500">
                      Atomic wallet-to-wallet send
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('bills')}
                    className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300"
                  >
                    <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-900">Pay Bills</span>
                    <span className="mt-1 text-xs text-slate-500">
                      Electricity, water, mobile, internet
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('history')}
                    className="group flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-slate-300"
                  >
                    <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <History className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-900">Transaction History</span>
                    <span className="mt-1 text-xs text-slate-500">
                      Search, filter, and export CSV
                    </span>
                  </button>
                </div>
              </section>

              {/* Recent Transactions */}
              <section>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold text-slate-900">Recent Transactions</h2>
                  <button
                    type="button"
                    onClick={() => navigate('history')}
                    className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                  >
                    View all
                  </button>
                </div>
                <TransactionTable
                  transactions={walletTransactions.slice(0, 6)}
                  emptyMessage="No transactions recorded for this wallet yet."
                  emptyActionLabel="Add First Deposit"
                  onEmptyAction={() => setAddOpen(true)}
                />
              </section>
            </div>
          )}

          {activeView === 'wallets' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Wallet Accounts
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Manage multiple simulated wallet accounts with unique identifiers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Create Wallet
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {state.wallets.map((w) => {
                  const isActive = w.walletId === state.activeWalletId;
                  const count = walletSystem.getHistory(w.walletId).length;
                  return (
                    <article
                      key={w.walletId}
                      className={`flex flex-col justify-between rounded-xl border bg-white p-5 ${
                        isActive ? 'border-emerald-600' : 'border-slate-200'
                      }`}
                    >
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{w.name}</h3>
                        <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                          {w.walletId} · +91 {w.mobileNumber}
                        </p>
                        <p className="mt-5 font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                          {formatINR(w.balance)}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="text-xs text-slate-500 tabular-nums">
                          {count} transaction{count === 1 ? '' : 's'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setState((prev) => ({ ...prev, activeWalletId: w.walletId }));
                            notify(`Switched active wallet to ${w.walletId}.`, 'success');
                          }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isActive ? 'Active' : 'Switch'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === 'bills' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pay Bills</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Simulated utility and service bill payments deducted after balance validation.
                </p>
              </div>

              <form
                onSubmit={handleBillSubmit}
                className="max-w-2xl space-y-5 rounded-xl border border-slate-200 bg-white p-6"
                noValidate
              >
                <div>
                  <span className="mb-2 block text-sm font-medium text-slate-700">
                    Bill Category
                  </span>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {BILL_CATEGORIES.map((category) => {
                      const selected = billCategory === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => setBillCategory(category)}
                          className={`rounded-lg border px-3 py-3 text-sm font-medium transition-colors whitespace-nowrap ${
                            selected
                              ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="bill-wallet-select"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Wallet Account
                    </label>
                    <select
                      id="bill-wallet-select"
                      value={billWalletId}
                      onChange={(e) => setBillWalletId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    >
                      {state.wallets.map((w) => (
                        <option key={w.walletId} value={w.walletId}>
                          {w.walletId} — {w.name} ({formatINR(w.balance)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bill-amount-input"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Amount (₹)
                    </label>
                    <input
                      id="bill-amount-input"
                      type="number"
                      step="0.01"
                      value={billAmount}
                      onChange={(e) => setBillAmount(e.target.value)}
                      placeholder="e.g. 450.00"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">Quick amounts:</span>
                  {[100, 250, 500, 1000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBillAmount(String(preset))}
                      className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs text-slate-700 transition-colors hover:border-slate-300 tabular-nums"
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>

                {billError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                    {billError}
                  </p>
                )}

                {billSuccess && (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
                    {billSuccess}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                  >
                    Review &amp; Pay Bill
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeView === 'history' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Transaction History
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Ledger for{' '}
                    <span className="font-mono text-xs font-medium text-slate-700">
                      {activeWallet.walletId}
                    </span>{' '}
                    including successful and failed attempts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1"
                  role="group"
                  aria-label="Filter transactions"
                >
                  {HISTORY_FILTERS.map((f) => {
                    const active = historyFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHistoryFilter(f.id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search ID or description"
                    aria-label="Search transactions"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <TransactionTable
                transactions={filteredHistory}
                emptyMessage="No transactions match the selected filter."
                emptyActionLabel="Reset Filters"
                onEmptyAction={() => {
                  setHistoryFilter('ALL');
                  setHistorySearch('');
                }}
              />
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <CreateWalletModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateWallet}
      />

      <AddMoneyModal
        open={addOpen}
        wallets={state.wallets}
        defaultWalletId={activeWallet.walletId}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAddMoney}
      />

      <TransferModal
        open={transferOpen}
        wallets={state.wallets}
        defaultSenderId={activeWallet.walletId}
        onClose={() => setTransferOpen(false)}
        onValidateAndConfirm={handleTransferAttempt}
      />

      <ConfirmModal
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const fn = confirmState?.action;
          setConfirmState(null);
          if (fn) fn();
        }}
      />

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`max-w-sm rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
              toast.tone === 'success' ? 'bg-emerald-700' : 'bg-red-600'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  );
}
