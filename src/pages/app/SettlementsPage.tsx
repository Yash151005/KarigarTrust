import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  IndianRupee,
  RefreshCw,
} from 'lucide-react';
import {
  calculatePaymentDelayDays,
  formatINR,
  mgToGramsStr,
} from '../../engine/math';
import { RolePermissions } from '../../engine/validation';
import { pickText, t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function SettlementsPage() {
  const {
    language,
    role,
    karigars,
    orders,
    settlements,
    createOrRefreshSettlement,
    approveSettlement,
    markSettlementPaid,
  } = useLedgerStore();

  const canApproveShop = RolePermissions.canApproveSettlementAsShop(role);
  const isReadOnly = RolePermissions.isReadOnly(role);

  const [selectedOrderToDraft, setSelectedOrderToDraft] = useState(
    orders.find((o) => o.status !== 'SETTLED')?.id || orders[0]?.id || ''
  );
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            {t('settlementTitle', language)}
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            {t('bothMustApprove', language)}
          </p>
        </div>

        {/* Draft Closing Statement for any order */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select order to draft settlement"
            value={selectedOrderToDraft}
            onChange={(e) => setSelectedOrderToDraft(e.target.value)}
            className="min-h-[42px] rounded-lg border border-[#D6D0C4] bg-white px-3 text-xs font-medium dark:border-[#3A3732] dark:bg-[#1A1917]"
          >
            {orders.map((o) => {
              const k = karigars.find((item) => item.id === o.karigarId);
              return (
                <option key={o.id} value={o.id}>
                  {o.code} ({k?.name})
                </option>
              );
            })}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!selectedOrderToDraft) return;
              const s = createOrRefreshSettlement(selectedOrderToDraft);
              setNotice(`Drafted closing statement ${s.id} from counter-signed entries.`);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Draft Statement</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-3.5 text-xs font-semibold text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC]"
        >
          {notice}
        </div>
      )}

      {settlements.length === 0 ? (
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center text-sm text-[#57534E] dark:border-[#262420] dark:bg-[#1A1917] dark:text-[#A8A29E]">
          No settlement statements drafted yet. Select an order above and click Draft Statement.
        </div>
      ) : (
        <div className="space-y-5">
          {settlements.map((st) => {
            const order = orders.find((o) => o.id === st.orderId);
            const karigar = karigars.find((k) => k.id === st.karigarId);
            const delayDays = calculatePaymentDelayDays(st.paymentDueDate, st.paidAt);

            return (
              <article
                key={st.id}
                className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-5 dark:border-[#262420] dark:bg-[#1A1917]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#EFECE4] dark:border-[#262420]">
                  <div>
                    <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
                      {st.id} · Order {order?.code} · Rate ₹{st.goldRate22kPerGram}/g (22K)
                    </p>
                    <h2 className="font-serif text-xl font-semibold mt-0.5">
                      {karigar?.name} ({karigar?.nameDevanagari}) —{' '}
                      {order ? pickText(order.title, language) : st.orderId}
                    </h2>
                  </div>

                  <div className="text-right">
                    {st.status === 'SETTLED' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15613B] dark:text-[#4ADE80]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Both Approved · Settled ✓</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A15C07] dark:text-[#FBBF24]">
                        <Clock className="h-4 w-4" />
                        <span>Awaiting Both Approvals</span>
                      </span>
                    )}
                    <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      Payment delay tracker:{' '}
                      <strong
                        className={
                          delayDays > 0 && !st.paidAt
                            ? 'text-[#B91C1C] dark:text-[#F87171]'
                            : 'text-[#15613B] dark:text-[#4ADE80]'
                        }
                      >
                        {st.paidAt ? `Paid (${delayDays}d delay)` : `${delayDays} days past due`}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Gold & Cash Breakdown Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Gold Position */}
                  <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] space-y-2 text-xs font-mono tabular-nums">
                    <p className="font-sans font-semibold text-sm mb-2">
                      Fine Gold Position (24K eq.)
                    </p>
                    <div className="flex justify-between">
                      <span className="text-[#57534E] dark:text-[#A8A29E]">Fine Issued</span>
                      <span>{mgToGramsStr(st.fineIssuedMg)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#57534E] dark:text-[#A8A29E]">− Finished Returned</span>
                      <span>{mgToGramsStr(st.fineReturnedItemsMg)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#57534E] dark:text-[#A8A29E]">− Scrap / Filings</span>
                      <span>{mgToGramsStr(st.fineReturnedScrapMg)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#57534E] dark:text-[#A8A29E]">− Approved Ghat</span>
                      <span>{mgToGramsStr(st.approvedGhatDeductionMg)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#D6D0C4] dark:border-[#2E2C28] text-sm font-bold">
                      <span>
                        {st.netGoldPositionMg > 0
                          ? 'Gold Owed by Karigar'
                          : st.netGoldPositionMg < 0
                            ? 'Gold Owed to Karigar'
                            : 'Net Gold Position'}
                      </span>
                      <span className="text-[#15613B] dark:text-[#4ADE80]">
                        {mgToGramsStr(Math.abs(st.netGoldPositionMg))}
                      </span>
                    </div>
                  </div>

                  {/* Majoori (Labour) & Cash Position */}
                  <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] space-y-2 text-xs font-mono tabular-nums">
                    <p className="font-sans font-semibold text-sm mb-2">
                      Majoori (Labour) & Cash Settlement
                    </p>
                    <div className="flex justify-between">
                      <span className="text-[#57534E] dark:text-[#A8A29E]">Gross Majoori Due</span>
                      <span>{formatINR(st.labourGrossInr)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#57534E] dark:text-[#A8A29E]">
                        − Approved Excess Ghat Deduction
                      </span>
                      <span>{formatINR(st.ghatDeductionInr)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#D6D0C4] dark:border-[#2E2C28] text-sm font-bold">
                      <span>Net Majoori Payable to Karigar</span>
                      <span className="text-[#8A6608] dark:text-[#E7C65E]">
                        {formatINR(st.netCashPayableInr)}
                      </span>
                    </div>
                    <p className="font-sans text-[11px] text-[#57534E] dark:text-[#A8A29E] pt-1">
                      Payment due date: {st.paymentDueDate}. Late payments are recorded transparently on the ledger.
                    </p>
                  </div>
                </div>

                {/* Two-Sided Approval Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFECE4] dark:border-[#262420]">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={st.jewellerApproved || !canApproveShop}
                      onClick={() => {
                        approveSettlement(st.id, 'jeweller');
                        setNotice(`Owner (Jeweller) approved ${st.id}.`);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                        st.jewellerApproved
                          ? 'bg-[#15613B]/15 text-[#15613B] dark:text-[#4ADE80] cursor-default'
                          : !canApproveShop
                            ? 'bg-[#E5DFD3] text-[#57534E] dark:bg-[#262420] dark:text-[#A8A29E] cursor-not-allowed'
                            : 'bg-[#181715] text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715]'
                      }`}
                    >
                      <FileCheck2 className="h-4 w-4" />
                      <span>
                        {st.jewellerApproved
                          ? 'Owner Approved ✓'
                          : role === 'munim'
                            ? 'Owner Approval Required (Munim Blocked)'
                            : t('approveAsJeweller', language)}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={st.karigarApproved || isReadOnly}
                      onClick={() => {
                        approveSettlement(st.id, 'karigar');
                        setNotice(
                          `Karigar (${karigar?.name}) approved ${st.id}. Closing entries sealed into SHA-256 ledger!`
                        );
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                        st.karigarApproved
                          ? 'bg-[#15613B]/15 text-[#15613B] dark:text-[#4ADE80] cursor-default'
                          : isReadOnly
                            ? 'bg-[#E5DFD3] text-[#57534E] dark:bg-[#262420] dark:text-[#A8A29E] cursor-not-allowed'
                            : 'bg-[#15613B] text-white hover:bg-[#114E2F]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {st.karigarApproved
                          ? 'Karigar Approved ✓'
                          : t('approveAsKarigar', language)}
                      </span>
                    </button>
                  </div>

                  {st.status === 'SETTLED' && !st.paidAt && canApproveShop && (
                    <button
                      type="button"
                      onClick={() => {
                        markSettlementPaid(st.id);
                        setNotice(`Recorded majoori payout of ${formatINR(st.netCashPayableInr)}.`);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#C9A227] px-4 text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:bg-[#C9A227]/10 cursor-pointer"
                    >
                      <IndianRupee className="h-4 w-4" />
                      <span>Mark Majoori Paid (UPI / Cash)</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
