import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  RefreshCw,
  Scale,
} from 'lucide-react';
import {
  calculateOrderReconciliation,
  computeFineMg,
  fineMgToInr,
  formatINR,
  mgToGramsStr,
} from '../../engine/math';
import { createSimulatedScalePhoto } from '../../engine/scalePhoto';
import {
  checkRateLimit,
  parseStrictGramsToIntMg,
  parseStrictPurityPpt,
  RolePermissions,
} from '../../engine/validation';
import { pickText, t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function ReturnGhatPage() {
  const {
    language,
    role,
    karigars,
    orders,
    entries,
    ghatProposals,
    goldRate22k,
    recordReturnAndScrap,
    respondToGhatProposal,
  } = useLedgerStore();

  const activeOrders = orders.filter((o) => o.status !== 'SETTLED');
  const [selectedOrderId, setSelectedOrderId] = useState(
    activeOrders.find((o) => o.id === 'ord-diwali-02')?.id || activeOrders[0]?.id || ''
  );
  const [finishedGrams, setFinishedGrams] = useState('102.500');
  const [finishedPurity, setFinishedPurity] = useState('916');
  const [scrapGrams, setScrapGrams] = useState('4.200');
  const [scrapPurity, setScrapPurity] = useState('890');
  const [notes, setNotes] = useState('');
  const [scalePhotoUrl, setScalePhotoUrl] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const canLogReturn = RolePermissions.canLogReturn(role);
  const selectedOrder = orders.find((o) => o.id === selectedOrderId);
  const parsedFinWt = parseStrictGramsToIntMg(finishedGrams);
  const parsedFinPpt = parseStrictPurityPpt(finishedPurity);
  const finMg = parsedFinWt.ok ? parsedFinWt.mg : 0;
  const finPpt = parsedFinPpt.ok ? parsedFinPpt.ppt : 916;
  const finFineMg = computeFineMg(finMg, finPpt);

  const parsedScrWt = parseStrictGramsToIntMg(scrapGrams, { allowZero: true });
  const parsedScrPpt = parseStrictPurityPpt(scrapPurity);
  const scrMg = parsedScrWt.ok ? parsedScrWt.mg : 0;
  const scrPpt = parsedScrPpt.ok ? parsedScrPpt.ppt : 900;
  const scrFineMg = computeFineMg(scrMg, scrPpt);

  const previewRecon = selectedOrder
    ? calculateOrderReconciliation(entries, selectedOrder, finFineMg, scrFineMg)
    : null;

  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!canLogReturn) {
      setFormError('Only Jeweller (Owner) or Munim (Clerk) can record returns.');
      return;
    }
    const rl = checkRateLimit('record_return', 10, 60_000);
    if (!rl.allowed) {
      setFormError(`Too many rapid submissions. Wait ${rl.retryAfterSec}s.`);
      return;
    }
    if (!selectedOrder) return;
    if (!parsedFinWt.ok) {
      setFormError(`Finished piece weight: ${parsedFinWt.error}`);
      return;
    }
    if (!parsedFinPpt.ok) {
      setFormError(`Finished piece touch: ${parsedFinPpt.error}`);
      return;
    }
    if (!parsedScrWt.ok) {
      setFormError(`Scrap weight: ${parsedScrWt.error}`);
      return;
    }
    if (!parsedScrPpt.ok) {
      setFormError(`Scrap touch: ${parsedScrPpt.error}`);
      return;
    }

    recordReturnAndScrap({
      orderId: selectedOrder.id,
      finishedWeightMg: parsedFinWt.mg,
      finishedPurityPpt: parsedFinPpt.ppt,
      scrapWeightMg: parsedScrWt.mg,
      scrapPurityPpt: parsedScrPpt.ppt,
      scalePhotoUrl,
      notes,
    });
    setFeedback(
      `Recorded return (${mgToGramsStr(parsedFinWt.mg)}) + scrap (${mgToGramsStr(parsedScrWt.mg)}) for ${selectedOrder.code}. Ghat check proposal created below — excess posts only after both approve.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          {t('returnTitle', language)}
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Weigh finished pieces and filings/scrap together. Actual loss is compared against agreed ghat in integer milligrams.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-4 text-sm text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC] flex items-center gap-2.5"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Active Ghat Check Proposals (shows Prakash's 1.0% vs 1.4% case immediately!) */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold">
          Ghat (Wastage) Checks Awaiting Two-Sided Decision
        </h2>

        {ghatProposals.length === 0 ? (
          <div className="rounded-xl border border-[#E5DFD3] bg-white p-6 text-sm text-[#57534E] dark:border-[#262420] dark:bg-[#1A1917] dark:text-[#A8A29E]">
            No ghat checks pending. Record a finished return below to run the Wastage Agent.
          </div>
        ) : (
          ghatProposals.map((prop) => {
            const order = orders.find((o) => o.id === prop.orderId);
            const karigar = karigars.find((k) => k.id === prop.karigarId);
            const excessInr = fineMgToInr(prop.excessGhatMg, goldRate22k);
            const hasExcess = prop.excessGhatMg > 0;

            return (
              <div
                key={prop.id}
                className={`rounded-2xl border p-5 bg-white dark:bg-[#1A1917] space-y-4 ${
                  prop.resolved
                    ? 'border-[#15613B]/40'
                    : hasExcess
                      ? 'border-[#A15C07]/60'
                      : 'border-[#E5DFD3] dark:border-[#262420]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
                      {order?.code} · {karigar?.name} ({karigar?.nameDevanagari})
                    </p>
                    <h3 className="font-serif text-lg font-semibold mt-0.5">
                      {order ? pickText(order.title, language) : prop.orderId}
                    </h3>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      prop.resolved
                        ? 'text-[#15613B] dark:text-[#4ADE80]'
                        : hasExcess
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#15613B] dark:text-[#4ADE80]'
                    }`}
                  >
                    {prop.resolved
                      ? 'Resolved & Posted ✓'
                      : hasExcess
                        ? 'Excess Ghat Flagged · Hold Until Both Approve'
                        : 'Within Agreed Ghat ✓'}
                  </span>
                </div>

                {/* Plain-language Wastage Agent explanation */}
                <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] space-y-2">
                  <p className="text-sm font-medium leading-relaxed">
                    {hasExcess ? (
                      <>
                        Allowed <span className="font-mono font-semibold">{prop.allowedGhatPct}%</span> ={' '}
                        <span className="font-mono font-semibold">{mgToGramsStr(prop.allowedGhatMg)}</span> fine.
                        Actual <span className="font-mono font-semibold">{prop.actualLossPct}%</span> ={' '}
                        <span className="font-mono font-semibold">{mgToGramsStr(prop.actualLossMg)}</span> fine.{' '}
                        <span className="font-semibold text-[#B91C1C] dark:text-[#F87171]">
                          Excess {mgToGramsStr(prop.excessGhatMg)} fine, ≈ {formatINR(excessInr)} at today&apos;s rate
                        </span>
                        .
                      </>
                    ) : (
                      <>
                        Allowed <span className="font-mono font-semibold">{prop.allowedGhatPct}%</span> ={' '}
                        <span className="font-mono font-semibold">{mgToGramsStr(prop.allowedGhatMg)}</span> fine.
                        Actual <span className="font-mono font-semibold">{prop.actualLossPct}%</span> ={' '}
                        <span className="font-mono font-semibold">{mgToGramsStr(prop.actualLossMg)}</span> fine.
                        No excess loss!
                      </>
                    )}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E5DFD3] dark:border-[#262420] text-xs font-mono tabular-nums">
                    <div>
                      <span className="block text-[#57534E] dark:text-[#A8A29E]">Issued Fine</span>
                      <strong>{mgToGramsStr(prop.issuedFineMg)}</strong>
                    </div>
                    <div>
                      <span className="block text-[#57534E] dark:text-[#A8A29E]">Returned (Item+Scrap)</span>
                      <strong>{mgToGramsStr(prop.returnedFineMg)}</strong>
                    </div>
                    <div>
                      <span className="block text-[#57534E] dark:text-[#A8A29E]">Jeweller Status</span>
                      <strong>{prop.jewellerDecision}</strong>
                    </div>
                    <div>
                      <span className="block text-[#57534E] dark:text-[#A8A29E]">Karigar Status</span>
                      <strong>{prop.karigarDecision}</strong>
                    </div>
                  </div>
                </div>

                {/* Human Gate Buttons: Accept, Contest, Ask for re-weigh */}
                {!prop.resolved && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      Excess posts ONLY after both Jeweller and Karigar approve. Acting as:{' '}
                      <strong className="text-[#181715] dark:text-[#F5F2EB]">
                        {role === 'karigar' ? 'Karigar' : 'Jeweller'}
                      </strong>{' '}
                      (switch role at top or use either party button for demo).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          respondToGhatProposal(
                            prop.id,
                            role === 'karigar' ? 'karigar' : 'jeweller',
                            'ACCEPTED'
                          )
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#15613B] px-4 text-xs font-semibold text-white hover:bg-[#114E2F] cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {t('acceptBtn', language)} ({role === 'karigar' ? 'Karigar' : 'Jeweller'})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          respondToGhatProposal(
                            prop.id,
                            role === 'karigar' ? 'karigar' : 'jeweller',
                            'CONTESTED'
                          )
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#B91C1C] px-4 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] dark:text-[#F87171] dark:border-[#F87171] cursor-pointer"
                      >
                        <AlertTriangle className="h-4 w-4" />
                        <span>{t('contestBtn', language)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          respondToGhatProposal(
                            prop.id,
                            role === 'karigar' ? 'karigar' : 'jeweller',
                            'REWEIGH_REQUESTED'
                          )
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#D6D0C4] px-4 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:hover:bg-[#262420] cursor-pointer"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>{t('reweighBtn', language)}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* Record Finished Return & Scrap Form */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E5DFD3] dark:border-[#262420]">
          <Scale className="h-5 w-5 text-[#9A740E] dark:text-[#E7C65E]" />
          <h2 className="font-serif text-lg font-semibold">
            Record New Return & Scrap Weighing
          </h2>
        </div>

        {activeOrders.length === 0 ? (
          <p className="mt-4 text-sm text-[#57534E] dark:text-[#A8A29E]">
            All orders are settled. Issue a new gold lot to record returns.
          </p>
        ) : (
          <form onSubmit={handleSubmitReturn} className="mt-4 space-y-4">
            {formError && (
              <div role="alert" className="rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] p-3 text-xs font-semibold text-[#B91C1C]">
                {formError}
              </div>
            )}
            <div>
              <label htmlFor="ret-order" className="block text-xs font-semibold mb-1.5">
                Select Order
              </label>
              <select
                id="ret-order"
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              >
                {activeOrders.map((o) => {
                  const k = karigars.find((item) => item.id === o.karigarId);
                  return (
                    <option key={o.id} value={o.id}>
                      {o.code} — {k?.name} — {pickText(o.title, language)} (Agreed ghat {o.agreedGhatPct}%)
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 rounded-xl border border-[#E5DFD3] p-4 dark:border-[#262420]">
                <p className="text-xs font-semibold">1. Finished Piece(s) Returned</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="fin-wt" className="block text-[11px] text-[#57534E] dark:text-[#A8A29E] mb-1">
                      Weight (g)
                    </label>
                    <input
                      id="fin-wt"
                      type="text"
                      inputMode="decimal"
                      value={finishedGrams}
                      onChange={(e) => setFinishedGrams(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-2.5 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
                    />
                  </div>
                  <div>
                    <label htmlFor="fin-ppt" className="block text-[11px] text-[#57534E] dark:text-[#A8A29E] mb-1">
                      Touch (ppt)
                    </label>
                    <input
                      id="fin-ppt"
                      type="number"
                      min="100"
                      max="1000"
                      value={finishedPurity}
                      onChange={(e) => setFinishedPurity(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-2.5 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                    />
                  </div>
                </div>
                <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
                  Fine returned: {mgToGramsStr(finFineMg)}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-[#E5DFD3] p-4 dark:border-[#262420]">
                <p className="text-xs font-semibold">2. Filings / Scrap Returned</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="scr-wt" className="block text-[11px] text-[#57534E] dark:text-[#A8A29E] mb-1">
                      Weight (g)
                    </label>
                    <input
                      id="scr-wt"
                      type="text"
                      inputMode="decimal"
                      value={scrapGrams}
                      onChange={(e) => setScrapGrams(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-2.5 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
                    />
                  </div>
                  <div>
                    <label htmlFor="scr-ppt" className="block text-[11px] text-[#57534E] dark:text-[#A8A29E] mb-1">
                      Touch (ppt)
                    </label>
                    <input
                      id="scr-ppt"
                      type="number"
                      min="100"
                      max="1000"
                      value={scrapPurity}
                      onChange={(e) => setScrapPurity(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-2.5 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                    />
                  </div>
                </div>
                <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
                  Scrap fine: {mgToGramsStr(scrFineMg)}
                </p>
              </div>
            </div>

            {/* Live Expected vs Actual Loss Preview */}
            {previewRecon && selectedOrder && (
              <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <span className="block text-[#57534E] dark:text-[#A8A29E]">Fine Issued</span>
                  <strong className="text-sm">{mgToGramsStr(previewRecon.fineIssuedMg)}</strong>
                </div>
                <div>
                  <span className="block text-[#57534E] dark:text-[#A8A29E]">Allowed Ghat ({selectedOrder.agreedGhatPct}%)</span>
                  <strong className="text-sm">{mgToGramsStr(previewRecon.allowedGhatMg)}</strong>
                </div>
                <div>
                  <span className="block text-[#57534E] dark:text-[#A8A29E]">Preview Actual Loss</span>
                  <strong className="text-sm">
                    {mgToGramsStr(previewRecon.actualLossMg)} ({previewRecon.actualLossPct}%)
                  </strong>
                </div>
                <div>
                  <span className="block text-[#57534E] dark:text-[#A8A29E]">Excess Ghat</span>
                  <strong
                    className={`text-sm ${
                      previewRecon.excessGhatMg > 0
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#15613B] dark:text-[#4ADE80]'
                    }`}
                  >
                    {mgToGramsStr(previewRecon.excessGhatMg)} (
                    {formatINR(fineMgToInr(previewRecon.excessGhatMg, goldRate22k))})
                  </strong>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setScalePhotoUrl(
                      createSimulatedScalePhoto(finMg, finPpt, 'RETURN WEIGHING SCALE')
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C9A227] px-3.5 text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <span>Attach Scale Photo</span>
                </button>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional weighing note"
                  className="min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-xs dark:border-[#3A3732] dark:bg-[#121110]"
                />
              </div>
              <button
                type="submit"
                disabled={!canLogReturn}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#181715] px-5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] disabled:opacity-40 dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
              >
                {canLogReturn ? 'Log Return & Run Ghat Check' : 'Switch to Owner/Munim to Log Return'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
