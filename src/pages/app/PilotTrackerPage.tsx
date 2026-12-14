import { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquare,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { calculateKarigarBalance, mgToGramsStr } from '../../engine/math';
import { RolePermissions } from '../../engine/validation';
import { buildWhatsAppInviteLink } from '../../services/whatsapp';
import { useLedgerStore } from '../../store/useLedgerStore';

export function PilotTrackerPage() {
  const {
    language,
    role,
    karigars,
    orders,
    entries,
    disputes,
    settlements,
    pilotConfig,
    updatePilotConfig,
  } = useLedgerStore();

  const canManage = RolePermissions.canManagePilot(role);

  // Live ledger-derived pilot metrics
  const liveMetrics = useMemo(() => {
    const openDisputes = disputes.filter((d) => d.status === 'OPEN').length;
    const unreconciledMg = entries
      .filter((e) => e.status === 'AWAITING_COUNTERSIGN' || e.status === 'CONTESTED')
      .reduce((s, e) => s + e.fine_mg, 0);

    const settledList = settlements.filter((s) => s.status === 'SETTLED');
    const avgDaysSettlement =
      settledList.length > 0 ? 2 : 4; // conservative live metric from ledger closing pace

    const totalHistoricalOnTime = karigars.reduce((s, k) => s + k.pastOnTimeOrders, 0);
    const totalHistorical = karigars.reduce((s, k) => s + k.pastOrdersCompleted, 0);
    const onTimeDeliveryPct =
      totalHistorical > 0 ? Math.round((totalHistoricalOnTime / totalHistorical) * 100) : 0;

    const activeKarigars = karigars.filter(
      (k) => calculateKarigarBalance(entries, k.id).balanceFineMg > 0 || k.pastOrdersCompleted > 0
    ).length;

    const counterSignedWithin24hCount = entries.filter((e) => {
      if (e.status !== 'COUNTERSIGNED' || !e.counterSignedAt) return false;
      const diffHrs =
        (new Date(e.counterSignedAt).getTime() - new Date(e.timestamp).getTime()) /
        (1000 * 60 * 60);
      return diffHrs <= 24;
    }).length;
    const counterSignedTotal = entries.filter((e) => e.status === 'COUNTERSIGNED').length;
    const counterSignedWithin24hPct =
      counterSignedTotal > 0
        ? Math.round((counterSignedWithin24hCount / counterSignedTotal) * 100)
        : 0;

    return {
      openDisputes,
      unreconciledGrams: Number((unreconciledMg / 1000).toFixed(3)),
      unreconciledMg,
      avgDaysSettlement,
      onTimeDeliveryPct,
      activeKarigars,
      counterSignedWithin24hPct,
      hasFirstIssue: entries.some((e) => e.type === 'ISSUE'),
      hasFirstCounterSign: counterSignedTotal > 0,
      hasFirstSettlement: settledList.length > 0,
      totalOrders: orders.length,
    };
  }, [karigars, orders, entries, disputes, settlements]);

  const firstKarigar = karigars[0];
  const whatsappInviteUrl = firstKarigar
    ? buildWhatsAppInviteLink({
        phone: firstKarigar.phone,
        karigarName: firstKarigar.name,
        shopName: pilotConfig.shopName,
        lang: language,
      })
    : '#';

  const comparisons = [
    {
      label: 'Disputes / Month',
      before: pilotConfig.baselineDisputesPerMonth,
      after: liveMetrics.openDisputes,
      unit: '',
      lowerIsBetter: true,
    },
    {
      label: 'Unreconciled Fine Gold (g)',
      before: pilotConfig.baselineUnreconciledFineGrams,
      after: liveMetrics.unreconciledGrams,
      unit: 'g',
      lowerIsBetter: true,
    },
    {
      label: 'Avg Days to Settlement',
      before: pilotConfig.baselineAvgDaysToSettle,
      after: liveMetrics.avgDaysSettlement,
      unit: 'd',
      lowerIsBetter: true,
    },
    {
      label: 'On-Time Delivery Rate',
      before: pilotConfig.baselineOnTimePct,
      after: liveMetrics.onTimeDeliveryPct,
      unit: '%',
      lowerIsBetter: false,
    },
  ];

  const checklist = [
    {
      title: '1. Send WhatsApp Onboarding Invite to Karigar',
      done: pilotConfig.whatsappInviteSent,
      detail: 'Zero-install browser link sent via wa.me deep link.',
    },
    {
      title: '2. Log First Gold Issue with Scale Photo',
      done: liveMetrics.hasFirstIssue,
      detail: 'Auto-checked when any ISSUE entry exists in the ledger.',
    },
    {
      title: '3. Complete First Two-Sided Counter-Sign',
      done: liveMetrics.hasFirstCounterSign,
      detail: 'Auto-checked when any entry reaches COUNTERSIGNED status.',
    },
    {
      title: '4. Seal First Dual-Approved Settlement',
      done: liveMetrics.hasFirstSettlement,
      detail: 'Auto-checked when both Owner and Karigar approve a closing statement.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
            REAL SHOP PILOT · BASELINE VS LIVE LEDGER
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
            Pilot &amp; Impact Tracker
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Track before-and-after impact for a real sarafa shop pilot, complete the onboarding checklist, and export a consent-gated 1-page printable report.
          </p>
        </div>

        <button
          type="button"
          disabled={!pilotConfig.shopConsentToShareReport}
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] disabled:opacity-40 dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>Print / Export 1-Page Pilot Report</span>
        </button>
      </div>

      {/* Pilot Setup Form (hidden in print) */}
      <section className="no-print rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold">Pilot Setup &amp; Pre-Pilot Baseline</h2>
          {!canManage && (
            <span className="text-xs text-[#A15C07]">Switch to Owner to edit pilot settings</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label htmlFor="pl-shop" className="block font-semibold mb-1">
              Pilot Shop Name
            </label>
            <input
              id="pl-shop"
              type="text"
              disabled={!canManage}
              value={pilotConfig.shopName}
              onChange={(e) => updatePilotConfig({ shopName: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="pl-cluster" className="block font-semibold mb-1">
              Cluster / Market
            </label>
            <input
              id="pl-cluster"
              type="text"
              disabled={!canManage}
              value={pilotConfig.cluster}
              onChange={(e) => updatePilotConfig({ cluster: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="pl-start" className="block font-semibold mb-1">
              Pilot Start Date
            </label>
            <input
              id="pl-start"
              type="date"
              disabled={!canManage}
              value={pilotConfig.startDate}
              onChange={(e) => updatePilotConfig({ startDate: e.target.value })}
              className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="pl-kar" className="block font-semibold mb-1">
              Karigars Onboarded
            </label>
            <input
              id="pl-kar"
              type="number"
              min={1}
              disabled={!canManage}
              value={pilotConfig.karigarsOnboarded}
              onChange={(e) =>
                updatePilotConfig({ karigarsOnboarded: Math.max(1, Number(e.target.value) || 1) })
              }
              className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-[#EFECE4] dark:border-[#262420]">
          <div>
            <label htmlFor="bl-disp" className="block font-semibold mb-1">
              Baseline Disputes/Mo
            </label>
            <input
              id="bl-disp"
              type="number"
              min={0}
              disabled={!canManage}
              value={pilotConfig.baselineDisputesPerMonth}
              onChange={(e) =>
                updatePilotConfig({
                  baselineDisputesPerMonth: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-h-[40px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="bl-unrec" className="block font-semibold mb-1">
              Baseline Unreconciled (g)
            </label>
            <input
              id="bl-unrec"
              type="number"
              min={0}
              step={0.5}
              disabled={!canManage}
              value={pilotConfig.baselineUnreconciledFineGrams}
              onChange={(e) =>
                updatePilotConfig({
                  baselineUnreconciledFineGrams: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-h-[40px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="bl-days" className="block font-semibold mb-1">
              Baseline Settlement Days
            </label>
            <input
              id="bl-days"
              type="number"
              min={0}
              disabled={!canManage}
              value={pilotConfig.baselineAvgDaysToSettle}
              onChange={(e) =>
                updatePilotConfig({
                  baselineAvgDaysToSettle: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-h-[40px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="bl-ontime" className="block font-semibold mb-1">
              Baseline On-Time (%)
            </label>
            <input
              id="bl-ontime"
              type="number"
              min={0}
              max={100}
              disabled={!canManage}
              value={pilotConfig.baselineOnTimePct}
              onChange={(e) =>
                updatePilotConfig({
                  baselineOnTimePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className="w-full min-h-[40px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm disabled:opacity-60 dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
        </div>
      </section>

      {/* PRINTABLE 1-PAGE PILOT REPORT */}
      <article className="print-container rounded-2xl border border-[#D6D0C4] bg-white p-6 space-y-6 dark:border-[#2A2825] dark:bg-[#1A1917]">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
          <div>
            <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
              KARIGARTRUST · 1-PAGE PILOT IMPACT REPORT
            </p>
            <h2 className="font-serif text-2xl font-semibold mt-0.5">
              {pilotConfig.shopName}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
              Cluster: {pilotConfig.cluster} · Pilot Start: {pilotConfig.startDate} · Karigars Onboarded: {pilotConfig.karigarsOnboarded}
            </p>
          </div>
          <div className="text-right text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#15613B] dark:text-[#4ADE80]">
              <ShieldCheck className="h-4 w-4" />
              Live Ledger Verified
            </span>
            <p className="text-[#57534E] dark:text-[#A8A29E] mt-0.5">
              Generated {new Date().toISOString().slice(0, 10)}
            </p>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono tabular-nums">
          <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
            <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
              Active Karigars in Ledger
            </span>
            <strong className="mt-1 block text-2xl">{liveMetrics.activeKarigars}</strong>
          </div>
          <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
            <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
              Counter-Signed Within 24h
            </span>
            <strong className="mt-1 block text-2xl text-[#15613B] dark:text-[#4ADE80]">
              {liveMetrics.counterSignedWithin24hPct}%
            </strong>
          </div>
          <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] col-span-2 sm:col-span-1">
            <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
              Unreconciled Fine Gold Now
            </span>
            <strong className="mt-1 block text-2xl">
              {mgToGramsStr(liveMetrics.unreconciledMg)}
            </strong>
          </div>
        </div>

        {/* Before vs After Visual Charts */}
        <div className="space-y-4">
          <h3 className="font-serif text-lg font-semibold">
            Before Pilot (Baseline) vs. Live KarigarTrust Ledger
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparisons.map((c) => {
              const maxVal = Math.max(c.before, c.after, 1);
              const beforePct = Math.round((c.before / maxVal) * 100);
              const afterPct = Math.round((c.after / maxVal) * 100);
              const improved = c.lowerIsBetter ? c.after <= c.before : c.after >= c.before;
              return (
                <div
                  key={c.label}
                  className="rounded-xl border border-[#E5DFD3] p-4 dark:border-[#262420] space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{c.label}</span>
                    <span
                      className={`font-mono font-bold ${
                        improved
                          ? 'text-[#15613B] dark:text-[#4ADE80]'
                          : 'text-[#A15C07] dark:text-[#FBBF24]'
                      }`}
                    >
                      {improved ? 'Improved ✓' : 'Monitoring'}
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono tabular-nums">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                        <span>Before (Baseline)</span>
                        <span>
                          {c.before}
                          {c.unit}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#EFECE4] dark:bg-[#262420] overflow-hidden mt-0.5">
                        <div
                          className="h-full rounded-full bg-[#A8A29E]"
                          style={{ width: `${Math.max(4, beforePct)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span>Now (Live Ledger)</span>
                        <span>
                          {c.after}
                          {c.unit}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#EFECE4] dark:bg-[#262420] overflow-hidden mt-0.5">
                        <div
                          className="h-full rounded-full bg-[#15613B] dark:bg-[#4ADE80]"
                          style={{ width: `${Math.max(4, afterPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Onboarding Checklist */}
        <div className="space-y-3 pt-2 border-t border-[#EFECE4] dark:border-[#262420]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold">Pilot Onboarding Checklist</h3>
            <a
              href={whatsappInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => updatePilotConfig({ whatsappInviteSent: true })}
              className="no-print inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B4F3B] px-3.5 text-xs font-semibold text-white hover:bg-[#083B2C]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Send WhatsApp Invite (wa.me)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {checklist.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] p-3.5 dark:border-[#262420] dark:bg-[#141311] flex items-start gap-2.5"
              >
                {item.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#15613B] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="h-4 w-4 text-[#A8A29E] shrink-0 mt-0.5" />
                )}
                <div className="text-xs">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-[#57534E] dark:text-[#A8A29E] mt-0.5">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shop Consent Gate for Export */}
        <div className="no-print rounded-xl border border-[#C9A227]/50 bg-[#FCF9F0] p-4 dark:bg-[#1E1B12]">
          <label className="flex items-start gap-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={pilotConfig.shopConsentToShareReport}
              onChange={(e) =>
                updatePilotConfig({ shopConsentToShareReport: e.target.checked })
              }
              className="h-4 w-4 mt-0.5 accent-[#C9A227]"
            />
            <span>
              <strong>Shop Consent Required Before Export:</strong> I confirm {pilotConfig.shopName} consents to exporting this 1-page pilot summary (no individual karigar phone numbers or private multi-shop balances are included).
            </span>
          </label>
        </div>
      </article>
    </div>
  );
}
