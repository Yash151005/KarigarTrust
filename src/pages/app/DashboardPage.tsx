import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  FileCheck2,
  MessageCircle,
  PlusCircle,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { SHOP_CITY, SHOP_NAME } from '../../data/seedData';
import {
  assessDeadlineRisk,
  calculateKarigarBalance,
  computeKarigarTrustComponents,
  fineMgToInr,
  fineRateFrom22k,
  formatINR,
  mgToGramsStr,
} from '../../engine/math';
import { RolePermissions } from '../../engine/validation';
import { CATEGORY_LABELS, pickText, t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function DashboardPage() {
  const {
    language,
    role,
    activeKarigarId,
    setActiveKarigarId,
    goldRate22k,
    setGoldRate22k,
    karigars,
    orders,
    entries,
    disputes,
    settlements,
    propertyTestsReport,
    tamperedEntryId,
  } = useLedgerStore();

  const [rateDraft, setRateDraft] = useState(String(goldRate22k));

  // Compute deterministic balances for every karigar
  const karigarRows = karigars.map((k) => {
    const balance = calculateKarigarBalance(entries, k.id, new Date('2026-10-28T12:00:00Z'));
    const trust = computeKarigarTrustComponents(k, entries, settlements);
    return { karigar: k, balance, trust };
  });

  const totalFineOutMg = karigarRows.reduce(
    (sum, r) => sum + Math.max(0, r.balance.balanceFineMg),
    0
  );
  const totalValueInr = fineMgToInr(totalFineOutMg, goldRate22k);
  const fineRate24k = fineRateFrom22k(goldRate22k);

  const unconfirmedEntries = entries.filter((e) => e.status === 'AWAITING_COUNTERSIGN');
  const openDisputes = disputes.filter((d) => d.status === 'OPEN');

  const highRiskOrders = orders.filter((o) => {
    const k = karigars.find((item) => item.id === o.karigarId);
    if (!k) return false;
    return assessDeadlineRisk(o, k, karigars).level === 'HIGH';
  });

  // Concentration check (> 40% of total fine gold with one karigar)
  const highestConcentration = karigarRows.reduce<{
    name: string;
    pct: number;
    fineMg: number;
  } | null>((best, row) => {
    if (totalFineOutMg <= 0 || row.balance.balanceFineMg <= 0) return best;
    const pct = Math.round((row.balance.balanceFineMg / totalFineOutMg) * 100);
    if (!best || pct > best.pct) {
      return { name: row.karigar.name, pct, fineMg: row.balance.balanceFineMg };
    }
    return best;
  }, null);

  // ==========================================================
  // KARIGAR ROLE VIEW: Low-text-literacy, large touch targets
  // ==========================================================
  if (role === 'karigar') {
    const activeK =
      karigars.find((k) => k.id === activeKarigarId) || karigars[0];
    const kBalance = calculateKarigarBalance(
      entries,
      activeK.id,
      new Date('2026-10-28T12:00:00Z')
    );
    const kPendingConfirm = entries.filter(
      (e) => e.karigarId === activeK.id && e.status === 'AWAITING_COUNTERSIGN'
    );
    const kPendingSettlements = settlements.filter(
      (s) => s.karigarId === activeK.id && !s.karigarApproved
    );
    const kOpenDisputes = disputes.filter(
      (d) => d.karigarId === activeK.id && d.status === 'OPEN'
    );

    return (
      <div className="space-y-6">
        {/* Karigar selector for judges */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
          <div>
            <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
              {SHOP_NAME} · {SHOP_CITY}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-0.5">
              {language === 'en'
                ? `Namaste, ${activeK.name}`
                : `नमस्ते, ${activeK.nameDevanagari} जी`}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {karigars.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setActiveKarigarId(k.id)}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  activeK.id === k.id
                    ? 'border-[#C9A227] bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                    : 'border-[#D6D0C4] bg-white text-[#44403C] dark:border-[#2A2825] dark:bg-[#1A1917] dark:text-[#D6D3D1]'
                }`}
              >
                {language === 'en' ? k.name.split(' ')[0] : k.nameDevanagari.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Big clear fine gold summary card */}
        <div className="rounded-2xl border border-[#D6D0C4] bg-white p-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                {language === 'en'
                  ? 'Confirmed Gold Balance with You (Fine 24K)'
                  : language === 'hi'
                    ? 'आपके पास पक्का शुद्ध सोना (24K फाइन)'
                    : 'तुमच्याकडे असलेले पक्के शुद्ध सोने (24K फाइन)'}
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
                {mgToGramsStr(kBalance.balanceFineMg)}
              </p>
              <p className="mt-0.5 text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
                ≈ {formatINR(fineMgToInr(kBalance.balanceFineMg, goldRate22k))}
              </p>
            </div>
            <div className="sm:border-l sm:border-[#E5DFD3] sm:dark:border-[#2A2825] sm:pl-5 flex flex-col justify-center gap-1 text-sm">
              <p className="text-[#15613B] dark:text-[#4ADE80] font-semibold">
                {t('nothingFinalNote', language)}
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                {language === 'en'
                  ? 'You can view, confirm, or question every entry in your own language.'
                  : language === 'hi'
                    ? 'आप हर एंट्री अपनी भाषा में देख सकते हैं और गलत होने पर रोक सकते हैं।'
                    : 'तुम्ही प्रत्येक नोंद तुमच्या भाषेत पाहू शकता आणि चूक असल्यास थांबवू शकता.'}
              </p>
            </div>
          </div>
        </div>

        {/* Large Touch Action Tiles (Karigar-first UX) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Link
            to="/app/confirm"
            className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#C9A227] bg-white p-5 hover:bg-[#FCF9F0] dark:bg-[#1A1917] dark:hover:bg-[#22201C] min-h-[88px] transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#8A6608] dark:text-[#E7C65E]">
                <CheckSquare className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-semibold">
                  {t('navConfirm', language)} ({kPendingConfirm.length})
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                  {language === 'en'
                    ? 'WhatsApp OTP cards waiting for "Haan, sahi hai"'
                    : language === 'hi'
                      ? '"हाँ, सही है" पुष्टि के लिए लंबित कार्ड'
                      : '"हो, बरोबर आहे" संमतीसाठी प्रलंबित कार्ड'}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#9A740E]" />
          </Link>

          <Link
            to="/app/settlements"
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#D6D0C4] bg-white p-5 hover:bg-[#F6F3EC] dark:border-[#2A2825] dark:bg-[#1A1917] min-h-[88px] transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#15613B]/10 text-[#15613B] dark:text-[#4ADE80]">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-semibold">
                  {t('navSettlements', language)} ({kPendingSettlements.length})
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                  {language === 'en'
                    ? 'Check your majoori & approve closing statement'
                    : language === 'hi'
                      ? 'अपनी मजूरी देखें और हिसाब पक्का करें'
                      : 'तुमची मजुरी पहा आणि हिशोब मान्य करा'}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#57534E]" />
          </Link>

          <Link
            to="/app/chat"
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#D6D0C4] bg-white p-5 hover:bg-[#F6F3EC] dark:border-[#2A2825] dark:bg-[#1A1917] min-h-[88px] transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#15613B]/10 text-[#15613B] dark:text-[#4ADE80]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-semibold">{t('navChat', language)}</p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                  {language === 'en'
                    ? 'Send voice note in Hindi/Marathi to create a draft'
                    : language === 'hi'
                      ? 'हिंदी/मराठी में वॉइस नोट बोलकर ड्राफ्ट बनाएँ'
                      : 'हिंदी/मराठीमध्ये व्हॉइस नोटने मसुदा तयार करा'}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#57534E]" />
          </Link>

          <Link
            to="/app/trust"
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#D6D0C4] bg-white p-5 hover:bg-[#F6F3EC] dark:border-[#2A2825] dark:bg-[#1A1917] min-h-[88px] transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C9A227]/15 text-[#8A6608] dark:text-[#E7C65E]">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-semibold">{t('navTrust', language)}</p>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                  {language === 'en'
                    ? 'You own your work history — toggle sharing & QR'
                    : language === 'hi'
                      ? 'आपका काम, आपका रिकॉर्ड — शेयरिंग कंट्रोल और QR'
                      : 'तुमचे काम, तुमची नोंद — शेअरिंग नियंत्रण व QR'}
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#57534E]" />
          </Link>
        </div>

        {kOpenDisputes.length > 0 && (
          <div className="rounded-xl border border-[#B91C1C]/40 bg-[#FEF2F2] p-4 dark:bg-[#2A1515] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                  {kOpenDisputes.length} open dispute waiting for joint resolution
                </p>
                <p className="text-xs text-[#7F1D1D] dark:text-[#FECACA] mt-0.5">
                  You and the jeweller see the exact same counter-signed timeline.
                </p>
              </div>
            </div>
            <Link
              to="/app/disputes"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#B91C1C] px-4 text-xs font-semibold text-white whitespace-nowrap"
            >
              Open Neutral Timeline
            </Link>
          </div>
        )}
      </div>
    );
  }

  // ==========================================================
  // JEWELLER & NEUTRAL AUDITOR DASHBOARD VIEW
  // ==========================================================
  return (
    <div className="space-y-6">
      {/* Header Row with Shop Info & Editable 22K Gold Rate */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {SHOP_NAME} · {SHOP_CITY} ·{' '}
            {tamperedEntryId ? (
              <span className="text-[#B91C1C] dark:text-[#F87171] font-semibold">
                {t('ledgerTampered', language)}
              </span>
            ) : (
              <span className="text-[#15613B] dark:text-[#4ADE80] font-semibold">
                {propertyTestsReport.allPassed ? t('ledgerBalanced', language) : 'Check required'}
              </span>
            )}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
            {role === 'auditor'
              ? 'Neutral Audit Overview'
              : t('navDashboard', language)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Editable 22K Gold Rate */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(rateDraft);
              if (Number.isFinite(parsed) && parsed >= 1000) {
                setGoldRate22k(parsed);
              }
            }}
            className="flex items-center gap-2 rounded-lg border border-[#D6D0C4] bg-white px-3 py-1.5 dark:border-[#2A2825] dark:bg-[#1A1917]"
          >
            <label
              htmlFor="gold-rate-input"
              className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E] whitespace-nowrap"
            >
              {t('goldRateLabel', language)}
            </label>
            <span className="font-mono text-xs text-[#57534E]">₹</span>
            <input
              id="gold-rate-input"
              type="number"
              min={1000}
              max={50000}
              step={10}
              disabled={!RolePermissions.canEditShopRate(role)}
              value={rateDraft}
              onChange={(e) => {
                if (!RolePermissions.canEditShopRate(role)) return;
                setRateDraft(e.target.value);
                const val = Number(e.target.value);
                if (Number.isFinite(val) && val >= 1000) setGoldRate22k(val);
              }}
              className="w-20 bg-transparent font-mono text-sm font-semibold tabular-nums focus:outline-none disabled:opacity-60"
            />
            <span className="text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E] hidden sm:inline">
              (24K: {formatINR(fineRate24k)}/g{!RolePermissions.canEditShopRate(role) ? ' · Owner-only edit' : ''})
            </span>
          </form>

          {RolePermissions.canIssueGold(role) && (
            <Link
              to="/app/issue"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#181715] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2C2A27] dark:bg-[#C9A227] dark:text-[#181715] whitespace-nowrap"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{t('navIssue', language)}</span>
            </Link>
          )}
        </div>
      </div>

      {/* 4 KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#262420] dark:bg-[#1A1917]">
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {t('fineGoldOut', language)}
          </p>
          <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums">
            {mgToGramsStr(totalFineOutMg)}
          </p>
          <p className="mt-1 font-mono text-xs text-[#8A6608] dark:text-[#E7C65E] tabular-nums">
            {formatINR(totalValueInr)}
          </p>
        </div>

        <Link
          to="/app/orders"
          className="rounded-xl border border-[#E5DFD3] bg-white p-4 hover:border-[#C9A227] transition-colors dark:border-[#262420] dark:bg-[#1A1917]"
        >
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {t('ordersAtRisk', language)}
          </p>
          <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
            {highRiskOrders.length}
          </p>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
            Diwali rush · view risk →
          </p>
        </Link>

        <Link
          to="/app/confirm"
          className="rounded-xl border border-[#E5DFD3] bg-white p-4 hover:border-[#C9A227] transition-colors dark:border-[#262420] dark:bg-[#1A1917]"
        >
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {t('unconfirmedEntries', language)}
          </p>
          <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#A15C07] dark:text-[#FBBF24]">
            {unconfirmedEntries.length}
          </p>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
            Held outside balance →
          </p>
        </Link>

        <Link
          to="/app/disputes"
          className="rounded-xl border border-[#E5DFD3] bg-white p-4 hover:border-[#C9A227] transition-colors dark:border-[#262420] dark:bg-[#1A1917]"
        >
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {t('openDisputes', language)}
          </p>
          <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
            {openDisputes.length}
          </p>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
            Neutral replay ready →
          </p>
        </Link>
      </section>

      {/* Gold at Risk Widget (Days Outstanding + Concentration Warning) */}
      <section className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5DFD3] dark:border-[#262420]">
          <div>
            <h2 className="font-serif text-lg font-semibold">
              {t('goldAtRiskTitle', language)}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Calculated strictly from counter-signed fine gold balances (integer mg).
            </p>
          </div>
          <Link
            to="/app/developer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15613B] dark:text-[#4ADE80] hover:underline"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Verify SHA-256 Chain</span>
          </Link>
        </div>

        {highestConcentration && highestConcentration.pct > 40 && (
          <div className="mt-4 rounded-lg border border-[#A15C07]/40 bg-[#FFFBEB] p-3.5 text-xs text-[#78350F] dark:border-[#FBBF24]/30 dark:bg-[#291F0B] dark:text-[#FDE68A] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#A15C07] dark:text-[#FBBF24]" />
            <div>
              <p className="font-semibold">{t('concentrationWarning', language)}</p>
              <p className="mt-0.5 font-mono">
                {highestConcentration.name}: {highestConcentration.pct}% (
                {mgToGramsStr(highestConcentration.fineMg)} ≈{' '}
                {formatINR(fineMgToInr(highestConcentration.fineMg, goldRate22k))})
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-3">
          {karigarRows.map(({ karigar, balance }) => {
            const sharePct =
              totalFineOutMg > 0 && balance.balanceFineMg > 0
                ? Math.round((balance.balanceFineMg / totalFineOutMg) * 100)
                : 0;
            return (
              <div key={karigar.id} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">
                      {language === 'en' ? karigar.name : karigar.nameDevanagari}
                    </span>
                    <span className="text-[#57534E] dark:text-[#A8A29E]">·</span>
                    <span className="font-mono text-[#57534E] dark:text-[#A8A29E]">
                      {balance.oldestUnsettledDays > 0
                        ? `${balance.oldestUnsettledDays} ${t('daysOutstanding', language)}`
                        : '0 days outstanding'}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums flex items-center gap-2">
                    <span className="font-semibold">
                      {mgToGramsStr(balance.balanceFineMg)}
                    </span>
                    <span className="text-[#57534E] dark:text-[#A8A29E]">
                      ({sharePct}%)
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-[#EFECE4] dark:bg-[#262420] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      sharePct > 40
                        ? 'bg-[#A15C07] dark:bg-[#FBBF24]'
                        : 'bg-[#C9A227]'
                    }`}
                    style={{ width: `${Math.min(100, sharePct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Karigar Accounts List with Balance & Transparent Trust Components */}
      <section className="rounded-xl border border-[#E5DFD3] bg-white dark:border-[#262420] dark:bg-[#1A1917] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5DFD3] dark:border-[#262420] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold">
              {t('karigarLedgerList', language)}
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Every balance counts only counter-signed entries; trust components are transparent, never an opaque score.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link to="/app/return" className="font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:underline flex items-center gap-1">
              <Scale className="h-3.5 w-3.5" /> Record Return
            </Link>
            <Link to="/app/settlements" className="font-semibold text-[#15613B] dark:text-[#4ADE80] hover:underline flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Settlements
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5DFD3] bg-[#F6F3EC] text-xs font-semibold text-[#57534E] dark:border-[#262420] dark:bg-[#151412] dark:text-[#A8A29E]">
                <th className="px-5 py-3">Karigar</th>
                <th className="px-4 py-3 text-right">Fine Balance</th>
                <th className="px-4 py-3 text-right">₹ Value</th>
                <th className="px-4 py-3">Trust Components</th>
                <th className="px-4 py-3">Queue</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
              {karigarRows.map(({ karigar, balance, trust }) => (
                <tr
                  key={karigar.id}
                  className="hover:bg-[#FAF8F4] dark:hover:bg-[#201E1B] transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-semibold">
                      {language === 'en' ? karigar.name : karigar.nameDevanagari}
                    </div>
                    <div className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      {karigar.yearsWithShop > 0
                        ? `${karigar.yearsWithShop} yrs`
                        : 'New artisan'}{' '}
                      ·{' '}
                      {karigar.specialties
                        .map((c) => pickText(CATEGORY_LABELS[c], language))
                        .join(', ')}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                    {mgToGramsStr(balance.balanceFineMg)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-[#57534E] dark:text-[#A8A29E] tabular-nums whitespace-nowrap">
                    {formatINR(fineMgToInr(balance.balanceFineMg, goldRate22k))}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    {trust.hasHistory && trust.onTimeRatePct !== null ? (
                      <div className="space-y-0.5 font-mono">
                        <div>
                          On-time: <span className="font-semibold">{trust.onTimeRatePct}%</span> ({trust.onTimeCompleted}/{trust.totalCompleted})
                        </div>
                        <div className="text-[#57534E] dark:text-[#A8A29E]">
                          Avg ghat diff:{' '}
                          <span
                            className={
                              (trust.avgGhatVsAgreedPct ?? 0) <= 0
                                ? 'text-[#15613B] dark:text-[#4ADE80]'
                                : 'text-[#A15C07] dark:text-[#FBBF24]'
                            }
                          >
                            {(trust.avgGhatVsAgreedPct ?? 0) > 0 ? '+' : ''}
                            {trust.avgGhatVsAgreedPct}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[#57534E] dark:text-[#A8A29E]">
                        No history yet (trial order)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                    {balance.contestedCount > 0 ? (
                      <span className="font-semibold text-[#B91C1C] dark:text-[#F87171]">
                        {balance.contestedCount} contested
                      </span>
                    ) : balance.unconfirmedCount > 0 ? (
                      <span className="font-semibold text-[#A15C07] dark:text-[#FBBF24]">
                        {balance.unconfirmedCount} awaiting confirm
                      </span>
                    ) : (
                      <span className="text-[#15613B] dark:text-[#4ADE80] font-semibold">
                        Clean ✓
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <Link
                      to={`/app/trust?karigar=${karigar.id}`}
                      className="text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:underline"
                    >
                      Profile →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
