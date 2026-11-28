'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useMarketplace } from '@/components/providers/AppProviders';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { submitTrc20DepositRequest } from '@/lib/firestore-actions';
import { formatCurrency, formatTimeAgo } from '@/lib/i18n';
import type { DepositMethod } from '@/lib/types';

interface PaymentConfigResponse {
  envTrc20Address?: string;
  envBybitUid?: string;
  usdtContract?: string;
}

export default function WalletPage() {
  const {
    firebaseUser,
    wallet,
    myDepositRequests,
    myTransactions,
    settings,
    lang,
    t,
  } = useMarketplace();

  const [envConfig, setEnvConfig] = useState<PaymentConfigResponse>({});
  const [method, setMethod] = useState<DepositMethod>('bybit_trc20');
  const [amountInput, setAmountInput] = useState('50');
  const [txHashInput, setTxHashInput] = useState('');
  const [bybitRefInput, setBybitRefInput] = useState('');
  const [copiedField, setCopiedField] = useState<'trc20' | 'uid' | ''>('');
  const [loading, setLoading] = useState(false);
  const [txFilter, setTxFilter] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d: PaymentConfigResponse) => setEnvConfig(d))
      .catch(() => {});
  }, []);

  const destinationTrc20 =
    (settings.trc20WalletAddress || '').trim() || (envConfig.envTrc20Address || '').trim();
  const destinationBybitUid =
    (settings.bybitUid || '').trim() || (envConfig.envBybitUid || '').trim();
  const minDepositUsd = settings.minDepositUsd || 10;

  const handleCopy = async (text: string, field: 'trc20' | 'uid') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setErrorMsg(t.wallet.verifyLoginErr);
      return;
    }

    const amount = Number(amountInput.replace(/\s+/g, ''));
    if (!Number.isFinite(amount) || amount < minDepositUsd) {
      setErrorMsg(`${t.wallet.minDepositErr}: ${formatCurrency(minDepositUsd)}.`);
      return;
    }

    if (method === 'bybit_trc20') {
      if (!destinationTrc20) {
        setErrorMsg(t.wallet.notConfigured);
        return;
      }
      if (!/^[a-fA-F0-9]{64}$/.test(txHashInput.trim())) {
        setErrorMsg(t.wallet.invalidHashErr);
        return;
      }
    } else if (bybitRefInput.trim().length < 4) {
      setErrorMsg(t.wallet.bybitRefPlaceholder);
      return;
    }

    setLoading(true);
    try {
      const res = await submitTrc20DepositRequest({
        userId: firebaseUser.uid,
        userEmail: firebaseUser.email || '',
        method,
        amountUsd: amount,
        txHash: method === 'bybit_trc20' ? txHashInput.trim() : undefined,
        bybitOrderOrUid: method === 'bybit_uid' ? bybitRefInput.trim() : undefined,
        destinationAddress: destinationTrc20,
      });

      setSuccessMsg(
        res.onChainVerified
          ? `${t.wallet.onChainOk}: ${formatCurrency(res.onChainAmountUsd || amount)} — ${t.wallet.awaitingAdmin}`
          : `${res.verificationNote}`
      );
      setTxHashInput('');
      setBybitRefInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Deposit submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const filteredTx = myTransactions.filter((tx) =>
    txFilter === 'all' ? true : tx.type === txFilter
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.wallet.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.wallet.subtitle}</p>
          </div>
          {!firebaseUser && (
            <Link
              href="/auth?next=/wallet"
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              {t.nav.login}
            </Link>
          )}
        </div>

        {/* Balance KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">{t.wallet.available}</div>
            <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900">
              {formatCurrency(wallet?.availableBalance || 0)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">{t.wallet.reserved}</div>
            <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-blue-700">
              {formatCurrency(wallet?.reservedBalance || 0)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">{t.wallet.deposited}</div>
            <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900">
              {formatCurrency(wallet?.totalDeposited || 0)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">{t.wallet.spent}</div>
            <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900">
              {formatCurrency(wallet?.totalSpent || 0)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Bybit TRON TRC20 Deposit Panel */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  {t.wallet.depositTitle}
                </h2>
                <span className="text-xs font-mono font-semibold text-blue-700">
                  {t.wallet.networkBadge}
                </span>
              </div>

              {/* Method Selector */}
              <div className="grid grid-cols-1 gap-2">
                <label
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-xs ${
                    method === 'bybit_trc20'
                      ? 'border-blue-600 bg-blue-50/40 text-slate-900 font-semibold'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="deposit_method"
                    checked={method === 'bybit_trc20'}
                    onChange={() => setMethod('bybit_trc20')}
                  />
                  <span>{t.wallet.methodTrc20}</span>
                </label>
                <label
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-xs ${
                    method === 'bybit_uid'
                      ? 'border-blue-600 bg-blue-50/40 text-slate-900 font-semibold'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="deposit_method"
                    checked={method === 'bybit_uid'}
                    onChange={() => setMethod('bybit_uid')}
                  />
                  <span>{t.wallet.methodUid}</span>
                </label>
              </div>

              {/* Destination Address / UID Box */}
              {method === 'bybit_trc20' ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700">{t.wallet.addressLabel}</div>
                  {destinationTrc20 ? (
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <code className="text-xs font-mono text-slate-900 break-all">
                        {destinationTrc20}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(destinationTrc20, 'trc20')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-semibold shrink-0"
                      >
                        {copiedField === 'trc20' ? (
                          <>
                            <Check className="w-3 h-3" /> {t.wallet.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> {t.wallet.copy}
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-800">{t.wallet.notConfigured}</p>
                  )}
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {t.wallet.warningTrc20}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700">{t.wallet.uidLabel}</div>
                  {destinationBybitUid ? (
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <code className="text-sm font-mono font-bold text-slate-900">
                        {destinationBybitUid}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(destinationBybitUid, 'uid')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-semibold shrink-0"
                      >
                        {copiedField === 'uid' ? (
                          <>
                            <Check className="w-3 h-3" /> {t.wallet.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> {t.wallet.copy}
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-800">{t.wallet.notConfigured}</p>
                  )}
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleDepositSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.wallet.amountLabel}
                  </label>
                  <input
                    type="number"
                    min={minDepositUsd}
                    max={1000000}
                    step="0.01"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-slate-200 rounded-xl"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[10, 25, 50, 100, 250].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmountInput(String(preset))}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-mono tabular-nums text-slate-700 hover:bg-slate-50"
                      >
                        {formatCurrency(preset)}
                      </button>
                    ))}
                  </div>
                </div>

                {method === 'bybit_trc20' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.wallet.txHashLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={txHashInput}
                      onChange={(e) => setTxHashInput(e.target.value)}
                      placeholder={t.wallet.txHashPlaceholder}
                      className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-200 rounded-xl"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.wallet.bybitRefLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={bybitRefInput}
                      onChange={(e) => setBybitRefInput(e.target.value)}
                      placeholder={t.wallet.bybitRefPlaceholder}
                      className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-200 rounded-xl"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !firebaseUser}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-violet-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {loading ? t.wallet.verifying : t.wallet.submitBtn}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Deposit Verification Requests + Transaction Ledger */}
          <div className="lg:col-span-7 space-y-6">
            {/* Deposit Requests */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  {t.wallet.requestsTitle} ({myDepositRequests.length})
                </h2>
              </div>
              {myDepositRequests.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">{t.wallet.noRequests}</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myDepositRequests.map((req) => (
                    <div
                      key={req.id}
                      className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          <span>{req.method === 'bybit_trc20' ? 'USDT (TRC20)' : 'Bybit UID'}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums font-bold">
                            {formatCurrency(req.amountUsd)}
                          </span>
                          {req.onChainVerified && (
                            <span className="text-emerald-700 font-medium">
                              · {t.wallet.onChainOk}
                            </span>
                          )}
                        </div>
                        <div className="text-slate-500 mt-0.5 truncate max-w-md">
                          {req.verificationNote || req.txHash || req.bybitOrderOrUid}
                        </div>
                        {req.txHash && (
                          <a
                            href={`https://tronscan.org/#/transaction/${req.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:underline mt-0.5 font-mono"
                          >
                            TronScan: {req.txHash.slice(0, 14)}...
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <span
                        className={`font-semibold ${
                          req.status === 'approved'
                            ? 'text-emerald-700'
                            : req.status === 'rejected'
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {t.statuses[req.status] || req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Transaction History */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <WalletIcon className="w-5 h-5 text-slate-700" />
                  {t.wallet.txHistoryTitle}
                </h2>
                <select
                  value={txFilter}
                  onChange={(e) => setTxFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="all">{t.wallet.allTypes}</option>
                  <option value="deposit">{t.txTypes.deposit}</option>
                  <option value="bid_reserve">{t.txTypes.bid_reserve}</option>
                  <option value="bid_release">{t.txTypes.bid_release}</option>
                  <option value="auction_settlement">{t.txTypes.auction_settlement}</option>
                  <option value="refund">{t.txTypes.refund}</option>
                </select>
              </div>

              {filteredTx.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">{t.wallet.noTx}</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredTx.map((tx) => (
                    <div
                      key={tx.id}
                      className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900">
                          {t.txTypes[tx.type] || tx.type}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{tx.description}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {formatTimeAgo(tx.createdAt, lang)} · {tx.provider}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono tabular-nums text-sm font-bold ${
                            tx.type === 'bid_reserve' || tx.type === 'auction_settlement'
                              ? 'text-slate-900'
                              : 'text-emerald-700'
                          }`}
                        >
                          {tx.type === 'bid_reserve' || tx.type === 'auction_settlement' ? '-' : '+'}
                          {formatCurrency(tx.amount)}
                        </div>
                        <div className="text-[11px] text-slate-500">{tx.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
