import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  computeStatementHashSync,
  shortHash,
  verifyLedgerChain,
} from '../../engine/crypto';
import { useLedgerStore } from '../../store/useLedgerStore';

export function VerifyStatementPage() {
  const [searchParams] = useSearchParams();
  const { entries, orders, karigars } = useLedgerStore();

  const [hashInput, setHashInput] = useState(searchParams.get('hash') || '');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    status: 'IDLE' | 'MATCH_ENTRY' | 'MATCH_STATEMENT' | 'TAMPERED' | 'NOT_FOUND';
    message: string;
    detail?: string;
  }>({ status: 'IDLE', message: '' });

  // Build list of valid statement hashes (per order and per karigar) so pasted statement hashes verify cleanly
  const knownStatements = [
    ...orders.map((o) => {
      const orderCounterSigned = entries.filter(
        (e) => e.orderId === o.id && e.status === 'COUNTERSIGNED'
      );
      return {
        label: `Order Statement (${o.code})`,
        hash: computeStatementHashSync(orderCounterSigned.map((e) => e.hash)),
        entryCount: orderCounterSigned.length,
      };
    }),
    ...karigars.map((k) => {
      const kCounterSigned = entries.filter(
        (e) => e.karigarId === k.id && e.status === 'COUNTERSIGNED'
      );
      return {
        label: `Trust Statement (Privacy-Preserving)`,
        hash: computeStatementHashSync(kCounterSigned.map((e) => e.hash)),
        entryCount: kCounterSigned.length,
      };
    }),
  ];

  const runVerify = async (query: string) => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      setResult({ status: 'IDLE', message: '' });
      return;
    }

    setChecking(true);
    const chainReport = await verifyLedgerChain(entries);
    setChecking(false);

    if (!chainReport.valid) {
      setResult({
        status: 'TAMPERED',
        message: 'Warning: Active ledger chain has a broken SHA-256 link.',
        detail: `Chain verification failed starting at entry ${chainReport.brokenEntryId}. Restore or audit the ledger before trusting hashes.`,
      });
      return;
    }

    const entryMatch = entries.find((e) => e.hash.toLowerCase() === clean);
    if (entryMatch) {
      setResult({
        status: 'MATCH_ENTRY',
        message: 'Verified ✓ — Hash matches a sealed entry in the SHA-256 chain.',
        detail: `Status: ${entryMatch.status} · Timestamp: ${entryMatch.timestamp.slice(0, 10)} · Private names, weights, and rupee values are intentionally hidden on this public page.`,
      });
      return;
    }

    const stmtMatch = knownStatements.find((s) => s.hash.toLowerCase() === clean);
    if (stmtMatch) {
      setResult({
        status: 'MATCH_STATEMENT',
        message: `Verified ✓ — Matches an intact counter-signed statement (${stmtMatch.entryCount} sealed entries).`,
        detail:
          'Zero private party names, weights, or commercial rates are exposed by public verification.',
      });
      return;
    }

    setResult({
      status: 'NOT_FOUND',
      message: 'No matching hash found in the verified ledger chain.',
      detail:
        'Check for typos, or the statement may have been modified after printing.',
    });
  };

  useEffect(() => {
    const initial = searchParams.get('hash');
    if (initial) {
      setHashInput(initial);
      void runVerify(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#181715] dark:bg-[#11100F] dark:text-[#F5F2EB] px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to App
          </Link>
          <Link
            to="/"
            className="font-serif text-base font-bold text-[#181715] dark:text-[#F5F2EB]"
          >
            KarigarTrust
          </Link>
        </div>

        <div className="rounded-2xl border border-[#D6D0C4] bg-white p-6 space-y-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-7 w-7 text-[#C9A227] shrink-0 mt-0.5" />
            <div>
              <h1 className="font-serif text-2xl font-semibold">
                Public Statement & Hash Verifier
              </h1>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                Paste any 64-character SHA-256 hash from a printed statement or QR code to verify chain integrity. No private shop or karigar details are exposed.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runVerify(hashInput);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={hashInput}
              onChange={(e) => setHashInput(e.target.value)}
              placeholder="Paste 64-char SHA-256 hash…"
              aria-label="Statement or entry SHA-256 hash"
              className="flex-1 min-h-[46px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3.5 font-mono text-xs dark:border-[#3A3732] dark:bg-[#121110]"
            />
            <button
              type="submit"
              disabled={checking}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#181715] px-5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>{checking ? 'Verifying…' : 'Verify Hash'}</span>
            </button>
          </form>

          {/* Quick sample hashes for judges */}
          <div className="space-y-1.5 text-xs">
            <p className="text-[#57534E] dark:text-[#A8A29E]">
              Try verifying a live hash from this browser&apos;s ledger:
            </p>
            <div className="flex flex-wrap gap-2">
              {entries[0] && (
                <button
                  type="button"
                  onClick={() => {
                    setHashInput(entries[0].hash);
                    void runVerify(entries[0].hash);
                  }}
                  className="font-mono underline decoration-[#C9A227] text-[#8A6608] dark:text-[#E7C65E] cursor-pointer"
                >
                  Entry ENT-001 ({shortHash(entries[0].hash)})
                </button>
              )}
              {knownStatements[2] && (
                <button
                  type="button"
                  onClick={() => {
                    setHashInput(knownStatements[2].hash);
                    void runVerify(knownStatements[2].hash);
                  }}
                  className="font-mono underline decoration-[#C9A227] text-[#8A6608] dark:text-[#E7C65E] cursor-pointer"
                >
                  Dispute Statement ({shortHash(knownStatements[2].hash)})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const fake = 'f'.repeat(64);
                  setHashInput(fake);
                  void runVerify(fake);
                }}
                className="font-mono underline text-[#B91C1C] dark:text-[#F87171] cursor-pointer"
              >
                Fake / Altered Hash
              </button>
            </div>
          </div>

          {/* Result Card */}
          {result.status !== 'IDLE' && (
            <div
              role="status"
              className={`rounded-xl border p-4 space-y-1 ${
                result.status === 'MATCH_ENTRY' || result.status === 'MATCH_STATEMENT'
                  ? 'border-[#15613B]/40 bg-[#ECFDF5] text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC]'
                  : 'border-[#B91C1C]/40 bg-[#FEF2F2] text-[#991B1B] dark:bg-[#2A1515] dark:text-[#FCA5A5]'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm">
                {result.status === 'MATCH_ENTRY' || result.status === 'MATCH_STATEMENT' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                )}
                <span>{result.message}</span>
              </div>
              {result.detail && <p className="text-xs leading-relaxed pl-7">{result.detail}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
