import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ClipboardList,
  Download,
  FlaskConical,
  Lock,
  PlusCircle,
  Quote,
  Trash2,
} from 'lucide-react';
import { FieldNote } from '../../engine/types';
import { checkRateLimit, escapeCsvCell, RolePermissions } from '../../engine/validation';
import { useLedgerStore } from '../../store/useLedgerStore';

const COMMON_PAINS = [
  'Weight mismatch at return',
  'Verbal ghat disagreement',
  'Purity / touch confusion',
  'Delayed majoori payment',
  'Festival deadline missed',
  'Paper khata lost / illegible',
];

const FEATURE_OPTIONS = [
  'Scale-Display Photo Proof',
  'Zero-Install WhatsApp OTP Link',
  'Two-Sided Excess Ghat Hold',
  'Dual-Approval Settlement + Delay Tracker',
  'Voice / Hinglish Intake Parser',
  'SHA-256 Tamper-Evident Audit Chain',
  'Karigar-Owned Portable Trust Profile',
];

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
}

export function FieldNotesPage() {
  const {
    role,
    fieldNotes,
    addFieldNote,
    updateFieldNoteStatus,
    deleteFieldNote,
    loadSampleFieldNotes,
    clearSampleFieldNotes,
  } = useLedgerStore();

  const canAccess = RolePermissions.canAccessFieldNotes(role);

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [cluster, setCluster] = useState('Laxmi Road, Pune');
  const [respondentRole, setRespondentRole] = useState<'jeweller' | 'karigar'>('jeweller');
  const [yearsInTrade, setYearsInTrade] = useState('15');
  const [counterpartyCount, setCounterpartyCount] = useState('8');
  const [monthlyGoldVolumeGrams, setMonthlyGoldVolumeGrams] = useState('350');
  const [currentTracking, setCurrentTracking] = useState('Paper khata & loose slips');
  const [usualGhatByDesign, setUsualGhatByDesign] = useState('Chain 1.0%, Bangle 1.5%, Filigree 2.5%');
  const [disputesPerYear, setDisputesPerYear] = useState('5');
  const [avgPaymentDelayDays, setAvgPaymentDelayDays] = useState('14');
  const [biggestPain, setBiggestPain] = useState(COMMON_PAINS[0]);
  const [customPain, setCustomPain] = useState('');
  const [willingnessToPayInr, setWillingnessToPayInr] = useState('999');
  const [quotes, setQuotes] = useState('');
  const [productChangeCaused, setProductChangeCaused] = useState('');
  const [linkedFeature, setLinkedFeature] = useState(FEATURE_OPTIONS[0]);
  const [changeStatus, setChangeStatus] = useState<FieldNote['changeStatus']>('Idea');
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [includeSampleInInsights, setIncludeSampleInInsights] = useState(false);

  const realNotes = useMemo(() => fieldNotes.filter((n) => !n.isSample), [fieldNotes]);
  const sampleNotes = useMemo(() => fieldNotes.filter((n) => n.isSample), [fieldNotes]);
  const activeNotes = includeSampleInInsights ? fieldNotes : realNotes;

  const insights = useMemo(() => {
    if (activeNotes.length === 0) return null;
    const avgDisputes = Number(
      (
        activeNotes.reduce((s, n) => s + n.disputesPerYear, 0) / activeNotes.length
      ).toFixed(1)
    );
    const medianDelay = computeMedian(activeNotes.map((n) => n.avgPaymentDelayDays));

    const painMap = new Map<string, number>();
    for (const n of activeNotes) {
      const key = n.biggestPain.trim() || 'Unspecified';
      painMap.set(key, (painMap.get(key) || 0) + 1);
    }
    const topPains = Array.from(painMap.entries()).sort((a, b) => b[1] - a[1]);

    const wtpBuckets = [
      { label: '₹0 (Free only)', count: 0 },
      { label: '₹1 – ₹499/mo', count: 0 },
      { label: '₹500 – ₹999/mo', count: 0 },
      { label: '₹1,000 – ₹1,999/mo', count: 0 },
      { label: '₹2,000+/mo', count: 0 },
    ];
    for (const n of activeNotes) {
      if (n.willingnessToPayInr <= 0) wtpBuckets[0].count += 1;
      else if (n.willingnessToPayInr < 500) wtpBuckets[1].count += 1;
      else if (n.willingnessToPayInr < 1000) wtpBuckets[2].count += 1;
      else if (n.willingnessToPayInr < 2000) wtpBuckets[3].count += 1;
      else wtpBuckets[4].count += 1;
    }

    const timeline = activeNotes.filter((n) => n.productChangeCaused.trim().length > 0);
    return { avgDisputes, medianDelay, topPains, wtpBuckets, timeline };
  }, [activeNotes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    const rl = checkRateLimit('add_field_note', 15, 60_000);
    if (!rl.allowed) {
      setFormMsg(`Rate limit reached. Please wait ${rl.retryAfterSec}s.`);
      return;
    }

    const finalPain = customPain.trim() || biggestPain;
    addFieldNote({
      date,
      cluster: cluster.trim() || 'Pune Sarafa',
      role: respondentRole,
      yearsInTrade: Math.max(0, Number(yearsInTrade) || 0),
      counterpartyCount: Math.max(0, Number(counterpartyCount) || 0),
      monthlyGoldVolumeGrams: Math.max(0, Number(monthlyGoldVolumeGrams) || 0),
      currentTracking: currentTracking.trim(),
      usualGhatByDesign: usualGhatByDesign.trim(),
      disputesPerYear: Math.max(0, Number(disputesPerYear) || 0),
      avgPaymentDelayDays: Math.max(0, Number(avgPaymentDelayDays) || 0),
      biggestPain: finalPain,
      willingnessToPayInr: Math.max(0, Number(willingnessToPayInr) || 0),
      quotes: quotes.trim(),
      productChangeCaused: productChangeCaused.trim(),
      linkedFeature,
      changeStatus,
    });
    setQuotes('');
    setProductChangeCaused('');
    setCustomPain('');
    setFormMsg('Field interview saved! Landing page MSME Validation & Insights updated live.');
  };

  const handleExportCsv = () => {
    const headers = [
      'id',
      'is_sample',
      'date',
      'cluster',
      'role',
      'years_in_trade',
      'counterparty_count',
      'monthly_gold_g',
      'current_tracking',
      'usual_ghat_by_design',
      'disputes_per_year',
      'avg_payment_delay_days',
      'biggest_pain',
      'wtp_inr_per_month',
      'quotes',
      'product_change_caused',
      'linked_feature',
      'change_status',
    ];
    const rows = fieldNotes.map((n) =>
      [
        n.id,
        n.isSample ? 'SAMPLE' : 'REAL',
        n.date,
        n.cluster,
        n.role,
        n.yearsInTrade,
        n.counterpartyCount,
        n.monthlyGoldVolumeGrams,
        n.currentTracking,
        n.usualGhatByDesign,
        n.disputesPerYear,
        n.avgPaymentDelayDays,
        n.biggestPain,
        n.willingnessToPayInr,
        n.quotes,
        n.productChangeCaused,
        n.linkedFeature,
        n.changeStatus,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karigartrust-field-notes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!canAccess) {
    return (
      <div className="max-w-2xl rounded-2xl border border-[#D6D0C4] bg-white p-8 text-center dark:border-[#2A2825] dark:bg-[#1A1917] space-y-3">
        <Lock className="mx-auto h-9 w-9 text-[#9A740E] dark:text-[#E7C65E]" />
        <h1 className="font-serif text-2xl font-semibold">Owner / Admin Access Only</h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
          Field Notes contain MSME interview research and pricing discovery logs. Switch &ldquo;View as&rdquo; to <strong>Owner (Jeweller)</strong> in the top bar to log or export field notes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
            MSME DISCOVERY · ZERO FABRICATED DATA · LIVE LANDING SYNC
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
            Field Notes &amp; Live User Insights
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Log every real sarafa shop &amp; karigar workshop interview. Insights and the public landing page update strictly from logged notes — never fabricated.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {sampleNotes.length === 0 ? (
            <button
              type="button"
              onClick={loadSampleFieldNotes}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D6D0C4] bg-white px-3 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:bg-[#1A1917] cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5 text-[#A15C07]" />
              <span>Preview with 2 SAMPLE notes</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={clearSampleFieldNotes}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#B91C1C]/50 bg-[#FEF2F2] px-3 text-xs font-semibold text-[#B91C1C] dark:bg-[#2A1515] dark:text-[#FCA5A5] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove SAMPLE notes</span>
            </button>
          )}
          <button
            type="button"
            disabled={fieldNotes.length === 0}
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] disabled:opacity-40 dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV ({fieldNotes.length})</span>
          </button>
        </div>
      </div>

      {/* LIVE INSIGHTS DASHBOARD */}
      <section className="rounded-2xl border border-[#D6D0C4] bg-white p-5 space-y-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFECE4] dark:border-[#262420]">
          <div>
            <h2 className="font-serif text-xl font-semibold">
              Live Insights (Computed Strictly From Logged Notes)
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Real interviews logged: <strong className="font-mono">{realNotes.length}</strong>
              {sampleNotes.length > 0 && (
                <>
                  {' '}· Sample preview notes: <strong className="font-mono text-[#A15C07]">{sampleNotes.length} (SAMPLE)</strong>
                </>
              )}
            </p>
          </div>
          {sampleNotes.length > 0 && (
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={includeSampleInInsights}
                onChange={(e) => setIncludeSampleInInsights(e.target.checked)}
                className="h-4 w-4 accent-[#C9A227]"
              />
              <span>Include SAMPLE notes in preview chart (never shown on landing page)</span>
            </label>
          )}
        </div>

        {!insights ? (
          <div className="rounded-xl border border-dashed border-[#D6D0C4] bg-[#FAF8F4] p-6 text-center dark:border-[#3A3732] dark:bg-[#141311]">
            <AlertCircle className="mx-auto h-8 w-8 text-[#9A740E] dark:text-[#E7C65E]" />
            <p className="mt-2 font-serif text-lg font-semibold">
              NA — Planned Field Validation
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E] max-w-lg mx-auto">
              0 real interviews logged yet. We never fabricate user numbers — log your first Pune / Kolhapur / Sangli / Rajkot visit below to populate live metrics here and on the public landing page.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {includeSampleInInsights && sampleNotes.length > 0 && (
              <div className="rounded-lg border border-[#A15C07]/50 bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E] dark:bg-[#2A200B] dark:text-[#FDE68A]">
                PREVIEW INCLUDES SAMPLE NOTES — Public landing page strictly counts only real logged interviews ({realNotes.length}).
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Interviews Counted
                </span>
                <strong className="mt-1 block text-2xl">{activeNotes.length}</strong>
              </div>
              <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Avg Disputes / Year
                </span>
                <strong className="mt-1 block text-2xl text-[#B91C1C] dark:text-[#F87171]">
                  {insights.avgDisputes}
                </strong>
              </div>
              <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Median Payment Delay
                </span>
                <strong className="mt-1 block text-2xl text-[#A15C07] dark:text-[#FBBF24]">
                  {insights.medianDelay} days
                </strong>
              </div>
              <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Product Changes Logged
                </span>
                <strong className="mt-1 block text-2xl text-[#15613B] dark:text-[#4ADE80]">
                  {insights.timeline.length}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Top Pains by Frequency */}
              <div className="rounded-xl border border-[#E5DFD3] p-4 dark:border-[#262420] space-y-2.5">
                <h3 className="text-sm font-semibold">Top Pains by Frequency</h3>
                {insights.topPains.map(([pain, count]) => {
                  const pct = Math.round((count / activeNotes.length) * 100);
                  return (
                    <div key={pain} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium">{pain}</span>
                        <span className="font-mono tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFECE4] dark:bg-[#262420] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#C9A227]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Willingness to Pay Distribution */}
              <div className="rounded-xl border border-[#E5DFD3] p-4 dark:border-[#262420] space-y-2.5">
                <h3 className="text-sm font-semibold">Willingness-to-Pay Distribution (₹/month)</h3>
                {insights.wtpBuckets.map((b) => {
                  const pct = Math.round((b.count / activeNotes.length) * 100);
                  return (
                    <div key={b.label} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>{b.label}</span>
                        <span className="font-mono tabular-nums">
                          {b.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFECE4] dark:bg-[#262420] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#15613B] dark:bg-[#4ADE80]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* You Said -> We Built Timeline */}
            {insights.timeline.length > 0 && (
              <div className="rounded-xl border border-[#E5DFD3] p-4 dark:border-[#262420] space-y-3">
                <h3 className="font-serif text-base font-semibold">
                  &ldquo;You Said → We Built&rdquo; Timeline
                </h3>
                <div className="space-y-2.5">
                  {insights.timeline.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg bg-[#FAF8F4] p-3.5 dark:bg-[#141311] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          {n.isSample && (
                            <span className="rounded bg-[#A15C07] px-1.5 py-0.5 text-[10px] font-bold text-white">
                              SAMPLE
                            </span>
                          )}
                          <span className="font-mono text-[#57534E] dark:text-[#A8A29E]">
                            {n.date} · {n.cluster} ({n.role})
                          </span>
                        </div>
                        {n.quotes && (
                          <p className="italic text-[#44403C] dark:text-[#D6D3D1]">
                            &ldquo;{n.quotes}&rdquo;
                          </p>
                        )}
                        <p className="font-semibold text-[#181715] dark:text-[#F5F2EB]">
                          → {n.productChangeCaused}{' '}
                          <span className="font-normal text-[#8A6608] dark:text-[#E7C65E]">
                            ({n.linkedFeature})
                          </span>
                        </p>
                      </div>
                      <select
                        aria-label={`Change status for ${n.id}`}
                        value={n.changeStatus}
                        onChange={(e) =>
                          updateFieldNoteStatus(
                            n.id,
                            e.target.value as FieldNote['changeStatus']
                          )
                        }
                        className="min-h-[36px] rounded-lg border border-[#D6D0C4] bg-white px-2.5 text-xs font-semibold dark:border-[#3A3732] dark:bg-[#1A1917]"
                      >
                        <option value="Idea">Idea</option>
                        <option value="Built">Built</option>
                        <option value="Validated">Validated</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* LOG NEW INTERVIEW FORM */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="flex items-center gap-2 pb-3 border-b border-[#EFECE4] dark:border-[#262420]">
          <PlusCircle className="h-5 w-5 text-[#9A740E] dark:text-[#E7C65E]" />
          <h2 className="font-serif text-xl font-semibold">Log Real Sarafa / Workshop Visit</h2>
        </div>

        {formMsg && (
          <div
            role="status"
            className="rounded-lg border border-[#15613B]/40 bg-[#ECFDF5] p-3 text-xs font-semibold text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC]"
          >
            {formMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="fn-date" className="block text-xs font-semibold mb-1">
                Interview Date
              </label>
              <input
                id="fn-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-cluster" className="block text-xs font-semibold mb-1">
                Cluster / Market
              </label>
              <input
                id="fn-cluster"
                type="text"
                required
                value={cluster}
                onChange={(e) => setCluster(e.target.value)}
                placeholder="Laxmi Road Pune / Kolhapur / Rajkot"
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-role" className="block text-xs font-semibold mb-1">
                Respondent Role
              </label>
              <select
                id="fn-role"
                value={respondentRole}
                onChange={(e) => setRespondentRole(e.target.value as 'jeweller' | 'karigar')}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              >
                <option value="jeweller">Jeweller / Shop Owner</option>
                <option value="karigar">Karigar / Workshop Artisan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="fn-years" className="block text-xs font-semibold mb-1">
                Years in Trade
              </label>
              <input
                id="fn-years"
                type="number"
                min={0}
                value={yearsInTrade}
                onChange={(e) => setYearsInTrade(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-cnt" className="block text-xs font-semibold mb-1">
                {respondentRole === 'jeweller' ? '# of Karigars' : '# of Jewellers'}
              </label>
              <input
                id="fn-cnt"
                type="number"
                min={0}
                value={counterpartyCount}
                onChange={(e) => setCounterpartyCount(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-vol" className="block text-xs font-semibold mb-1">
                Monthly Gold (g)
              </label>
              <input
                id="fn-vol"
                type="number"
                min={0}
                value={monthlyGoldVolumeGrams}
                onChange={(e) => setMonthlyGoldVolumeGrams(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-wtp" className="block text-xs font-semibold mb-1">
                WTP (₹ / month)
              </label>
              <input
                id="fn-wtp"
                type="number"
                min={0}
                value={willingnessToPayInr}
                onChange={(e) => setWillingnessToPayInr(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="fn-track" className="block text-xs font-semibold mb-1">
                How They Track Today
              </label>
              <input
                id="fn-track"
                type="text"
                value={currentTracking}
                onChange={(e) => setCurrentTracking(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-ghat" className="block text-xs font-semibold mb-1">
                Usual Ghat by Design
              </label>
              <input
                id="fn-ghat"
                type="text"
                value={usualGhatByDesign}
                onChange={(e) => setUsualGhatByDesign(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="fn-disp" className="block text-xs font-semibold mb-1">
                Disputes / Year
              </label>
              <input
                id="fn-disp"
                type="number"
                min={0}
                value={disputesPerYear}
                onChange={(e) => setDisputesPerYear(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-delay" className="block text-xs font-semibold mb-1">
                Avg Payment Delay (days)
              </label>
              <input
                id="fn-delay"
                type="number"
                min={0}
                value={avgPaymentDelayDays}
                onChange={(e) => setAvgPaymentDelayDays(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-pain" className="block text-xs font-semibold mb-1">
                Biggest Pain
              </label>
              <select
                id="fn-pain"
                value={biggestPain}
                onChange={(e) => setBiggestPain(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              >
                {COMMON_PAINS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="fn-custom-pain" className="block text-xs font-semibold mb-1">
                Or Custom Pain (Optional)
              </label>
              <input
                id="fn-custom-pain"
                type="text"
                value={customPain}
                onChange={(e) => setCustomPain(e.target.value)}
                placeholder="Overrides dropdown if filled"
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-quote" className="block text-xs font-semibold mb-1">
                Verbatim Quote (Free Text)
              </label>
              <input
                id="fn-quote"
                type="text"
                value={quotes}
                onChange={(e) => setQuotes(e.target.value)}
                placeholder="What did they say in Hindi / Marathi / English?"
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="fn-change" className="block text-xs font-semibold mb-1">
                Product Change It Caused
              </label>
              <input
                id="fn-change"
                type="text"
                value={productChangeCaused}
                onChange={(e) => setProductChangeCaused(e.target.value)}
                placeholder="e.g. Added scale-display photo before OTP"
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="fn-feat" className="block text-xs font-semibold mb-1">
                Linked Feature
              </label>
              <select
                id="fn-feat"
                value={linkedFeature}
                onChange={(e) => setLinkedFeature(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              >
                {FEATURE_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fn-status" className="block text-xs font-semibold mb-1">
                Change Status
              </label>
              <select
                id="fn-status"
                value={changeStatus}
                onChange={(e) => setChangeStatus(e.target.value as FieldNote['changeStatus'])}
                className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
              >
                <option value="Idea">Idea</option>
                <option value="Built">Built</option>
                <option value="Validated">Validated</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#181715] px-6 text-sm font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
            >
              <ClipboardList className="h-4 w-4" />
              <span>Save Field Note</span>
            </button>
          </div>
        </form>
      </section>

      {/* ALL LOGGED NOTES LIST */}
      {fieldNotes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-lg font-semibold">
            Logged Interview Records ({fieldNotes.length})
          </h2>
          <div className="space-y-3">
            {fieldNotes.map((n) => (
              <article
                key={n.id}
                className="rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#262420] dark:bg-[#1A1917] space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {n.isSample && (
                      <span className="rounded bg-[#A15C07] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                        SAMPLE
                      </span>
                    )}
                    <span className="font-mono font-bold">{n.date}</span>
                    <span>·</span>
                    <span className="font-semibold">{n.cluster}</span>
                    <span>·</span>
                    <span className="uppercase font-mono text-[#8A6608] dark:text-[#E7C65E]">
                      {n.role} ({n.yearsInTrade} yrs)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteFieldNote(n.id)}
                    aria-label={`Delete field note ${n.id}`}
                    className="inline-flex items-center gap-1 text-xs text-[#B91C1C] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono bg-[#FAF8F4] p-2.5 rounded-lg dark:bg-[#141311]">
                  <div>
                    <span className="block font-sans text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                      Counterparties
                    </span>
                    <strong>{n.counterpartyCount}</strong>
                  </div>
                  <div>
                    <span className="block font-sans text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                      Monthly Gold
                    </span>
                    <strong>{n.monthlyGoldVolumeGrams} g</strong>
                  </div>
                  <div>
                    <span className="block font-sans text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                      Disputes/Yr
                    </span>
                    <strong>{n.disputesPerYear}</strong>
                  </div>
                  <div>
                    <span className="block font-sans text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                      Pay Delay
                    </span>
                    <strong>{n.avgPaymentDelayDays}d</strong>
                  </div>
                  <div>
                    <span className="block font-sans text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                      WTP / Month
                    </span>
                    <strong>₹{n.willingnessToPayInr}</strong>
                  </div>
                </div>

                <p className="text-xs text-[#44403C] dark:text-[#D6D3D1]">
                  <strong>Tracking today:</strong> {n.currentTracking} · <strong>Ghat:</strong>{' '}
                  {n.usualGhatByDesign} · <strong>Biggest pain:</strong> {n.biggestPain}
                </p>

                {n.quotes && (
                  <p className="text-xs italic text-[#57534E] dark:text-[#A8A29E] flex items-start gap-1.5">
                    <Quote className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#C9A227]" />
                    <span>{n.quotes}</span>
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
