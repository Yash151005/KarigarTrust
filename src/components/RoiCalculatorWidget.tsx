import { Calculator, CheckCircle2, RotateCcw, TrendingUp } from 'lucide-react';
import { formatINR } from '../engine/math';
import { useLedgerStore } from '../store/useLedgerStore';

interface RoiCalculatorWidgetProps {
  compact?: boolean;
}

export function RoiCalculatorWidget({ compact = false }: RoiCalculatorWidgetProps) {
  const { roiAssumptions, updateRoiAssumptions, resetRoiAssumptions } = useLedgerStore();
  const a = roiAssumptions;

  // Deterministic unit-economics & shop ROI math
  // 1) Gold variance prevented: assumes ~0.35% unexplained fine gold variance on monthly active stock prevented via scale photo + dual counter-sign + ghat hold, plus 70% of annual dispute settlement losses avoided.
  const fineRate24k = Math.round((a.goldRate22kPerGram * 1000) / 916);
  const totalGoldOutGrams = a.numKarigars * a.avgGoldOutPerKarigarGrams;
  const unexplainedVarianceSavedInr = Math.round(
    totalGoldOutGrams * fineRate24k * 0.0035 * 6 // ~6 job-work turns/year conservative
  );
  const disputeLossPreventedInr = Math.round(
    a.disputesPerYear * a.avgDisputeValueInr * (a.disputeReductionPct / 100)
  );
  const totalVariancePreventedYearInr =
    unexplainedVarianceSavedInr + disputeLossPreventedInr;

  // 2) Reconciliation hours saved
  const hoursSavedPerYear = Math.round(
    a.reconcileHoursPerMonth * 12 * (a.hoursSavedPct / 100)
  );
  const staffCostSavedYearInr = hoursSavedPerYear * a.staffHourlyCostInr;

  const totalAnnualBenefitInr =
    totalVariancePreventedYearInr + staffCostSavedYearInr;

  // 3) Transparent Shop Pricing: Free for Karigars, ₹99/active karigar/mo (min ₹499/mo)
  const monthlyShopFeeInr = Math.max(499, a.numKarigars * 99);
  const annualShopFeeInr = monthlyShopFeeInr * 12;
  const paybackDays =
    totalAnnualBenefitInr > 0
      ? Math.max(1, Math.round((annualShopFeeInr / totalAnnualBenefitInr) * 365))
      : 999;
  const netRoiPct =
    annualShopFeeInr > 0
      ? Math.round(((totalAnnualBenefitInr - annualShopFeeInr) / annualShopFeeInr) * 100)
      : 0;

  // 4) Business Model & 5-Stage Revenue Ladder Unit Economics
  const stage1SaasArpu = monthlyShopFeeInr;
  const stage2UpiFeeArpu = a.upiFeeMonthlyPerShopInr;
  const stage3RefinerLeadArpu = a.refinerMonthlyPerShopInr;
  const stage4BenchmarkArpu = a.benchmarkMonthlyPerShopInr;
  const stage5LenderConsentArpu = a.lenderConsentMonthlyPerShopInr;
  const blendedArpuInr =
    stage1SaasArpu +
    stage2UpiFeeArpu +
    stage3RefinerLeadArpu +
    stage4BenchmarkArpu +
    stage5LenderConsentArpu;
  const grossContributionPerShopInr = Math.max(1, blendedArpuInr - a.costToServeMonthlyInr);
  const cacPaybackMonths = Number((a.cacInr / grossContributionPerShopInr).toFixed(1));
  const breakEvenShops = Math.ceil(a.fixedMonthlyOpsInr / grossContributionPerShopInr);

  return (
    <div className="space-y-6">
      {/* Banner noting defaults are assumptions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9A227]/50 bg-[#FCF9F0] px-4 py-3 text-xs dark:border-[#C9A227]/30 dark:bg-[#1E1B12]">
        <div className="flex items-center gap-2 text-[#78350F] dark:text-[#FDE68A]">
          <Calculator className="h-4 w-4 shrink-0" />
          <span>
            <strong>Every default below is an assumption — replace with real field data.</strong> Edit any number to recalculate ROI, pricing, and break-even live.
          </span>
        </div>
        <button
          type="button"
          onClick={resetRoiAssumptions}
          className="inline-flex items-center gap-1 font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset defaults
        </button>
      </div>

      {/* Interactive Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Editable Shop Inputs (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]">
          <h3 className="font-serif text-lg font-semibold">
            1. Your Shop Inputs (Editable Assumptions)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label htmlFor="roi-karigars" className="block font-semibold mb-1">
                Active Karigars <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-karigars"
                type="number"
                min={1}
                max={200}
                value={a.numKarigars}
                onChange={(e) =>
                  updateRoiAssumptions({ numKarigars: Math.max(1, Number(e.target.value) || 1) })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="roi-gold-out" className="block font-semibold mb-1">
                Avg Gold Out / Karigar (g) <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-gold-out"
                type="number"
                min={5}
                max={2000}
                value={a.avgGoldOutPerKarigarGrams}
                onChange={(e) =>
                  updateRoiAssumptions({
                    avgGoldOutPerKarigarGrams: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="roi-rate" className="block font-semibold mb-1">
                22K Gold Rate (₹/g) <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-rate"
                type="number"
                min={1000}
                max={50000}
                step={50}
                value={a.goldRate22kPerGram}
                onChange={(e) =>
                  updateRoiAssumptions({
                    goldRate22kPerGram: Math.max(1000, Number(e.target.value) || 7250),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="roi-disputes" className="block font-semibold mb-1">
                Disputes / Year <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-disputes"
                type="number"
                min={0}
                max={100}
                value={a.disputesPerYear}
                onChange={(e) =>
                  updateRoiAssumptions({ disputesPerYear: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="roi-disp-val" className="block font-semibold mb-1">
                Avg Value Lost / Dispute (₹) <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-disp-val"
                type="number"
                min={0}
                step={500}
                value={a.avgDisputeValueInr}
                onChange={(e) =>
                  updateRoiAssumptions({
                    avgDisputeValueInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="roi-hours" className="block font-semibold mb-1">
                Reconciliation Hours / Month <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-hours"
                type="number"
                min={0}
                max={300}
                value={a.reconcileHoursPerMonth}
                onChange={(e) =>
                  updateRoiAssumptions({
                    reconcileHoursPerMonth: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="roi-hourly" className="block font-semibold mb-1">
                Staff / Munim Hourly Cost (₹/hr) <span className="font-normal text-[#A15C07]">(assumption)</span>
              </label>
              <input
                id="roi-hourly"
                type="number"
                min={50}
                max={5000}
                step={25}
                value={a.staffHourlyCostInr}
                onChange={(e) =>
                  updateRoiAssumptions({
                    staffHourlyCostInr: Math.max(50, Number(e.target.value) || 50),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
          </div>
        </div>

        {/* Live Outputs (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border-2 border-[#C9A227] bg-[#181715] text-[#FAF8F4] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold text-[#E7C65E]">
              2. Estimated Annual Impact
            </h3>
            <TrendingUp className="h-5 w-5 text-[#E7C65E]" />
          </div>

          <div className="space-y-3 font-mono tabular-nums">
            <div className="rounded-xl bg-white/5 p-3.5">
              <span className="block font-sans text-xs text-[#A8A29E]">
                Gold Variance &amp; Dispute Loss Prevented / Year
              </span>
              <strong className="mt-0.5 block text-2xl text-[#E7C65E]">
                {formatINR(totalVariancePreventedYearInr)}
              </strong>
              <span className="block font-sans text-[11px] text-[#A8A29E] mt-0.5">
                {formatINR(unexplainedVarianceSavedInr)} variance + {formatINR(disputeLossPreventedInr)} disputes avoided
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/5 p-3">
                <span className="block font-sans text-[11px] text-[#A8A29E]">
                  Reconciliation Saved
                </span>
                <strong className="mt-0.5 block text-lg">{hoursSavedPerYear} hrs/yr</strong>
                <span className="text-[11px] text-[#4ADE80]">
                  ≈ {formatINR(staffCostSavedYearInr)}
                </span>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <span className="block font-sans text-[11px] text-[#A8A29E]">
                  Your Shop Plan Fee
                </span>
                <strong className="mt-0.5 block text-lg">{formatINR(monthlyShopFeeInr)}/mo</strong>
                <span className="text-[11px] text-[#A8A29E]">
                  {formatINR(annualShopFeeInr)}/yr
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <div>
                <span className="block font-sans text-[11px] text-[#A8A29E]">
                  Payback Period
                </span>
                <strong className="text-xl text-[#4ADE80]">{paybackDays} days</strong>
              </div>
              <div className="text-right">
                <span className="block font-sans text-[11px] text-[#A8A29E]">
                  Estimated ROI
                </span>
                <strong className="text-xl text-[#E7C65E]">{netRoiPct.toLocaleString('en-IN')}%</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Pricing Tiers */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 className="font-serif text-xl font-semibold">Transparent 3-Tier Pricing</h3>
          <span className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
            Your live Shop estimate ({a.numKarigars} karigars): {formatINR(monthlyShopFeeInr)}/month
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917] space-y-3">
            <p className="text-xs font-mono font-bold text-[#15613B] dark:text-[#4ADE80]">
              TIER 1 · ALWAYS FREE
            </p>
            <h4 className="font-serif text-lg font-semibold">Free for Karigars</h4>
            <p className="font-mono text-2xl font-bold">₹0 <span className="text-xs font-sans font-normal text-[#57534E] dark:text-[#A8A29E]">forever</span></p>
            <ul className="space-y-1.5 text-xs text-[#44403C] dark:text-[#D6D3D1]">
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#15613B] shrink-0 mt-0.5" /> Zero-install WhatsApp OTP confirmations</li>
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#15613B] shrink-0 mt-0.5" /> Multi-shop private balance &amp; Trust Profile</li>
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#15613B] shrink-0 mt-0.5" /> Full DPDP export &amp; consent control</li>
            </ul>
          </div>

          <div className="rounded-2xl border-2 border-[#C9A227] bg-[#FCF9F0] p-5 dark:bg-[#1E1B12] space-y-3">
            <p className="text-xs font-mono font-bold text-[#8A6608] dark:text-[#E7C65E]">
              TIER 2 · YOUR ESTIMATE
            </p>
            <h4 className="font-serif text-lg font-semibold">Shop Plan (By Karigar Count)</h4>
            <p className="font-mono text-2xl font-bold">
              {formatINR(monthlyShopFeeInr)} <span className="text-xs font-sans font-normal text-[#57534E] dark:text-[#A8A29E]">/mo ({a.numKarigars} × ₹99, min ₹499)</span>
            </p>
            <ul className="space-y-1.5 text-xs text-[#44403C] dark:text-[#D6D3D1]">
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#8A6608] shrink-0 mt-0.5" /> Unlimited SHA-256 counter-signed entries</li>
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#8A6608] shrink-0 mt-0.5" /> Owner + Munim roles, ghat guard &amp; QR statements</li>
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#8A6608] shrink-0 mt-0.5" /> Offline PWA + Supabase cloud sync</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917] space-y-3">
            <p className="text-xs font-mono font-bold text-[#57534E] dark:text-[#A8A29E]">
              TIER 3 · SARAF ASSOCIATIONS
            </p>
            <h4 className="font-serif text-lg font-semibold">Cluster / Association Plan</h4>
            <p className="font-mono text-2xl font-bold">₹14,999 <span className="text-xs font-sans font-normal text-[#57534E] dark:text-[#A8A29E]">/mo (up to 50 shops)</span></p>
            <ul className="space-y-1.5 text-xs text-[#44403C] dark:text-[#D6D3D1]">
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#15613B] shrink-0 mt-0.5" /> Neutral Association Auditor read-only seat</li>
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#15613B] shrink-0 mt-0.5" /> Cluster ghat benchmarks &amp; dispute mediation PDF</li>
              <li className="flex items-start gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#15613B] shrink-0 mt-0.5" /> On-site Pune/Kolhapur/Rajkot onboarding clinic</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Editable Business Model & 5-Stage Blended Revenue Ladder */}
      {!compact && (
        <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-5 dark:border-[#262420] dark:bg-[#1A1917]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE4] dark:border-[#262420]">
            <div>
              <h3 className="font-serif text-xl font-semibold">
                Business Model &amp; Sustainability (Assumptions to Be Validated)
              </h3>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                Low-CAC distribution via sarafa association pilots &amp; karigar cross-shop referrals + 5-stage blended revenue ladder.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#A15C07] dark:text-[#FBBF24]">
              ALL FIGURES EDITABLE ASSUMPTIONS
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label htmlFor="bm-cac" className="block font-semibold mb-1">
                CAC / Shop via Association Pilots (₹)
              </label>
              <input
                id="bm-cac"
                type="number"
                min={0}
                step={250}
                value={a.cacInr}
                onChange={(e) =>
                  updateRoiAssumptions({ cacInr: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="bm-cts" className="block font-semibold mb-1">
                Cost-to-Serve / Shop / Month (₹)
              </label>
              <input
                id="bm-cts"
                type="number"
                min={0}
                step={25}
                value={a.costToServeMonthlyInr}
                onChange={(e) =>
                  updateRoiAssumptions({
                    costToServeMonthlyInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
            <div>
              <label htmlFor="bm-burn" className="block font-semibold mb-1">
                Monthly Fixed Team/Infra Burn (₹)
              </label>
              <input
                id="bm-burn"
                type="number"
                min={10000}
                step={10000}
                value={a.fixedMonthlyOpsInr}
                onChange={(e) =>
                  updateRoiAssumptions({
                    fixedMonthlyOpsInr: Math.max(10000, Number(e.target.value) || 10000),
                  })
                }
                className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
              />
            </div>
          </div>

          {/* 5-Stage Blended Revenue Ladder */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-xs font-mono tabular-nums">
            {[
              { stage: '1. SaaS Base', arpu: stage1SaasArpu, desc: 'Shop tier subscription' },
              { stage: '2. UPI Majoori', arpu: stage2UpiFeeArpu, desc: 'Optional payout rail' },
              { stage: '3. Refiner / XRF', arpu: stage3RefinerLeadArpu, desc: 'Purity lab referral' },
              { stage: '4. Benchmarks', arpu: stage4BenchmarkArpu, desc: 'Anon. ghat analytics' },
              { stage: '5. Consent Credit', arpu: stage5LenderConsentArpu, desc: 'Opt-in lender data' },
            ].map((item) => (
              <div
                key={item.stage}
                className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] p-3 dark:border-[#262420] dark:bg-[#141311]"
              >
                <p className="font-sans font-semibold text-[11px]">{item.stage}</p>
                <p className="mt-1 text-base font-bold text-[#8A6608] dark:text-[#E7C65E]">
                  {formatINR(item.arpu)}/mo
                </p>
                <p className="font-sans text-[11px] text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Unit Economics KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="rounded-xl bg-[#F6F3EC] p-3.5 dark:bg-[#141311]">
              <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                Blended ARPU / Shop
              </span>
              <strong className="mt-1 block text-xl">{formatINR(blendedArpuInr)}/mo</strong>
            </div>
            <div className="rounded-xl bg-[#F6F3EC] p-3.5 dark:bg-[#141311]">
              <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                Contribution Margin / Shop
              </span>
              <strong className="mt-1 block text-xl text-[#15613B] dark:text-[#4ADE80]">
                {formatINR(grossContributionPerShopInr)}/mo
              </strong>
            </div>
            <div className="rounded-xl bg-[#F6F3EC] p-3.5 dark:bg-[#141311]">
              <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                CAC Payback
              </span>
              <strong className="mt-1 block text-xl">{cacPaybackMonths} months</strong>
            </div>
            <div className="rounded-xl bg-[#F6F3EC] p-3.5 dark:bg-[#141311]">
              <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                Break-Even Shop Count
              </span>
              <strong className="mt-1 block text-xl text-[#8A6608] dark:text-[#E7C65E]">
                {breakEvenShops} shops
              </strong>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
