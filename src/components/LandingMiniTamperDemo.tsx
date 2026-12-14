import { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { computeEntryHashSync, GENESIS_HASH, shortHash } from '../engine/crypto';
import { computeFineMg, mgToGramsStr } from '../engine/math';
import { LedgerEntry } from '../engine/types';

function makeMiniChain(): LedgerEntry[] {
  const e1Base: Omit<LedgerEntry, 'hash'> = {
    id: 'E-01',
    orderId: 'ORD-101',
    shopId: 'shop',
    karigarId: 'kar-ramesh',
    type: 'ISSUE',
    weight_mg: 50000,
    purity_ppt: 916,
    fine_mg: computeFineMg(50000, 916),
    timestamp: '2026-10-12T09:35:00Z',
    notes: 'Issued 50.000 g 22K gold for Box Chain',
    status: 'COUNTERSIGNED',
    createdBy: 'jeweller',
    prevHash: GENESIS_HASH,
  };
  const h1 = computeEntryHashSync(e1Base, GENESIS_HASH);

  const e2Base: Omit<LedgerEntry, 'hash'> = {
    id: 'E-02',
    orderId: 'ORD-101',
    shopId: 'shop',
    karigarId: 'kar-ramesh',
    type: 'RETURN_ITEM',
    weight_mg: 47200,
    purity_ppt: 916,
    fine_mg: computeFineMg(47200, 916),
    timestamp: '2026-10-25T16:10:00Z',
    notes: 'Returned 47.200 g finished Box Chain',
    status: 'COUNTERSIGNED',
    createdBy: 'jeweller',
    prevHash: h1,
  };
  const h2 = computeEntryHashSync(e2Base, h1);

  return [
    { ...e1Base, hash: h1 },
    { ...e2Base, hash: h2 },
  ];
}

const INITIAL_MINI_CHAIN = makeMiniChain();

export function LandingMiniTamperDemo() {
  const [tampered, setTampered] = useState(false);

  const displayed = INITIAL_MINI_CHAIN.map((entry, idx) => {
    if (tampered && idx === 0) {
      return {
        ...entry,
        weight_mg: entry.weight_mg + 400, // Silent +0.400 g edit
        fine_mg: computeFineMg(entry.weight_mg + 400, entry.purity_ppt),
      };
    }
    return entry;
  });

  const checks = displayed.map((e) => {
    const recomputed = computeEntryHashSync(e, e.prevHash);
    return {
      entry: e,
      recomputed,
      valid: recomputed === e.hash,
    };
  });

  const chainValid = checks.every((c) => c.valid);

  return (
    <div className="rounded-2xl border border-[#D6D0C4] bg-white p-5 space-y-4 dark:border-[#2A2825] dark:bg-[#1A1917]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
            Live interactive proof · Runs SHA-256 in your browser
          </p>
          <p
            className={`mt-0.5 text-sm font-semibold inline-flex items-center gap-1.5 ${
              chainValid
                ? 'text-[#15613B] dark:text-[#4ADE80]'
                : 'text-[#B91C1C] dark:text-[#F87171]'
            }`}
          >
            {chainValid ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Chain intact — all SHA-256 hashes match ✓</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4" />
                <span>Tamper detected at E-01 — stored hash no longer matches!</span>
              </>
            )}
          </p>
        </div>

        {!tampered ? (
          <button
            type="button"
            onClick={() => setTampered(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Tamper E-01 (+0.400 g)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setTampered(false)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#C9A227] px-4 text-xs font-semibold text-[#181715] hover:bg-[#B8901D] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restore Original Weight</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs tabular-nums">
        {checks.map(({ entry, recomputed, valid }) => (
          <div
            key={entry.id}
            className={`rounded-xl border p-3.5 space-y-1.5 transition-colors ${
              valid
                ? 'border-[#E5DFD3] bg-[#FAF8F4] dark:border-[#262420] dark:bg-[#131210]'
                : 'border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B] dark:bg-[#341414] dark:text-[#FECACA]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold">
                {entry.id} · {entry.type}
              </span>
              <span
                className={
                  valid
                    ? 'text-[#15613B] dark:text-[#4ADE80] font-bold'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5] font-bold'
                }
              >
                {valid ? 'MATCH ✓' : 'BROKEN ✕'}
              </span>
            </div>
            <div>
              Weight: <strong>{mgToGramsStr(entry.weight_mg)}</strong> ({entry.purity_ppt} touch) → Fine:{' '}
              <strong>{mgToGramsStr(entry.fine_mg)}</strong>
            </div>
            <div className="text-[11px] opacity-80">
              Sealed hash: {shortHash(entry.hash)}
            </div>
            <div className="text-[11px] opacity-80">
              Recomputed: {shortHash(recomputed)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
