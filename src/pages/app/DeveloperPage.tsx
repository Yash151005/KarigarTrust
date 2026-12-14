import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { shortHash } from '../../engine/crypto';
import { runSyntheticParserEvaluation } from '../../engine/evalDataset';
import { mgToGramsStr } from '../../engine/math';
import { t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function DeveloperPage() {
  const {
    language,
    entries,
    tamperedEntryId,
    lastVerification,
    propertyTestsReport,
    runChainVerification,
    runPropertyTests,
    tamperWithEntry,
    restoreTamperedEntry,
  } = useLedgerStore();

  const [verifying, setVerifying] = useState(false);
  const evalSummary = runSyntheticParserEvaluation();

  useEffect(() => {
    void runChainVerification();
  }, [entries.length, runChainVerification]);

  const handleVerify = async () => {
    setVerifying(true);
    await runChainVerification();
    setVerifying(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            {t('navDeveloper', language)}
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Property-style conservation tests, live Web Crypto SHA-256 chain verifier, tamper demonstration, and 100-entry multilingual parser benchmark.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#15613B] px-4 text-xs font-semibold text-white hover:bg-[#114E2F] cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{verifying ? 'Computing SHA-256…' : 'Verify ledger'}</span>
          </button>

          {!tamperedEntryId ? (
            <button
              type="button"
              onClick={() => void tamperWithEntry(entries[0]?.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Tamper with an entry (+0.400 g)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void restoreTamperedEntry()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#C9A227] px-4 text-xs font-semibold text-[#181715] hover:bg-[#B8901D] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restore original weight</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Property-Style Ledger Integrity Tests (Ran on Load) */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-[#15613B] dark:text-[#4ADE80]" />
            <h2 className="font-serif text-lg font-semibold">
              {propertyTestsReport.allPassed
                ? t('ledgerBalanced', language)
                : 'Property test failed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => runPropertyTests()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D6D0C4] px-3 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:hover:bg-[#262420] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Re-run ({propertyTestsReport.totalTrials} trials)</span>
          </button>
        </div>

        <div className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
          {propertyTestsReport.tests.map((test, i) => (
            <div key={i} className="py-3 flex items-start justify-between gap-4 text-xs">
              <div>
                <p className="font-semibold text-sm">{test.name}</p>
                <p className="text-[#57534E] dark:text-[#A8A29E] mt-0.5">{test.detail}</p>
              </div>
              <span
                className={`font-mono font-bold whitespace-nowrap ${
                  test.passed
                    ? 'text-[#15613B] dark:text-[#4ADE80]'
                    : 'text-[#B91C1C] dark:text-[#F87171]'
                }`}
              >
                {test.passed ? `PASS (${test.trials}) ✓` : 'FAIL ✕'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 2. SHA-256 Hash Chain Table (Visibly Breaks in Red on Tamper!) */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white overflow-hidden dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="px-5 py-4 border-b border-[#E5DFD3] dark:border-[#262420] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold">
              SHA-256 Hash Chain ({entries.length} entries)
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Engine: {lastVerification?.usedWebCrypto ? 'Web Crypto SubtleCrypto SHA-256' : 'Deterministic SHA-256'}
            </p>
          </div>

          {lastVerification && (
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                lastVerification.valid
                  ? 'text-[#15613B] dark:text-[#4ADE80]'
                  : 'text-[#B91C1C] dark:text-[#F87171]'
              }`}
            >
              {lastVerification.valid ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>All {lastVerification.totalEntries} hashes valid ✓</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  <span>CHAIN BROKEN AT {lastVerification.brokenEntryId}</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-[#E5DFD3] bg-[#F6F3EC] text-[#57534E] dark:border-[#262420] dark:bg-[#151412] dark:text-[#A8A29E]">
                <th className="px-4 py-2.5">Entry</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5 text-right">Weight / Fine</th>
                <th className="px-3 py-2.5">Stored Hash</th>
                <th className="px-3 py-2.5">Recomputed</th>
                <th className="px-4 py-2.5 text-right">Check</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
              {entries.map((e, idx) => {
                const res = lastVerification?.results[idx];
                const isBroken = res ? !res.valid : false;
                return (
                  <tr
                    key={e.id}
                    className={
                      isBroken
                        ? 'bg-[#FEF2F2] text-[#991B1B] dark:bg-[#3A1414] dark:text-[#FECACA]'
                        : ''
                    }
                  >
                    <td className="px-4 py-2.5 font-bold whitespace-nowrap">{e.id}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{e.type}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {mgToGramsStr(e.weight_mg)} / {mgToGramsStr(e.fine_mg)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{shortHash(e.hash)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {res ? shortHash(res.recomputedHash) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold whitespace-nowrap">
                      {isBroken ? (
                        <span className="text-[#B91C1C] dark:text-[#FCA5A5]">
                          TAMPERED ✕
                        </span>
                      ) : (
                        <span className="text-[#15613B] dark:text-[#4ADE80]">VALID ✓</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Bundled 100-Entry Synthetic Multilingual Parser Evaluation */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]">
        <div>
          <h2 className="font-serif text-lg font-semibold">
            Synthetic Parser Benchmark (100 Entries — Computed Live)
          </h2>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
            Bundled synthetic Hindi, Marathi, Hinglish, and English evaluation set (zero real customer data). Exact match accuracy computed live by running our deterministic parser in-browser.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 font-mono text-xs tabular-nums">
          <div className="rounded-lg bg-[#F6F3EC] p-3 dark:bg-[#141311]">
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Full Exact</span>
            <strong className="text-lg text-[#15613B] dark:text-[#4ADE80]">
              {evalSummary.exactMatchPct}%
            </strong>
            <span className="block text-[11px]">
              {evalSummary.exactMatchCount}/{evalSummary.total}
            </span>
          </div>
          <div className="rounded-lg bg-[#F6F3EC] p-3 dark:bg-[#141311]">
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Karigar</span>
            <strong className="text-lg">{evalSummary.fieldAccuracy.karigarPct}%</strong>
          </div>
          <div className="rounded-lg bg-[#F6F3EC] p-3 dark:bg-[#141311]">
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Weight</span>
            <strong className="text-lg">{evalSummary.fieldAccuracy.weightPct}%</strong>
          </div>
          <div className="rounded-lg bg-[#F6F3EC] p-3 dark:bg-[#141311]">
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Purity</span>
            <strong className="text-lg">{evalSummary.fieldAccuracy.purityPct}%</strong>
          </div>
          <div className="rounded-lg bg-[#F6F3EC] p-3 dark:bg-[#141311]">
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Category</span>
            <strong className="text-lg">{evalSummary.fieldAccuracy.categoryPct}%</strong>
          </div>
          <div className="rounded-lg bg-[#F6F3EC] p-3 dark:bg-[#141311]">
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Occasion</span>
            <strong className="text-lg">{evalSummary.fieldAccuracy.occasionPct}%</strong>
          </div>
        </div>

        {evalSummary.failedSamples.length > 0 && (
          <div className="text-xs space-y-1.5 pt-2 border-t border-[#EFECE4] dark:border-[#262420]">
            <p className="font-semibold text-[#57534E] dark:text-[#A8A29E]">
              Known edge cases ({evalSummary.failedSamples.length} / 100 — caught by human confirmation gate):
            </p>
            {evalSummary.failedSamples.map((f) => (
              <p key={f.sample.id} className="font-mono text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                #{f.sample.id} [{f.sample.languageTag}] &ldquo;{f.sample.input}&rdquo; → {f.parsedSummary}
              </p>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
