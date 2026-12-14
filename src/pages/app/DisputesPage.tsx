import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { QrCodeBox } from '../../components/QrCodeBox';
import { StatusText } from '../../components/StatusText';
import { SHOP_CITY, SHOP_NAME } from '../../data/seedData';
import { computeStatementHashSync, shortHash } from '../../engine/crypto';
import { fineMgToInr, formatINR, mgToGramsStr } from '../../engine/math';
import { buildSignedOrderAuditJson } from '../../engine/validation';
import {
  CONTEST_REASON_LABELS,
  ENTRY_TYPE_LABELS,
  pickText,
  t,
} from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function DisputesPage() {
  const {
    language,
    karigars,
    orders,
    entries,
    disputes,
    goldRate22k,
    acceptDisputeResolution,
  } = useLedgerStore();

  const [selectedDisputeId, setSelectedDisputeId] = useState(
    disputes[0]?.id || ''
  );
  const [replayActive, setReplayActive] = useState(false);
  const [replayStep, setReplayStep] = useState(0);

  const activeDispute =
    disputes.find((d) => d.id === selectedDisputeId) || disputes[0];

  const order = activeDispute
    ? orders.find((o) => o.id === activeDispute.orderId)
    : undefined;
  const karigar = activeDispute
    ? karigars.find((k) => k.id === activeDispute.karigarId)
    : undefined;

  const orderEntries = activeDispute
    ? entries.filter((e) => e.orderId === activeDispute.orderId)
    : [];
  const countersignedOrderEntries = orderEntries.filter(
    (e) => e.status === 'COUNTERSIGNED'
  );

  // Statement hash computed from counter-signed entries
  const statementHash = computeStatementHashSync(
    countersignedOrderEntries.map((e) => e.hash)
  );
  const verifyUrl = `${window.location.origin}/verify?hash=${statementHash}`;

  // Animated Replay stepper (steps through every entry up to divergence point)
  const totalReplaySteps = orderEntries.length + 1;
  useEffect(() => {
    if (!replayActive) return;
    if (replayStep >= totalReplaySteps) {
      setReplayActive(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setReplayStep((s) => s + 1);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [replayActive, replayStep, totalReplaySteps]);

  const startReplay = () => {
    setReplayStep(1);
    setReplayActive(true);
  };

  if (!activeDispute) {
    return (
      <div className="space-y-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          {t('disputeTitle', language)}
        </h1>
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#262420] dark:bg-[#1A1917]">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#15613B] dark:text-[#4ADE80]" />
          <p className="mt-3 text-base font-semibold">Zero open disputes</p>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Every entry in the ledger is cleanly counter-signed by both sides.
          </p>
        </div>
      </div>
    );
  }

  const diffValueInr = fineMgToInr(activeDispute.differenceMg, goldRate22k);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            {t('disputeTitle', language)}
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Identical neutral record for Jeweller, Karigar, and Auditor — built strictly from SHA-256 counter-signed entries.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startReplay}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#C9A227] px-4 text-xs font-semibold text-[#181715] hover:bg-[#B8901D] cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{t('playReplay', language)}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D6D0C4] bg-white px-4 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:bg-[#1A1917] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{t('printStatement', language)}</span>
          </button>
          {order && (
            <button
              type="button"
              onClick={() => {
                const jsonStr = buildSignedOrderAuditJson(order, orderEntries, SHOP_NAME);
                const blob = new Blob([jsonStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `karigartrust-audit-${order.code.toLowerCase()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#C9A227] bg-[#FCF9F0] px-4 text-xs font-semibold text-[#8A6608] hover:bg-[#F7EFC8] dark:bg-[#231F14] dark:text-[#E7C65E] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Signed Audit JSON</span>
            </button>
          )}
        </div>
      </div>

      {/* Dispute selector if multiple */}
      {disputes.length > 1 && (
        <div className="no-print flex flex-wrap gap-2">
          {disputes.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setSelectedDisputeId(d.id);
                setReplayActive(false);
                setReplayStep(0);
              }}
              className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                d.id === activeDispute.id
                  ? 'border-[#C9A227] bg-[#181715] text-white dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'border-[#D6D0C4] bg-white dark:border-[#2A2825] dark:bg-[#1A1917]'
              }`}
            >
              {d.id} ({d.status})
            </button>
          ))}
        </div>
      )}

      {/* Printable Official Neutral Statement Container */}
      <div className="print-container rounded-2xl border border-[#D6D0C4] bg-white p-5 sm:p-6 space-y-6 dark:border-[#2A2825] dark:bg-[#1A1917]">
        {/* Statement Header + QR Code */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
          <div className="space-y-1">
            <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
              NEUTRAL SHARED STATEMENT · {activeDispute.id} · {order?.code}
            </p>
            <h2 className="font-serif text-xl font-semibold">
              {SHOP_NAME} ({SHOP_CITY}) ↔ {karigar?.name} ({karigar?.nameDevanagari})
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Order: {order ? pickText(order.title, language) : activeDispute.orderId} ·
              Reason: {pickText(CONTEST_REASON_LABELS[activeDispute.reason], language)}
            </p>
            <div className="pt-1 text-xs font-mono">
              Statement SHA-256:{' '}
              <Link
                to={`/verify?hash=${statementHash}`}
                className="underline decoration-[#C9A227] text-[#8A6608] dark:text-[#E7C65E]"
              >
                {shortHash(statementHash)}
              </Link>
            </div>
          </div>

          <div className="shrink-0">
            <QrCodeBox
              value={verifyUrl}
              size={104}
              label="Scan to verify hash"
            />
          </div>
        </div>

        {/* Chronological Counter-Signed Timeline + Animated Replay */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-semibold">
              Chronological Shared Timeline (SHA-256 Proof per Line)
            </h3>
            {replayStep > 0 && (
              <button
                type="button"
                onClick={() => {
                  setReplayActive(false);
                  setReplayStep(0);
                }}
                className="no-print inline-flex items-center gap-1 text-xs text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Replay
              </button>
            )}
          </div>

          <ol className="space-y-3">
            {orderEntries.map((entry, idx) => {
              const isDivergenceEntry = entry.id === activeDispute.entryId;
              const isVisible = replayStep === 0 || idx < replayStep;
              const isHighlighted = replayStep > 0 && idx === replayStep - 1;

              return (
                <li
                  key={entry.id}
                  className={`rounded-xl border p-4 transition-opacity duration-300 ${
                    !isVisible ? 'opacity-25' : 'opacity-100'
                  } ${
                    isDivergenceEntry
                      ? 'border-[#B91C1C] bg-[#FEF2F2] dark:bg-[#2A1515]'
                      : isHighlighted
                        ? 'border-[#C9A227] bg-[#FCF9F0] dark:bg-[#232018]'
                        : 'border-[#E5DFD3] bg-[#FAF8F4] dark:border-[#262420] dark:bg-[#141311]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold">
                        {String(idx + 1).padStart(2, '0')}. {entry.id}
                      </span>
                      <span className="text-[#57534E] dark:text-[#A8A29E]">·</span>
                      <span className="font-semibold">
                        {pickText(ENTRY_TYPE_LABELS[entry.type], language)}
                      </span>
                      <span className="text-[#57534E] dark:text-[#A8A29E]">·</span>
                      <span className="font-mono text-[#57534E] dark:text-[#A8A29E]">
                        {entry.timestamp.slice(0, 10)}
                      </span>
                    </div>
                    <StatusText status={entry.status} lang={language} />
                  </div>

                  <p className="mt-2 text-sm">
                    {entry.notesLocalized
                      ? pickText(entry.notesLocalized, language)
                      : entry.notes}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                    <span>
                      Gross: <strong>{mgToGramsStr(entry.weight_mg)}</strong> ({entry.purity_ppt} touch) → Fine:{' '}
                      <strong className="text-[#181715] dark:text-[#F5F2EB]">
                        {mgToGramsStr(entry.fine_mg)}
                      </strong>
                    </span>
                    <span>SHA-256: {shortHash(entry.hash)}</span>
                  </div>

                  {isDivergenceEntry && (
                    <div className="mt-3 pt-3 border-t border-[#B91C1C]/30 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                      <div>
                        <span className="block text-[#7F1D1D] dark:text-[#FCA5A5]">
                          Jeweller Shop Scale
                        </span>
                        <strong className="text-sm">
                          {mgToGramsStr(activeDispute.jewellerClaimMg)} fine
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[#7F1D1D] dark:text-[#FCA5A5]">
                          Karigar Bench Scale
                        </span>
                        <strong className="text-sm">
                          {mgToGramsStr(activeDispute.karigarClaimMg)} fine
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[#B91C1C] dark:text-[#F87171] font-bold">
                          Exact Milligram Divergence
                        </span>
                        <strong className="text-sm text-[#B91C1C] dark:text-[#F87171]">
                          {activeDispute.differenceMg} mg ({mgToGramsStr(activeDispute.differenceMg)} ≈{' '}
                          {formatINR(diffValueInr)})
                        </strong>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* Non-binding Suggested Resolution (requires BOTH parties to accept) */}
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            activeDispute.status === 'RESOLVED'
              ? 'border-[#15613B]/40 bg-[#ECFDF5] dark:bg-[#0D2818]'
              : 'border-[#C9A227]/60 bg-[#FCF9F0] dark:bg-[#221F17]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {activeDispute.status === 'RESOLVED' ? (
              <CheckCircle2 className="h-4 w-4 text-[#15613B] dark:text-[#4ADE80]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[#A15C07] dark:text-[#FBBF24]" />
            )}
            <span>
              {activeDispute.status === 'RESOLVED'
                ? 'Dispute Resolved Mutually & Sealed in Ledger ✓'
                : 'Non-Binding Suggested Resolution (Both Parties Must Accept)'}
            </span>
          </div>
          <p className="text-sm leading-relaxed">
            {pickText(activeDispute.suggestedResolution, language)}
          </p>

          {activeDispute.status !== 'RESOLVED' && (
            <div className="no-print flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={activeDispute.jewellerAccepted}
                onClick={() => acceptDisputeResolution(activeDispute.id, 'jeweller')}
                className={`min-h-[44px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                  activeDispute.jewellerAccepted
                    ? 'bg-[#15613B]/15 text-[#15613B] dark:text-[#4ADE80]'
                    : 'bg-[#181715] text-white hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715]'
                }`}
              >
                {activeDispute.jewellerAccepted
                  ? 'Jeweller Accepted ✓'
                  : 'Accept Resolution (Jeweller)'}
              </button>
              <button
                type="button"
                disabled={activeDispute.karigarAccepted}
                onClick={() => acceptDisputeResolution(activeDispute.id, 'karigar')}
                className={`min-h-[44px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                  activeDispute.karigarAccepted
                    ? 'bg-[#15613B]/15 text-[#15613B] dark:text-[#4ADE80]'
                    : 'bg-[#15613B] text-white hover:bg-[#114E2F]'
                }`}
              >
                {activeDispute.karigarAccepted
                  ? 'Karigar Accepted ✓'
                  : 'Accept Resolution (Karigar)'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
